#!/usr/bin/env node
// dco-check.mjs: the upstream-aware DCO check.
//
// Every commit in base..head must carry a `Signed-off-by:` trailer naming the commit's own author or committer
// (name and email), merge commits included. One exemption: a commit reachable from an upstream ref (the refs in
// dco-upstream-refs.json, by default berkman/main and mickens/main) is the upstream's own history, which we merge
// with merge commits and never rewrite or sign off on anyone's behalf, so it is listed as exempt and not judged.
// Fail closed: a ref that does not resolve is an error (exit 2), never a silent exemption.
//
//   node scripts/ci/dco-check.mjs --base <rev> --head <rev> [--refs a,b | --config <file>] [--repo <dir>]
//   node scripts/ci/dco-check.mjs --message-file <file>      (the commit-msg hook: one message, trailer present)
//
// Exit 0 = every checked commit is signed off; 1 = at least one is not; 2 = usage, config or ref error.

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
export const DEFAULT_CONFIG = path.join(here, 'dco-upstream-refs.json')

export class DcoError extends Error {}

const SIGNOFF = /^Signed-off-by:[ \t]*(.*?)[ \t]*<([^<>\s]+)>[ \t]*$/i

/** Every `Signed-off-by: Name <email>` line of a message, as `{ name, email }` (email lower-cased). */
export const parseSignoffs = (message) => {
  const out = []
  for (const line of String(message).split(/\r?\n/)) {
    const m = SIGNOFF.exec(line)
    if (m) out.push({ name: m[1].trim(), email: m[2].toLowerCase() })
  }
  return out
}

/** True when some sign-off in the message names the author or the committer: same name, same email (any case). */
export const isSignedOffByOwner = (commit) => {
  const owners = [
    { name: commit.authorName, email: commit.authorEmail },
    { name: commit.committerName, email: commit.committerEmail },
  ].map((o) => ({ name: o.name.trim(), email: o.email.trim().toLowerCase() }))
  return parseSignoffs(commit.message).some((s) => owners.some((o) => o.name === s.name && o.email === s.email))
}

/** Reads and validates the ref list of a config file: `{ "refs": ["remote/branch", ...] }`, at least one. */
export const loadRefs = (file) => {
  let data
  try {
    data = JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (e) {
    throw new DcoError(`cannot read the upstream refs config ${file}: ${e.message}`)
  }
  const refs = data && data.refs
  if (!Array.isArray(refs) || refs.length === 0 || refs.some((r) => typeof r !== 'string' || r.trim() === '')) {
    throw new DcoError(`${file}: "refs" must be a non-empty array of ref names`)
  }
  return refs.map((r) => r.trim())
}

const git = (repo, args) =>
  execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'pipe'] })

const gitErr = (e) => String(e.stderr || e.message).trim().split('\n')[0]

const resolve = (repo, rev, what) => {
  try {
    return git(repo, ['rev-parse', '--verify', '--quiet', `${rev}^{commit}`]).trim()
  } catch (e) {
    throw new DcoError(`${what} '${rev}' does not resolve to a commit in this repository${gitErr(e) ? ` (${gitErr(e)})` : ''}`)
  }
}

/** Commits of base..head, oldest last as git lists them. */
export const listCommits = (repo, base, head) => {
  const range = `${resolve(repo, base, 'base')}..${resolve(repo, head, 'head')}`
  const fmt = ['%H', '%an', '%ae', '%cn', '%ce', '%s', '%B'].join('%x1f') + '%x1e'
  const raw = git(repo, ['log', `--format=${fmt}`, range])
  return raw
    .split('\x1e')
    .map((r) => r.replace(/^\n/, ''))
    .filter((r) => r.trim() !== '')
    .map((r) => {
      const [sha, authorName, authorEmail, committerName, committerEmail, subject, message] = r.split('\x1f')
      return { sha, authorName, authorEmail, committerName, committerEmail, subject, message }
    })
}

/** Resolves every ref (any that does not is an error) and returns the first one each given commit is reachable from. */
export const findUpstream = (repo, refs, shas) => {
  const found = new Map()
  const wanted = new Set(shas)
  for (const ref of refs) {
    const tip = resolve(repo, ref, 'upstream ref')
    if (found.size === wanted.size) continue
    for (const sha of git(repo, ['rev-list', tip]).split('\n')) {
      if (wanted.has(sha) && !found.has(sha)) found.set(sha, ref)
    }
  }
  return found
}

