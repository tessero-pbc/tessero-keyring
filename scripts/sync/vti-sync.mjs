#!/usr/bin/env node
// The nightly sync job (docs/plans/vti-keyring-sync-plan.md §3.4, step 7.2): proposes this repository's shared
// commits to VTI Keyring as one draft pull request. It never merges, never force-pushes, never resolves a conflict
// and never rewords a brand name.
//
//   node scripts/sync/vti-sync.mjs audit   [options]   read-only: is every shared commit accounted for?
//   node scripts/sync/vti-sync.mjs dry-run [options]   read-only: build the batch in a scratch clone, print the PR
//   node scripts/sync/vti-sync.mjs run     [options]   build the batch, push its branch and open the draft PR
//
// Options:
//   --source <dir>          this repository's clone (default: the current directory)
//   --source-ref <ref>      the tip to sync from (default HEAD)
//   --target-url <url>      the target repository to clone (default: .sync/vti-sync.json target.url)
//   --target-branch <name>  (default: target.branch)
//   --baseline <sha>        a floor for the scan: the baseline when the target names none yet (the first runs), and
//                           the scan's start whenever the target's newest origin line is newer
//   --work <dir>            where to make the scratch clone (default: a new temporary folder, removed afterwards)
//   --no-github             do not read pull requests (audit and dry-run then skip the open and merged sync PRs)
//   --config <file>         read the settings from this file, not from .sync/vti-sync.json at the source tip
//   --out <file>            also write the PR body (dry-run, run) or the audit table (audit) to this file
//   --now <iso time>        the time the audit measures commit age from (tests)
//
// Environment: GITHUB_TOKEN (optional) for reads; VTI_SYNC_TOKEN (run only) for the push and the PR, never printed;
// VTI_SYNC_COMMITTER_NAME and VTI_SYNC_COMMITTER_EMAIL (run only), the committer and the `-s` sign-off.
//
// The brand words the job needs (branch prefix, local-only trailer values, the hand-port trailer) are read from
// .sync/vti-sync.json at the source tip, which never syncs; this file is on a shared path and names no brand.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { compileDenylist, DENYLIST, scanAdded } from './brand-leak.mjs'
import { listsAt } from './git.mjs'
import { classify } from './paths.mjs'

export const CONFIG = '.sync/vti-sync.json'
const SOURCE_REF = 'refs/sync/source'
const MARKER = 'vti-sync'

// ---------------------------------------------------------------------------------------------------------------
// Pure helpers

const ORIGIN_RE = /^\(cherry picked from commit ([0-9a-f]{7,40})\)$/gm

/** The commits a message says it was cherry-picked from, in order (`git cherry-pick -x` lines). */
export function originsOf(message) {
  return [...message.matchAll(ORIGIN_RE)].map((m) => m[1])
}

/** The value of the last `<key>:` trailer of a message's final paragraph, or null. */
export function trailer(message, key) {
  const paragraphs = message.trimEnd().split(/\n\s*\n/)
  const last = paragraphs[paragraphs.length - 1] ?? ''
  let value = null
  const re = new RegExp(`^${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:\\s*(.*)$`, 'i')
  for (const line of last.split('\n')) {
    const m = re.exec(line.trim())
    if (m) value = m[1].trim()
  }
  return value
}

/**
 * Reads an `Upstream-Status:` value (§3.3). Returns { kind, detail }: kind is `candidate`, `posted`, `ported-from`,
 * `local-only` (any of config.localOnlyValues), `unknown`, or `untagged` when there is no value.
 */
export function upstreamStatus(value, localOnlyValues) {
  if (value == null || value === '') return { kind: 'untagged' }
  const [word, ...rest] = value.split(/\s+/)
  const head = word.replace(/:$/, '').toLowerCase()
  const detail = value.slice(word.length).replace(/^[:\s]+/, '').trim()
  if (head === 'candidate') return { kind: 'candidate' }
  if (head === 'posted') return { kind: 'posted', detail }
  if (head === 'ported-from') return { kind: 'ported-from', detail }
  if (localOnlyValues.map((v) => v.toLowerCase()).includes(head)) return { kind: 'local-only', detail: detail || rest.join(' ') }
  return { kind: 'unknown', detail: value }
}

/** The machine-readable record a sync PR body carries, or null. */
export function readMarker(body) {
  const m = new RegExp(`<!-- ${MARKER} (\\{.*?\\}) -->`, 's').exec(body ?? '')
  if (!m) return null
  try {
    return JSON.parse(m[1])
  } catch {
    return null
  }
}

