// node --test scripts/ci/dco-check.test.mjs
// The upstream-aware DCO check (dco-check.mjs), against throwaway git repositories built in a temp directory. Nothing
// here touches the real repository or the real HOME's git config.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { after, before, test } from 'node:test'

import { check, isSignedOffByOwner, loadRefs, main, messageHasSignoff, parseSignoffs } from './dco-check.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const script = path.join(here, 'dco-check.mjs')

const ME = { name: 'Dana Dev', email: 'dana@example.com' }
const OTHER = { name: 'Oscar Other', email: 'oscar@example.com' }

let tmp
before(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dco-check-test-'))
})
after(() => fs.rmSync(tmp, { recursive: true, force: true }))

const env = (who) => ({
  PATH: process.env.PATH,
  HOME: tmp,
  XDG_CONFIG_HOME: path.join(tmp, 'xdg'),
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_AUTHOR_NAME: who.name,
  GIT_AUTHOR_EMAIL: who.email,
  GIT_COMMITTER_NAME: who.name,
  GIT_COMMITTER_EMAIL: who.email,
})

let counter = 0
const repoOf = () => {
  const dir = path.join(tmp, `repo-${counter++}`)
  fs.mkdirSync(dir)
  const r = {
    dir,
    git: (args, who = ME) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', env: env(who) }).trim(),
  }
  r.git(['init', '-q', '-b', 'main'])
  r.git(['config', 'commit.gpgsign', 'false'])
  r.commit = (msg, who = ME, opts = {}) => {
    fs.writeFileSync(path.join(dir, `f${counter++}.txt`), msg)
    r.git(['add', '-A'], who)
    r.git(['commit', '-q', '-m', msg, ...(opts.args || [])], who)
    return r.git(['rev-parse', 'HEAD'])
  }
  return r
}
const signed = (msg, who = ME) => `${msg}\n\nSigned-off-by: ${who.name} <${who.email}>`

// A repo with an "upstream" ref holding commits that carry no sign-off, merged into a feature branch.
const withUpstream = () => {
  const r = repoOf()
  r.commit(signed('root'))
  r.git(['update-ref', 'refs/remotes/up/main', 'HEAD'])
  r.git(['checkout', '-q', '-b', 'upstream-work'])
  const u1 = r.commit('upstream change without sign-off', OTHER)
  r.git(['update-ref', 'refs/remotes/up/main', 'HEAD'])
  r.git(['checkout', '-q', 'main'])
  return { r, u1 }
}

const run = (r, args) => spawnSync('node', [script, '--repo', r.dir, ...args], { encoding: 'utf8', env: { PATH: process.env.PATH, HOME: tmp } })

test('parseSignoffs: reads trailers, lower-cases the email, ignores look-alikes', () => {
  assert.deepEqual(parseSignoffs('x\n\nSigned-off-by: A B <A@Ex.com>\nsigned-off-by: C <c@x.io>'), [
    { name: 'A B', email: 'a@ex.com' },
    { name: 'C', email: 'c@x.io' },
  ])
  assert.deepEqual(parseSignoffs('Signed-off-by: nobody\nNot-Signed-off-by: A <a@x.io>\n  Signed-off-by: A <a@x.io>'), [])
})

test('isSignedOffByOwner: author or committer, name and email both', () => {
  const c = { authorName: 'A', authorEmail: 'a@x.io', committerName: 'C', committerEmail: 'c@x.io' }
  assert.ok(isSignedOffByOwner({ ...c, message: 'm\n\nSigned-off-by: A <a@x.io>' }))
  assert.ok(isSignedOffByOwner({ ...c, message: 'm\n\nSigned-off-by: C <C@x.io>' }))
  assert.ok(!isSignedOffByOwner({ ...c, message: 'm\n\nSigned-off-by: A <c@x.io>' }))
  assert.ok(!isSignedOffByOwner({ ...c, message: 'm\n\nSigned-off-by: B <a@x.io>' }))
})

test('a valid sign-off passes', () => {
  const r = repoOf()
  const base = r.commit(signed('base'))
  r.commit(signed('feature'))
  const res = check({ repo: r.dir, base, head: 'HEAD', refs: [base] })
  assert.equal(res.failing.length, 0)
  assert.equal(res.checked.length, 1)
})

test('a missing sign-off is flagged', () => {
  const r = repoOf()
  const base = r.commit(signed('base'))
  r.commit('no trailer here')
  const res = check({ repo: r.dir, base, head: 'HEAD', refs: [base] })
  assert.equal(res.failing.length, 1)
  assert.match(res.failing[0].why, /no Signed-off-by/)
})

test('a sign-off by a different person is flagged', () => {
  const r = repoOf()
  const base = r.commit(signed('base'))
  r.commit(signed('signed for someone else', OTHER), ME)
  const res = check({ repo: r.dir, base, head: 'HEAD', refs: [base] })
  assert.equal(res.failing.length, 1)
  assert.match(res.failing[0].why, /does not match author/)
})

test('a sign-off by the committer only is accepted', () => {
  const r = repoOf()
  const base = r.commit(signed('base'))
  fs.writeFileSync(path.join(r.dir, 'x'), 'x')
  r.git(['add', '-A'])
  const e = { ...env(OTHER), GIT_COMMITTER_NAME: ME.name, GIT_COMMITTER_EMAIL: ME.email }
  execFileSync('git', ['-C', r.dir, 'commit', '-q', '-m', signed('committer signs', ME)], { env: e })
  const res = check({ repo: r.dir, base, head: 'HEAD', refs: [base] })
  assert.equal(res.failing.length, 0)
})