/** `{ checked, exempt, failing }`: checked = signed off OK, exempt = [{ commit, ref }], failing = [{ commit, why }]. */
export const check = ({ repo, base, head, refs }) => {
  if (!Array.isArray(refs) || refs.length === 0) throw new DcoError('no upstream refs configured')
  const commits = listCommits(repo, base, head)
  const upstream = findUpstream(repo, refs, commits.map((c) => c.sha))
  const result = { checked: [], exempt: [], failing: [] }
  for (const commit of commits) {
    if (upstream.has(commit.sha)) {
      result.exempt.push({ commit, ref: upstream.get(commit.sha) })
    } else if (isSignedOffByOwner(commit)) {
      result.checked.push(commit)
    } else {
      const found = parseSignoffs(commit.message)
      const why = found.length
        ? `Signed-off-by (${found.map((s) => `${s.name} <${s.email}>`).join(', ')}) does not match author ${commit.authorName} <${commit.authorEmail}> or committer ${commit.committerName} <${commit.committerEmail}>`
        : 'no Signed-off-by trailer'
      result.failing.push({ commit, why })
    }
  }
  return result
}

const short = (c) => `${c.sha.slice(0, 9)} ${c.subject}`

export const report = (result, refs) => {
  const lines = [
    `DCO check: ${result.checked.length} checked and signed off, ${result.exempt.length} exempt (reachable from ${refs.join(', ')}), ${result.failing.length} failing`,
  ]
  if (result.exempt.length) {
    lines.push('', 'Exempt (upstream history, not judged):')
    for (const e of result.exempt) lines.push(`  ${short(e.commit)}  [reachable from ${e.ref}]`)
  }
  if (result.checked.length) {
    lines.push('', 'Checked, signed off:')
    for (const c of result.checked) lines.push(`  ${short(c)}`)
  }
  if (result.failing.length) {
    lines.push('', 'FAILING:')
    for (const f of result.failing) lines.push(`  ${short(f.commit)}`, `    ${f.why}`)
  }
  return lines.join('\n')
}

/** The commit-msg hook's rule: the message carries at least one well-formed Signed-off-by trailer. */
export const messageHasSignoff = (message) => parseSignoffs(message).length > 0

const USAGE =
  'usage: node scripts/ci/dco-check.mjs --base <rev> --head <rev> [--refs a,b | --config <file>] [--repo <dir>]\n' +
  '       node scripts/ci/dco-check.mjs --message-file <file>'

export const main = (argv, out = console.log, err = console.error) => {
  const arg = (name) => {
    const i = argv.indexOf(name)
    return i >= 0 ? argv[i + 1] : undefined
  }
  try {
    const messageFile = arg('--message-file')
    if (messageFile !== undefined) {
      const message = fs.readFileSync(messageFile, 'utf8')
      if (messageHasSignoff(message)) return 0
      err(
        'DCO: this commit message has no "Signed-off-by: Name <email>" trailer. Commit with `git commit -s` ' +
          '(or `git merge --signoff`), or add it with `git commit --amend -s`.',
      )
      return 1
    }
    const base = arg('--base')
    const head = arg('--head')
    if (!base || !head) {
      err(USAGE)
      return 2
    }
    const refsArg = arg('--refs')
    const refs = refsArg ? refsArg.split(',').map((r) => r.trim()).filter(Boolean) : loadRefs(arg('--config') || DEFAULT_CONFIG)
    const result = check({ repo: arg('--repo') || process.cwd(), base, head, refs })
    const text = report(result, refs)
    out(text)
    if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '```\n' + text + '\n```\n')
    if (result.failing.length) {
      err(`\n${result.failing.length} commit(s) lack a matching sign-off. Fix them with a rebase that signs off (git rebase --signoff) on your own commits; never rewrite upstream commits. See docs/UPSTREAM_SYNC.md.`)
      return 1
    }
    return 0
  } catch (e) {
    err(`dco-check: error: ${e.message}`)
    return 2
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2))