/** The `Baseline after merge:` sha of a sync PR body, or null. */
export function bodyBaseline(body) {
  const m = /^Baseline after merge: ([0-9a-f]{7,40})\s*$/m.exec(body ?? '')
  return m ? m[1] : null
}

const short = (sha) => sha.slice(0, 12)

/** The PR body: five sections (§3.4), the review note, the marker, and `Baseline after merge:` as its last line. */
export function prBody(result, config) {
  const src = (sha) => `[\`${short(sha)}\`](https://github.com/${config.source.repo}/commit/${sha})`
  const pr = (n) => (n ? ` ([${config.source.repo}#${n}](https://github.com/${config.source.repo}/pull/${n}))` : '')
  const line = (u, extra) => `- ${src(u.sha)} ${u.subject} — ${u.author}${pr(u.pr)}${extra ? `: ${extra}` : ''}`
  const section = (title, rows, empty) => [`## ${title}`, '', ...(rows.length ? rows : [empty]), '']
  const parts = [
    `Shared commits from ${config.source.name} \`${config.source.branch}\` since ${src(result.baseline)}, up to ${src(result.sourceTip)}. Each commit is cherry-picked with \`-x -s\`: it keeps its author and the author's sign-off, and the committer adds theirs.`,
    '',
    ...section(
      'Included',
      result.included.map((u) => line(u, u.status.kind === 'untagged' ? 'untagged, see Needs decision' : '')),
      'None.',
    ),
    ...section('Conflicts', result.conflicts.map((u) => line(u, u.reason)), 'None.'),
    ...section(
      'Ported',
      result.ported.map((u) => line(u, `applied without ${u.dropped.map((p) => `\`${p}\``).join(', ')} (not on a shared path)`)),
      'None.',
    ),
    ...section('Skipped', result.skipped.map((u) => line(u, u.reason)), 'None.'),
    ...section('Needs decision', result.needsDecision.map((n) => (n.sha ? line(n, n.reason) : `- ${n.reason}`)), 'None.'),
    `Brand-leak check, added lines on this branch: ${result.leakSummary}.`,
    '',
    config.reviewNote,
    '',
    `<!-- ${MARKER} ${JSON.stringify(markerOf(result))} -->`,
    `Baseline after merge: ${result.baselineAfterMerge}`,
  ]
  return parts.join('\n')
}

export function markerOf(result) {
  const shas = (list) => list.filter((u) => u.sha).map((u) => u.sha)
  return {
    source: result.sourceTip,
    included: shas(result.included),
    ported: shas(result.ported),
    conflicts: shas(result.conflicts),
    skipped: shas(result.skipped),
    needsDecision: shas(result.needsDecision),
  }
}

/** True when a new batch would propose exactly what an open sync PR already proposes. */
export function sameBatch(marker, result) {
  if (!marker) return false
  const now = markerOf(result)
  return ['included', 'ported', 'conflicts', 'needsDecision'].every(
    (k) => JSON.stringify(marker[k] ?? []) === JSON.stringify(now[k]),
  )
}

// ---------------------------------------------------------------------------------------------------------------
// Git in the scratch clone

function makeGit(cwd, env = {}) {
  const run = (args, opts = {}) =>
    execFileSync('git', ['-c', 'core.quotePath=false', ...args], {
      cwd,
      encoding: 'utf8',
      maxBuffer: 1024 * 1024 * 512,
      env: { ...process.env, ...env, GIT_EDITOR: 'true' },
      stdio: ['pipe', 'pipe', 'pipe'],
      ...opts,
    })
  run.try = (args, opts = {}) => {
    const r = spawnSync('git', ['-c', 'core.quotePath=false', ...args], {
      cwd,
      encoding: 'utf8',
      maxBuffer: 1024 * 1024 * 512,
      env: { ...process.env, ...env, GIT_EDITOR: 'true' },
      ...opts,
    })
    return { ok: r.status === 0, status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' }
  }
  run.ok = (args) => run.try(args).ok
  return run
}

const splitZ = (text) => text.split('\0').filter(Boolean)

/** Paths a non-merge commit changes against its parent (both sides of a rename). */
function changedPaths(git, sha) {
  return splitZ(git(['diff-tree', '--root', '--no-commit-id', '--name-only', '-r', '--no-renames', '-z', sha]))
}

function commitInfo(git, sha) {
  const [author, email, date, subject, parents, ...body] = git([
    'log',
    '-1',
    '--format=%an%x00%ae%x00%cI%x00%s%x00%P%x00%B',
    sha,
  ]).split('\0')
  return { sha, author, email, date, subject, parents: parents.split(' ').filter(Boolean), message: body.join('\0') }
}

/** Patch id of one commit, or null for an empty change. */
function patchId(git, sha) {
  const out = git(['patch-id', '--stable'], { input: git(['diff-tree', '-p', '--root', '--no-renames', sha]) })
  return out.trim().split(/\s+/)[0] || null
}

/** Patch ids of every non-merge commit on `ref` that is not reachable from `notRef`. */
function patchIdsOn(git, ref, notRef) {
  const log = git(['log', '-p', '--no-merges', '--no-renames', '--format=commit %H', ref, `^${notRef}`])
  const ids = new Set()
  if (!log.trim()) return ids
  for (const row of git(['patch-id', '--stable'], { input: log }).split('\n')) {
    const id = row.split(' ')[0]
    if (id) ids.add(id)
  }
  return ids
}

// ---------------------------------------------------------------------------------------------------------------
// The scan: which commits since the baseline touch shared paths, and what each one is.

/**
 * Units since `start` on the source's first-parent line, oldest first. A non-merge commit on that line is one unit.
 * A PR merge (`Merge pull request #n from …`) contributes the non-merge commits on its branch's first-parent line;
 * a merge inside a PR that only refreshes the branch from the base is ignored. Any other merge (a merge from another
 * line of history, such as an upstream repository) is not proposed: it goes to Needs decision.
 */
export function scanUnits(git, { start, tip, lists, listed = new Map() }) {
  const units = []
  const needsDecision = []
  const resolved = []
  // A merge from another line stays owed, so the baseline cannot move past it, until the settings name it resolved.
  const otherLine = (entry, reason) => {
    if (listed.has(entry.sha)) resolved.push({ ...entry, reason: `not proposed: ${listed.get(entry.sha)}` })
    else needsDecision.push({ ...entry, reason, owed: true })
  }
  const firstParent = git(['rev-list', '--first-parent', '--reverse', `${start}..${tip}`]).split('\n').filter(Boolean)
  for (const landing of firstParent) {
    const c = commitInfo(git, landing)
    if (c.parents.length <= 1) {
      units.push({ ...c, landing, landedAt: c.date, pr: prNumber(c.subject), mergeStatus: null })
      continue
    }
    const prMatch = /^Merge pull request #(\d+) from /.exec(c.subject)
    if (!prMatch) {
      otherLine({ sha: landing, subject: c.subject, author: c.author, pr: null, landing, landedAt: c.date }, 'a merge from another line of history; its commits are not proposed')
      continue
    }
    const [base, branch] = c.parents
    const mergeStatus = trailer(c.message, 'Upstream-Status')
    for (const inner of git(['rev-list', '--first-parent', '--reverse', `${base}..${branch}`]).split('\n').filter(Boolean)) {
      const i = commitInfo(git, inner)
      if (i.parents.length > 1) {
        const newcomers = git(['rev-list', i.parents[1], `^${i.parents[0]}`, `^${base}`]).trim()
        if (newcomers) {
          otherLine({ sha: inner, subject: i.subject, author: i.author, pr: Number(prMatch[1]), landing, landedAt: c.date }, 'a merge from another line of history inside the PR; its commits are not proposed')
        }
        continue
      }
      units.push({ ...i, landing, landedAt: c.date, pr: Number(prMatch[1]), mergeStatus })
    }
  }
  for (const u of units) {
    u.paths = changedPaths(git, u.sha)
    u.shared = u.paths.filter((p) => classify(p, lists) === 'shared')
  }
  return { units: units.filter((u) => u.shared.length > 0), needsDecision, resolved, order: firstParent }
}

function prNumber(subject) {
  const m = /\(#(\d+)\)$/.exec(subject)
  return m ? Number(m[1]) : null
}

/** What the target already has: commits named by origin lines and hand-port trailers, reachable commits, patch ids. */
function targetKnowledge(git, { targetRef, config }) {
  const log = git(['log', '--format=%H%x00%B%x1e', targetRef])
  const origins = []
  const named = new Set()
  for (const row of log.split('\x1e')) {
    const [sha, message] = row.replace(/^\n/, '').split('\0')
    if (!sha || message === undefined) continue
    const found = originsOf(message)
    const hand = trailer(message, config.handPortTrailer)
    if (hand) found.push(hand.split(/\s+/)[0])
    for (const o of found) named.add(o)
    // The job's own -x line is the last one in a message.
    if (found.length) origins.push({ commit: sha, origin: found[found.length - 1] })
  }
  const reachable = new Set(git(['rev-list', targetRef]).split('\n').filter(Boolean))
  return { origins, named, reachable }
}

function isNamed(named, sha) {
  if (named.has(sha)) return true
  for (const n of named) if (n.length < 40 && sha.startsWith(n)) return true
  return false
}

/**
 * The baseline (§3.4 step 2), and where the scan starts. The baseline is the newest origin line on the target that
 * names an ancestor of the source tip. The last merged sync PR's `Baseline after merge:` line is read too: after a
 * squash merge it replaces the origin lines, which are lost; after a merge-commit merge, the scan starts from the
 * older of the two, so a commit that one batch could not apply stays in scope for the next.
 */
export function findBaseline(git, { knowledge, tip, lastMerged, targetRef, override }) {
  const notes = []
  const isAncestor = (sha) => git.ok(['merge-base', '--is-ancestor', sha, tip])
  const fromOrigins = knowledge.origins.find((o) => git.ok(['cat-file', '-e', `${o.origin}^{commit}`]) && isAncestor(o.origin))?.origin ?? null
  let fromBody = null
  let squashed = false
  if (lastMerged) {
    const b = bodyBaseline(lastMerged.body)
    if (b && git.ok(['cat-file', '-e', `${b}^{commit}`]) && isAncestor(b)) fromBody = git(['rev-parse', b]).trim()
    if (lastMerged.mergeCommit && git.ok(['cat-file', '-e', `${lastMerged.mergeCommit}^{commit}`])) {
      const parents = git(['log', '-1', '--format=%P', lastMerged.mergeCommit]).trim().split(' ')
      const message = git(['log', '-1', '--format=%B', lastMerged.mergeCommit])
      squashed = parents.length === 1 && originsOf(message).length === 0 && git.ok(['merge-base', '--is-ancestor', lastMerged.mergeCommit, targetRef])
    }
  }
  if (squashed) {
    notes.push({ reason: `sync PR #${lastMerged.number} was squash-merged, so its origin lines are lost; the baseline comes from its body. Merge sync PRs with a merge commit (${lastMerged.url}).` })
  }
  let baseline = fromOrigins
  let start = fromOrigins
  if (fromBody && (squashed || !fromOrigins)) {
    baseline = fromBody
    start = fromBody
  } else if (fromBody && fromOrigins && git.ok(['merge-base', '--is-ancestor', fromBody, fromOrigins])) {
    start = fromBody
  }
  if (override) {
    // An explicit baseline is a floor: it starts the scan when nothing else names a baseline, and it starts it earlier
    // when the target's newest origin line is newer (a hand-routed commit landing ahead of older shared ones).
    if (!git.ok(['cat-file', '-e', `${override}^{commit}`]) || !isAncestor(override)) {
      throw new Error(`--baseline ${override} is not an ancestor of the source tip`)
    }
    const floor = git(['rev-parse', override]).trim()
    if (!baseline) baseline = start = floor
    else if (floor !== start && git.ok(['merge-base', '--is-ancestor', floor, start])) start = floor
  }
  if (!baseline) {
    throw new Error('baseline not found: no origin line on the target names an ancestor of the source tip, and no merged sync PR names one; pass --baseline <sha> for the first run')
  }
  return { baseline, start, fromOrigins, fromBody, squashed, notes }
}

/**
 * The settings' `localOnlyCommits`, resolved to full commit ids. A key must be 7 to 40 lower-case hex characters naming
 * exactly one commit on the source's branch; anything else stops the job, so a mistyped key cannot let its commit through.
 */
export function listedCommits(git, config) {
  const listed = new Map()
  const bad = []
  for (const [key, reason] of Object.entries(config.localOnlyCommits ?? {})) {
    const r = /^[0-9a-f]{7,40}$/.test(key) ? git.try(['rev-parse', '--verify', '--quiet', `${key}^{commit}`]) : { ok: false }
    const sha = r.ok ? r.stdout.trim() : ''
    // The scratch clone holds the target's history too: a key must name a commit of the source's own line.
    if (!sha || !git.ok(['merge-base', '--is-ancestor', sha, SOURCE_REF])) bad.push(key)
    else listed.set(sha, String(reason))
  }
  if (bad.length) throw new Error(`localOnlyCommits: ${bad.map((k) => JSON.stringify(k)).join(', ')} name no single commit on the source's branch`)
  return listed
}

/** Sorts scanned units into skipped, already in the target, and to apply. */
export function sortUnits(git, units, { knowledge, targetPatchIds, config, listed = new Map() }) {
  const toApply = []
  const skipped = []
  const inTarget = []
  const needsDecision = []
  for (const u of units) {
    // A commit's own trailer wins. A commit the settings name (one that landed before the trailer rule, or with a
    // value nobody can fix now) is local-only, ahead of its PR merge's trailer. Otherwise the PR merge's trailer.
    const own = upstreamStatus(trailer(u.message, 'Upstream-Status'), config.localOnlyValues)
    if (listed.has(u.sha) && (own.kind === 'untagged' || own.kind === 'unknown')) u.status = { kind: 'local-only', detail: listed.get(u.sha) }
    else if (own.kind !== 'untagged') u.status = own
    else u.status = upstreamStatus(u.mergeStatus, config.localOnlyValues)
    if (isNamed(knowledge.named, u.sha) || knowledge.reachable.has(u.sha)) {
      inTarget.push({ ...u, how: 'origin' })
      continue
    }
    if (u.status.kind === 'local-only') {
      skipped.push({ ...u, reason: `local only${u.status.detail ? `: ${u.status.detail}` : ''}` })
      continue
    }
    if (u.status.kind === 'ported-from') {
      skipped.push({ ...u, reason: `came from VTI Keyring (${u.status.detail})` })
      continue
    }
    const id = patchId(git, u.sha)
    if (id && targetPatchIds.has(id)) {
      inTarget.push({ ...u, how: 'patch id' })
      continue
    }
    if (u.status.kind === 'posted') {
      skipped.push({ ...u, reason: `posted by hand: ${u.status.detail}` })
      continue
    }
    if (u.status.kind === 'unknown') {
      needsDecision.push({ ...u, reason: `unknown Upstream-Status value "${u.status.detail}"; not applied until the settings name it or it is ported by hand`, owed: true })
      continue
    }
    if (u.status.kind === 'untagged') needsDecision.push({ ...u, reason: 'untagged: applied as a candidate; tag it' })
    toApply.push(u)
  }
  return { toApply, skipped, inTarget, needsDecision }
}

// ---------------------------------------------------------------------------------------------------------------
// Applying the batch

function restorePath(git, path, rev) {
  if (git.ok(['cat-file', '-e', `${rev}:${path}`])) git(['checkout', rev, '--', path])
  else git(['rm', '-q', '-f', '--ignore-unmatch', '--', path])
}

/**
 * Cherry-picks one commit with `-x -s`. Paths that are not shared are put back as they were (the commit is then
 * Ported). A conflict on a shared path aborts it (Conflicts); a commit that ends up changing nothing is skipped.
 */
export function applyOne(git, u, lists) {
  const before = git(['rev-parse', 'HEAD']).trim()
  const r = git.try(['cherry-pick', '-x', '-s', u.sha])
  if (!r.ok) {
    const conflicted = splitZ(git(['diff', '--name-only', '--diff-filter=U', '-z']))
    const sharedConflicts = conflicted.filter((p) => classify(p, lists) === 'shared')
    if (sharedConflicts.length) {
      git.try(['cherry-pick', '--abort'])
      return { kind: 'conflict', files: sharedConflicts }
    }
    for (const p of conflicted) restorePath(git, p, 'HEAD')
    if (!git.try(['cherry-pick', '--continue']).ok) {
      // Nothing left to commit: the change is already there.
      git.try(['cherry-pick', '--skip'])
      git(['reset', '-q', '--hard', before])
      return { kind: 'empty' }
    }
  }
  const dropped = u.paths.filter((p) => classify(p, lists) !== 'shared')
  if (dropped.length) {
    for (const p of dropped) restorePath(git, p, `${before}`)
    if (git.ok(['diff', '--cached', '--quiet', before])) {
      git(['reset', '-q', '--hard', before])
      return { kind: 'empty' }
    }
    git(['commit', '-q', '--amend', '--no-edit', '--no-verify'])
    return { kind: 'ported', dropped }
  }
  return { kind: 'applied' }
}

/** Applies the batch in order. A commit that conflicts or leaks a brand word holds back every later one sharing a file. */
export function applyBatch(git, toApply, { lists, entries }) {
  const included = []
  const ported = []
  const conflicts = []
  const empty = []
  const blocked = new Map()
  for (const u of toApply) {
    const hit = u.shared.find((p) => blocked.has(p))
    if (hit) {
      conflicts.push({ ...u, reason: `held back: touches \`${hit}\`, like ${short(blocked.get(hit))} which was not applied` })
      for (const p of u.shared) if (!blocked.has(p)) blocked.set(p, u.sha)
      continue
    }
    const before = git(['rev-parse', 'HEAD']).trim()
    const result = applyOne(git, u, lists)
    if (result.kind === 'conflict') {
      conflicts.push({ ...u, reason: `does not apply: conflict in ${result.files.map((f) => `\`${f}\``).join(', ')}` })
      for (const p of u.shared) if (!blocked.has(p)) blocked.set(p, u.sha)
      continue
    }
    if (result.kind === 'empty') {
      empty.push(u)
      continue
    }
    const diff = git(['diff', '--no-color', '--no-ext-diff', '--unified=0', '--no-renames', before, 'HEAD'])
    const hits = scanAdded(diff, entries, lists)
    if (hits.length) {
      git(['reset', '-q', '--hard', before])
      const h = hits[0]
      conflicts.push({ ...u, reason: `brand leak: ${h.path}:${h.line} (${h.entry.id})${hits.length > 1 ? ` and ${hits.length - 1} more` : ''}` })
      for (const p of u.shared) if (!blocked.has(p)) blocked.set(p, u.sha)
      continue
    }
    if (result.kind === 'ported') ported.push({ ...u, dropped: result.dropped })
    else included.push(u)
  }
  return { included, ported, conflicts, empty }
}

// ---------------------------------------------------------------------------------------------------------------
// The job

function syncBranchName(git, prefix, now, remote) {
  const date = now.toISOString().slice(0, 10)
  for (let n = 1; ; n++) {
    const name = `${prefix}${date}${n > 1 ? `-${n}` : ''}`
    const seen = git.try(['ls-remote', '--exit-code', '--heads', remote, name])
    if (seen.status === 2) return name
    if (!seen.ok) throw new Error(`cannot read the target's branches: ${seen.stderr.trim()}`)
  }
}

/**
 * Runs one mode. Returns { mode, exitCode, text, result? , opened? }. `github` is a client from github.mjs, or null.
 */
export async function runSync(opts) {
  const {
    mode,
    sourceDir = process.cwd(),
    sourceRef = 'HEAD',
    baselineOverride = null,
    github = null,
    now = new Date(),
    committer = null,
    pushToken = null,
    configText = null,
  } = opts
  if (!['audit', 'dry-run', 'run'].includes(mode)) throw new Error(`unknown mode "${mode}"`)
  if (mode === 'run' && !github) throw new Error('run mode needs GitHub access')
  if (mode === 'run' && !committer) throw new Error('run mode needs a committer (VTI_SYNC_COMMITTER_NAME and VTI_SYNC_COMMITTER_EMAIL)')

  const srcGit = makeGit(sourceDir)
  const sourceTip = srcGit(['rev-parse', `${sourceRef}^{commit}`]).trim()
  const config = JSON.parse(configText ?? srcGit(['show', `${sourceTip}:${CONFIG}`]))
  const targetUrl = opts.targetUrl ?? config.target.url
  const targetBranch = opts.targetBranch ?? config.target.branch

  const ownWork = !opts.work
  const work = opts.work ?? mkdtempSync(join(tmpdir(), 'vti-sync-'))
  try {
    execFileSync('git', ['clone', '-q', '--no-tags', '--single-branch', '--branch', targetBranch, targetUrl, work], { stdio: 'pipe' })
    const ident = committer ?? { name: 'vti-sync dry run', email: 'dry-run@example.invalid' }
    const git = makeGit(work, {
      GIT_COMMITTER_NAME: ident.name,
      GIT_COMMITTER_EMAIL: ident.email,
    })
    git(['config', 'commit.gpgsign', 'false'])
    git(['config', 'user.name', ident.name])
    git(['config', 'user.email', ident.email])
    git(['fetch', '-q', '--no-tags', realpathSync(sourceDir), `+${sourceTip}:${SOURCE_REF}`])
    const targetRef = `refs/remotes/origin/${targetBranch}`

    const lists = listsAt(SOURCE_REF, work)
    if (lists.problems.length) throw new Error(`path lists at the source tip:\n${lists.problems.join('\n')}`)
    const entries = compileDenylist(JSON.parse(git(['show', `${SOURCE_REF}:${DENYLIST}`])))

    const listed = listedCommits(git, config)
    const pulls = github ? await github.syncPulls(config.syncBranchPrefix) : []
    const lastMerged = pulls.filter((p) => p.mergedAt).sort((a, b) => b.mergedAt.localeCompare(a.mergedAt))[0] ?? null
    const open = pulls.filter((p) => p.state === 'open')

    const knowledge = targetKnowledge(git, { targetRef, config })
    const base = findBaseline(git, { knowledge, tip: sourceTip, lastMerged, targetRef, override: baselineOverride })
    const scan = scanUnits(git, { start: base.start, tip: sourceTip, lists, listed })
    const shared = git.try(['merge-base', targetRef, SOURCE_REF])
    const targetPatchIds = patchIdsOn(git, targetRef, shared.ok ? shared.stdout.trim() : SOURCE_REF)
    const sorted = sortUnits(git, scan.units, { knowledge, targetPatchIds, config, listed })
    const seen = new Set([...scan.units, ...scan.needsDecision, ...scan.resolved].map((u) => u.sha))
    const unmatched = [...listed.keys()].filter((sha) => !seen.has(sha))
    const listNote = unmatched.length ? `Note: localOnlyCommits names ${unmatched.length} commit(s) not among this scan's shared commits: ${unmatched.map(short).join(', ')}.\n` : ''

    if (mode === 'audit') {
      const report = audit({ now, config, base, scan, sorted, open })
      return { ...report, text: listNote + report.text }
    }

    git(['switch', '-q', '-c', 'sync-batch', targetRef])
    const applied = applyBatch(git, sorted.toApply, { lists, entries })
    const finalDiff = git(['diff', '--no-color', '--no-ext-diff', '--unified=0', '--no-renames', `${targetRef}...HEAD`])
    const finalHits = scanAdded(finalDiff, entries, lists)
    // Owed: what a later batch must still see. Commits not applied, unknown values, and merges from another line.
    const owed = new Set([...applied.conflicts, ...scan.needsDecision, ...sorted.needsDecision].filter((u) => u.owed || applied.conflicts.includes(u)).map((u) => u.landing))
    const firstOwedLanding = scan.order.find((l) => owed.has(l))
    const result = {
      sourceTip,
      baseline: base.baseline,
      included: applied.included,
      ported: applied.ported,
      conflicts: applied.conflicts,
      inTarget: sorted.inTarget,
      skipped: [...sorted.skipped, ...scan.resolved, ...applied.empty.map((u) => ({ ...u, reason: 'already in VTI Keyring (applies as no change)' }))],
      needsDecision: [...base.notes, ...scan.needsDecision, ...sorted.needsDecision],
      leakSummary: finalHits.length ? `${finalHits.length} hit(s), see the job log` : 'clean',
      baselineAfterMerge: firstOwedLanding ? git(['rev-parse', `${firstOwedLanding}^1`]).trim() : sourceTip,
    }
    const body = prBody(result, config)
    const count = result.included.length + result.ported.length
    const nothing =
      count + result.conflicts.length + result.needsDecision.length === 0 ||
      open.some((p) => sameBatch(readMarker(p.body), result))
    const summary =
      `Baseline ${short(base.baseline)} (origin lines: ${base.fromOrigins ? short(base.fromOrigins) : 'none'}; last sync PR body: ${base.fromBody ? short(base.fromBody) : 'none'}), scan from ${short(base.start)}. ` +
      `Included ${result.included.length}, ported ${result.ported.length}, conflicts ${result.conflicts.length}, skipped ${result.skipped.length}, needs decision ${result.needsDecision.length}, already in VTI Keyring ${sorted.inTarget.length}.`

    if (mode === 'dry-run' || nothing) {
      return {
        mode,
        exitCode: 0,
        result,
        nothing,
        text: `${summary}\n${listNote}${nothing ? 'Nothing new: no PR would be opened.\n' : ''}\n${body}\n`,
      }
    }

    // run: push a new branch (never an existing one, never forced) and open one draft PR.
    const remote = opts.pushUrl ?? targetUrl
    // The credential goes in the environment, not on git's command line, where other processes could read it.
    const basic = pushToken ? Buffer.from(`x-access-token:${pushToken}`).toString('base64') : null
    const authEnv = basic
      ? { GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'http.https://github.com/.extraheader', GIT_CONFIG_VALUE_0: `AUTHORIZATION: basic ${basic}` }
      : {}
    const redact = (text) => [pushToken, basic].filter(Boolean).reduce((t, secret) => t.replaceAll(secret, '***'), text)
    const branch = syncBranchName(makeGit(work), config.syncBranchPrefix, now, remote)
    const pushed = git.try(['push', '--quiet', remote, `HEAD:refs/heads/${branch}`], {
      env: { ...process.env, GIT_EDITOR: 'true', GIT_COMMITTER_NAME: ident.name, GIT_COMMITTER_EMAIL: ident.email, ...authEnv },
    })
    if (!pushed.ok) throw new Error(`push of ${branch} failed: ${redact(pushed.stderr).trim()}`)
    const title = config.prTitle.replace('{date}', now.toISOString().slice(0, 10))
    const opened = await github.openDraft({ title, head: branch, base: targetBranch, body })
    for (const p of open) await github.closeAsSuperseded(p.number, opened.url)
    return { mode, exitCode: 0, result, opened, branch, text: `${summary}\n${listNote}Opened ${opened.url} from ${branch}.\n` }
  } finally {
    if (ownWork) rmSync(work, { recursive: true, force: true })
  }
}

function audit({ now, config, base, scan, sorted, open }) {
  const listedIn = new Map()
  for (const p of open) {
    const m = readMarker(p.body)
    if (!m) continue
    for (const k of ['included', 'ported']) for (const s of m[k] ?? []) listedIn.set(s, `in open sync PR #${p.number}`)
    for (const k of ['conflicts', 'skipped', 'needsDecision']) for (const s of m[k] ?? []) if (!listedIn.has(s)) listedIn.set(s, `listed in open sync PR #${p.number} (${k})`)
  }
  const rows = []
  const maxAgeMs = (config.auditMaxAgeHours ?? 48) * 3600 * 1000
  let late = 0
  const consider = (u, state) => {
    const age = now.getTime() - new Date(u.landedAt ?? now).getTime()
    const missing = state === null
    if (missing && age > maxAgeMs) late++
    const mark = missing ? (age > maxAgeMs ? 'MISSING' : 'pending') : 'ok     '
    rows.push({ u, text: `${mark} ${short(u.sha)} ${state ?? `in none (landed ${Math.floor(age / 3600000)} h ago)`} — ${u.subject}` })
  }
  for (const u of sorted.inTarget) consider(u, `in VTI Keyring (${u.how})`)
  for (const u of [...sorted.skipped, ...scan.resolved]) consider(u, `skipped: ${u.reason}`)
  for (const u of sorted.toApply) consider(u, listedIn.get(u.sha) ?? null)
  for (const n of [...sorted.needsDecision.filter((n) => n.owed), ...scan.needsDecision]) consider(n, listedIn.get(n.sha) ?? null)
  // In the order the commits landed on the source's first-parent line.
  const order = new Map(scan.order.map((l, i) => [l, i]))
  rows.sort((a, b) => (order.get(a.u.landing) ?? 0) - (order.get(b.u.landing) ?? 0))
  const head = `Audit from ${short(base.start)} (baseline ${short(base.baseline)}): ${rows.length} shared commit(s); ${late} older than ${config.auditMaxAgeHours ?? 48} h are in VTI Keyring, an open sync PR, or the skipped list: ${late ? 'NO' : 'yes'}.`
  return { mode: 'audit', exitCode: late ? 1 : 0, text: [head, ...rows.map((r) => r.text), ...base.notes.map((n) => `note: ${n.reason}`)].join('\n') + '\n' }
}

// ---------------------------------------------------------------------------------------------------------------

async function main(argv) {
  const [mode, ...rest] = argv
  const opt = (name) => {
    const i = rest.indexOf(name)
    return i >= 0 ? rest[i + 1] : undefined
  }
  const configText = opt('--config') ? readFileSync(opt('--config'), 'utf8') : null
  let github = null
  if (!rest.includes('--no-github')) {
    const { githubClient } = await import('./github.mjs')
    const sourceDir = opt('--source') ?? process.cwd()
    const config = JSON.parse(configText ?? execFileSync('git', ['show', `${opt('--source-ref') ?? 'HEAD'}:${CONFIG}`], { cwd: sourceDir, encoding: 'utf8' }))
    const token = mode === 'run' ? process.env.VTI_SYNC_TOKEN : process.env.GITHUB_TOKEN
    github = githubClient({ repo: config.target.repo, token })
  }
  const committer =
    process.env.VTI_SYNC_COMMITTER_NAME && process.env.VTI_SYNC_COMMITTER_EMAIL
      ? { name: process.env.VTI_SYNC_COMMITTER_NAME, email: process.env.VTI_SYNC_COMMITTER_EMAIL }
      : null
  const out = await runSync({
    mode,
    sourceDir: opt('--source'),
    sourceRef: opt('--source-ref'),
    targetUrl: opt('--target-url'),
    targetBranch: opt('--target-branch'),
    baselineOverride: opt('--baseline') ?? null,
    work: opt('--work'),
    github,
    now: opt('--now') ? new Date(opt('--now')) : new Date(),
    committer: mode === 'run' ? committer : null,
    pushToken: mode === 'run' ? process.env.VTI_SYNC_TOKEN ?? null : null,
    configText,
  })
  process.stdout.write(out.text)
  if (opt('--out')) writeFileSync(opt('--out'), out.text)
  process.exitCode = out.exitCode
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((e) => {
    console.error(`vti-sync: ${e.message}`)
    process.exit(2)
  })
}