test('an upstream-reachable commit is exempt, with its ref, even without a sign-off', () => {
  const { r } = withUpstream()
  const base = r.git(['rev-parse', 'main'])
  r.git(['merge', '-q', '--no-ff', '--signoff', '-m', 'Merge up/main', 'up/main'])
  const res = check({ repo: r.dir, base, head: 'HEAD', refs: ['up/main'] })
  assert.equal(res.exempt.length, 1)
  assert.equal(res.exempt[0].ref, 'up/main')
  assert.equal(res.failing.length, 0)
  assert.equal(res.checked.length, 1, 'the signed merge commit itself is checked')
})

test('an unsigned merge commit is flagged while the upstream commits it brings stay exempt', () => {
  const { r } = withUpstream()
  const base = r.git(['rev-parse', 'main'])
  r.git(['merge', '-q', '--no-ff', '-m', 'Merge up/main without sign-off', 'up/main'])
  const res = check({ repo: r.dir, base, head: 'HEAD', refs: ['up/main'] })
  assert.equal(res.exempt.length, 1)
  assert.equal(res.failing.length, 1)
  assert.equal(res.failing[0].commit.subject, 'Merge up/main without sign-off')
})

test('the same commit is not exempt when it is not reachable from a listed ref', () => {
  const { r } = withUpstream()
  const base = r.git(['rev-parse', 'main'])
  r.git(['merge', '-q', '--no-ff', '--signoff', '-m', 'Merge', 'up/main'])
  r.git(['update-ref', 'refs/remotes/other/main', base])
  const res = check({ repo: r.dir, base, head: 'HEAD', refs: ['other/main'] })
  assert.equal(res.exempt.length, 0)
  assert.equal(res.failing.length, 1)
})

test('an unknown upstream ref is an error, not an exemption (fail closed)', () => {
  const { r } = withUpstream()
  const base = r.git(['rev-parse', 'main'])
  r.git(['merge', '-q', '--no-ff', '--signoff', '-m', 'Merge', 'up/main'])
  assert.throws(() => check({ repo: r.dir, base, head: 'HEAD', refs: ['up/main', 'nope/main'] }), /upstream ref 'nope\/main' does not resolve/)
  const p = run(r, ['--base', base, '--head', 'HEAD', '--refs', 'nope/main'])
  assert.equal(p.status, 2)
  assert.match(p.stderr, /nope\/main/)
})

test('a bad base or head is an error', () => {
  const r = repoOf()
  r.commit(signed('base'))
  assert.throws(() => check({ repo: r.dir, base: 'missing', head: 'HEAD', refs: ['HEAD'] }), /base 'missing' does not resolve/)
})

test('loadRefs: the shipped config lists berkman/main and mickens/main; a bad config is an error', () => {
  assert.deepEqual(loadRefs(path.join(here, 'dco-upstream-refs.json')), ['berkman/main', 'mickens/main'])
  const bad = path.join(tmp, 'bad.json')
  fs.writeFileSync(bad, '{"refs": []}')
  assert.throws(() => loadRefs(bad), /non-empty array/)
  fs.writeFileSync(bad, 'not json')
  assert.throws(() => loadRefs(bad), /cannot read/)
  assert.throws(() => loadRefs(path.join(tmp, 'absent.json')), /cannot read/)
})

test('CLI: exit 0 with exempt commits listed with their ref; 1 on a failing commit; 2 on usage', () => {
  const { r } = withUpstream()
  const base = r.git(['rev-parse', 'main'])
  r.git(['merge', '-q', '--no-ff', '--signoff', '-m', 'Merge up/main', 'up/main'])
  const cfg = path.join(tmp, 'refs.json')
  fs.writeFileSync(cfg, JSON.stringify({ refs: ['up/main'] }))
  const ok = run(r, ['--base', base, '--head', 'HEAD', '--config', cfg])
  assert.equal(ok.status, 0, ok.stderr)
  assert.match(ok.stdout, /1 checked and signed off, 1 exempt .*, 0 failing/)
  assert.match(ok.stdout, /upstream change without sign-off {2}\[reachable from up\/main\]/)

  r.commit('unsigned follow-up')
  const bad = run(r, ['--base', base, '--head', 'HEAD', '--config', cfg])
  assert.equal(bad.status, 1)
  assert.match(bad.stdout, /FAILING:[\s\S]*unsigned follow-up/)

  assert.equal(run(r, []).status, 2)
  assert.equal(run(r, ['--base', base, '--head', 'HEAD', '--config', path.join(tmp, 'absent.json')]).status, 2)
})

test('commit-msg mode: a trailer passes, none fails, an unreadable file is an error', () => {
  assert.ok(messageHasSignoff('feat: x\n\nSigned-off-by: A <a@x.io>'))
  const f = path.join(tmp, 'msg')
  const silent = () => {}
  fs.writeFileSync(f, 'feat: x\n\nSigned-off-by: A <a@x.io>\n')
  assert.equal(main(['--message-file', f], silent, silent), 0)
  fs.writeFileSync(f, 'feat: x\n')
  assert.equal(main(['--message-file', f], silent, silent), 1)
  assert.equal(main(['--message-file', path.join(tmp, 'absent')], silent, silent), 2)
})
