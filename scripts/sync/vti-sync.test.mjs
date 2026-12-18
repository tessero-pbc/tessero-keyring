// node --test scripts/sync/
//
// The sync job against scratch repositories only: a source clone and a bare "target" made here, and a fake GitHub
// client. Nothing here reaches the network. Brand words come from .sync/brand-denylist.json's samples, never from
// literals, because this file is on a shared path.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

import { bodyBaseline, originsOf, readMarker, runSync, trailer, upstreamStatus } from './vti-sync.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const denylistPath = join(here, '..', '..', '.sync/brand-denylist.json')
const host = JSON.parse(readFileSync(denylistPath, 'utf8')).entries.find((e) => e.category === 'host').sample

const ANN = { name: 'Ann Author', email: 'ann@example.invalid' }
const BOB = { name: 'Bob Target', email: 'bob@example.invalid' }
const BOT = { name: 'sync-bot', email: 'sync-bot@example.invalid' }
const DAY = '2026-12-17T03:00:00Z'

const roots = []
after(() => roots.forEach((d) => rmSync(d, { recursive: true, force: true })))
function scratch(name) {
  const d = mkdtempSync(join(tmpdir(), `vti-sync-${name}-`))
  roots.push(d)
  return d
}

function repo(dir, who = ANN) {
  const g = (args, input) =>
    execFileSync('git', ['-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args], {
      cwd: dir,
      encoding: 'utf8',
      input,
      env: {
        ...process.env,
        GIT_AUTHOR_NAME: who.name,
        GIT_AUTHOR_EMAIL: who.email,
        GIT_COMMITTER_NAME: who.name,
        GIT_COMMITTER_EMAIL: who.email,
      },
    }).trim()
  g.write = (files) => {
    for (const [path, text] of Object.entries(files)) {
      if (text === null) rmSync(join(dir, path), { force: true })
      else {
        mkdirSync(dirname(join(dir, path)), { recursive: true })
        writeFileSync(join(dir, path), text)
      }
    }
  }
  g.commit = (files, subject, status) => {
    g.write(files)
    g(['add', '-A'])
    const lines = [subject, '', 'Body.', '']
    if (status) lines.push(`Upstream-Status: ${status}`)
    lines.push(`Signed-off-by: ${who.name} <${who.email}>`)
    g(['commit', '-q', '-F', '-'], lines.join('\n') + '\n')
    return g(['rev-parse', 'HEAD'])
  }
  return g
}

const CONFIG = {
  about: 'test',
  source: { repo: 'example/source', branch: 'main', name: 'Source Keyring' },
  target: { repo: 'example/target', url: 'unused', branch: 'main' },
  syncBranchPrefix: 'sync/test-',
  prTitle: 'Shared changes, {date}',
  localOnlyValues: ['local-only'],
  handPortTrailer: 'Origin-RevId',
  reviewNote: 'Review note.',
  auditMaxAgeHours: 48,
}

/**
 * A source repository and a bare target that share a base commit. The source then gets, in order: c1 candidate,
 * c2 local-only, c3 mixed (shared + never-sync + unlisted), c4 untagged, c5 adds a brand host, c6 touches c5's file,
 * c7 the same patch the target already has, c8 conflicts with the target, c9 touches c8's file, i (candidate),
 * a PR merge #7 with commit h and a refresh merge inside, and a merge from an unrelated history.
 */
function fixture() {
  const src = scratch('src')
  const s = repo(src)
  s(['init', '-q', '-b', 'main'])
  mkdirSync(join(src, '.sync'))
  copyFileSync(denylistPath, join(src, '.sync/brand-denylist.json'))
  const base = s.commit(
    {
      '.sync/shared-paths.txt': 'app/src/**\n',
      '.sync/never-sync.txt': 'app/brand/**\n',
      '.sync/vti-sync.json': JSON.stringify(CONFIG, null, 2),
      'package.json': '{}\n',
      'app/brand/x.ts': 'x\n',
      'app/src/a.ts': 'a\n',
      'app/src/b.ts': 'b\n',
      'app/src/c.ts': 'c\n',
      'app/src/f.ts': 'f\n',
      'app/src/g.ts': 'g\n',
    },
    'chore: base',
  )

  const targetBare = scratch('target')
  execFileSync('git', ['clone', '-q', '--bare', src, targetBare])
  const tw = scratch('tw')
  execFileSync('git', ['clone', '-q', targetBare, tw])
  const t = repo(tw, BOB)
  const x7 = t.commit({ 'app/src/f.ts': 'f\nseven\n' }, 'fix: seven, landed in the target first')
  t.commit({ 'app/src/g.ts': 'g changed in the target\n' }, 'fix: g in the target')
  t(['push', '-q', 'origin', 'main'])

  const c = {}
  c.c1 = s.commit({ 'app/src/a.ts': 'a\none\n' }, 'feat: one', 'candidate')
  c.c2 = s.commit({ 'app/src/b.ts': 'b\ntwo\n' }, 'feat: two, local', 'local-only: our own endpoint')
  c.c3 = s.commit({ 'app/src/c.ts': 'c\nthree\n', 'app/brand/x.ts': 'x\nthree\n', 'package.json': '{"three":1}\n' }, 'feat: three, mixed', 'candidate')
  c.c4 = s.commit({ 'app/src/d.ts': 'four\n' }, 'feat: four, untagged')
  c.c5 = s.commit({ 'app/src/e.ts': `export const url = '${host}'\n` }, 'feat: five, leaks a host', 'candidate')
  c.c6 = s.commit({ 'app/src/e.ts': `export const url = '${host}'\nexport const six = 6\n` }, 'feat: six, after five', 'candidate')
  c.c7 = s.commit({ 'app/src/f.ts': 'f\nseven\n' }, 'fix: seven', 'candidate')
  c.c8 = s.commit({ 'app/src/g.ts': 'g changed here\n' }, 'fix: eight, conflicts', 'candidate')
  c.c9 = s.commit({ 'app/src/g.ts': 'g changed here\nnine\n' }, 'fix: nine, after eight', 'candidate')
  const beforePr = s(['rev-parse', 'HEAD'])
  s(['switch', '-q', '-c', 'feat'])
  c.h = s.commit({ 'app/src/h.ts': 'h\n' }, 'feat: h, in a PR', 'candidate')
  s(['switch', '-q', 'main'])
  c.i = s.commit({ 'app/src/i.ts': 'i\n' }, 'feat: i', 'candidate')
  s(['switch', '-q', 'feat'])
  s(['merge', '-q', '--no-ff', '-m', "Merge branch 'main' into feat", 'main'])
  s(['switch', '-q', 'main'])
  s(['merge', '-q', '--no-ff', '-m', 'Merge pull request #7 from example/feat\n\nfeat: h', 'feat'])
  c.pr7 = s(['rev-parse', 'HEAD'])
  s(['switch', '-q', '--orphan', 'up'])
  s.commit({ 'app/src/up.ts': 'up\n' }, 'feat: from another history', 'candidate')
  s(['switch', '-q', 'main'])
  s(['merge', '-q', '--no-ff', '--allow-unrelated-histories', '-m', "Merge remote-tracking branch 'up/main'", 'up'])
  c.up = s(['rev-parse', 'HEAD'])
  return { src, s, targetBare, tw, t, base, beforePr, x7, c }
}

function fakeGithub(pulls = []) {
  const calls = []
  return {
    calls,
    pulls,
    async syncPulls() {
      return pulls
    },
    async openDraft(args) {
      calls.push(['open', args])
      const number = 100 + calls.length
      return { number, url: `https://example.invalid/pull/${number}` }
    },
    async closeAsSuperseded(number, url) {
      calls.push(['close', number, url])
    },
  }
}

const shas = (list) => list.map((u) => u.sha)

describe('message helpers', () => {
  it('reads origin lines, trailers and statuses', () => {
    const m = 'feat: x\n\nBody.\n\nUpstream-Status: candidate\nSigned-off-by: A <a@x>\n(cherry picked from commit 0123456789abcdef0123456789abcdef01234567)\nSigned-off-by: B <b@x>\n'
    assert.deepEqual(originsOf(m), ['0123456789abcdef0123456789abcdef01234567'])
    assert.equal(trailer(m, 'Upstream-Status'), 'candidate')
    assert.equal(trailer('feat: x\n\nUpstream-Status: candidate in the body\n\nmore', 'Upstream-Status'), null)
    assert.deepEqual(upstreamStatus('local-only: why', ['local-only']), { kind: 'local-only', detail: 'why' })
    assert.deepEqual(upstreamStatus('posted https://example.invalid/1', ['local-only']), { kind: 'posted', detail: 'https://example.invalid/1' })
    assert.equal(upstreamStatus('ported-from abc', ['local-only']).kind, 'ported-from')
    assert.equal(upstreamStatus(null, ['local-only']).kind, 'untagged')
    assert.equal(upstreamStatus('maybe', ['local-only']).kind, 'unknown')
    assert.equal(bodyBaseline('x\nBaseline after merge: 0123456789ab'), '0123456789ab')
  })
})

describe('dry-run, from a given baseline', () => {
  const f = fixture()
  const work = scratch('work')
  rmSync(work, { recursive: true })
  let out
  it('sorts every commit', async () => {
    out = await runSync({ mode: 'dry-run', sourceDir: f.src, targetUrl: f.targetBare, baselineOverride: f.base, work, now: new Date(DAY) })
    const r = out.result
    const { c } = f
    assert.deepEqual(shas(r.included), [c.c1, c.c4, c.i, c.h])
    assert.deepEqual(shas(r.ported), [c.c3])
    assert.deepEqual(r.ported[0].dropped, ['app/brand/x.ts', 'package.json'])
    assert.deepEqual(shas(r.skipped), [c.c2])
    assert.deepEqual(shas(r.conflicts), [c.c5, c.c6, c.c8, c.c9])
    assert.match(r.conflicts[0].reason, /^brand leak: app\/src\/e.ts:1 /)
    assert.match(r.conflicts[1].reason, /held back: touches `app\/src\/e.ts`/)
    assert.match(r.conflicts[2].reason, /does not apply: conflict in `app\/src\/g.ts`/)
    assert.match(r.conflicts[3].reason, /held back: touches `app\/src\/g.ts`/)
    assert.deepEqual(
      r.needsDecision.map((n) => n.sha),
      [c.up, c.c4],
    )
    assert.equal(r.leakSummary, 'clean')
    assert.ok(!out.nothing)
  })
  it('keeps each author and sign-off, adds the -x line and the committer sign-off, and drops non-shared paths', () => {
    const g = repo(work)
    const log = g(['log', '--format=%an|%cn%n%B%x1e', 'refs/remotes/origin/main..HEAD']).split('\x1e').map((s) => s.trim()).filter(Boolean)
    assert.equal(log.length, 5)
    for (const entry of log) {
      const [who, ...msg] = entry.split('\n')
      assert.equal(who, `${ANN.name}|vti-sync dry run`)
      const text = msg.join('\n')
      assert.match(text, /\(cherry picked from commit [0-9a-f]{40}\)\nSigned-off-by: vti-sync dry run <dry-run@example.invalid>$/)
      assert.ok(text.includes(`Signed-off-by: ${ANN.name} <${ANN.email}>`))
    }
    const ported = g(['log', '-1', '--format=%H', '--grep', 'three, mixed', 'HEAD'])
    assert.deepEqual(g(['diff-tree', '--no-commit-id', '--name-only', '-r', ported]).split('\n'), ['app/src/c.ts'])
    assert.match(g(['log', '-1', '--format=%B', ported]), new RegExp(`cherry picked from commit ${f.c.c3}`))
  })
  it('writes a body with five sections, the marker, and the baseline as its last line', () => {
    const body = out.text.slice(out.text.indexOf('Shared commits'))
    const headings = [...body.matchAll(/^## (.+)$/gm)].map((m) => m[1])
    assert.deepEqual(headings, ['Included', 'Conflicts', 'Ported', 'Skipped', 'Needs decision'])
    const lines = body.trimEnd().split('\n')
    // The oldest commit not applied is c5, so the next run must start from its parent, c4.
    assert.equal(lines[lines.length - 1], `Baseline after merge: ${f.c.c4}`)
    assert.deepEqual(readMarker(body).conflicts, [f.c.c5, f.c.c6, f.c.c8, f.c.c9])
  })
})

/** A small source: u1 candidate, u2 with a mistyped value, u3 candidate, then a merge from an unrelated history. */
function smallFixture() {
  const src = scratch('small')
  const s = repo(src)
  s(['init', '-q', '-b', 'main'])
  mkdirSync(join(src, '.sync'))
  copyFileSync(denylistPath, join(src, '.sync/brand-denylist.json'))
  const base = s.commit(
    {
      '.sync/shared-paths.txt': 'app/src/**\n',
      '.sync/never-sync.txt': 'app/brand/**\n',
      '.sync/vti-sync.json': JSON.stringify(CONFIG, null, 2),
      'app/brand/x.ts': 'x\n',
      'app/src/a.ts': 'a\n',
    },
    'chore: base',
  )
  const targetBare = scratch('small-target')
  execFileSync('git', ['clone', '-q', '--bare', src, targetBare])
  const tw = scratch('small-tw')
  execFileSync('git', ['clone', '-q', targetBare, tw])
  const u1 = s.commit({ 'app/src/u1.ts': '1\n' }, 'feat: u1', 'candidate')
  const u2 = s.commit({ 'app/src/u2.ts': '2\n' }, 'feat: u2', 'candiate')
  const u3 = s.commit({ 'app/src/u3.ts': '3\n' }, 'feat: u3', 'candidate')
  s(['switch', '-q', '--orphan', 'up'])
  s.commit({ 'app/src/up.ts': 'up\n' }, 'feat: from another history', 'candidate')
  s(['switch', '-q', 'main'])
  s(['merge', '-q', '--no-ff', '--allow-unrelated-histories', '-m', "Merge remote-tracking branch 'up/main'", 'up'])
  const up = s(['rev-parse', 'HEAD'])
  return { src, s, targetBare, t: repo(tw, BOB), base, u1, u2, u3, up }
}

describe('nothing drops out of scope after a merged batch', () => {
  const f = smallFixture()
  const gh = fakeGithub()
  let merged
  it('keeps an unknown value and a merge from another line owed, so the next baseline stays before them', async () => {
    const first = await runSync({ mode: 'run', sourceDir: f.src, targetUrl: f.targetBare, baselineOverride: f.base, github: gh, now: new Date(DAY), committer: BOT })
    assert.deepEqual(shas(first.result.included), [f.u1, f.u3])
    assert.deepEqual(first.result.needsDecision.map((n) => n.sha), [f.up, f.u2])
    assert.equal(first.result.baselineAfterMerge, f.u1)
    f.t(['fetch', '-q', 'origin', first.branch])
    f.t(['merge', '-q', '--no-ff', '-m', 'Merge pull request #101 from example/sync', 'FETCH_HEAD'])
    f.t(['push', '-q', 'origin', 'main'])
    merged = { number: 101, state: 'closed', mergedAt: DAY, mergeCommit: f.t(['rev-parse', 'HEAD']), head: first.branch, body: gh.calls[0][1].body, url: 'https://example.invalid/pull/101' }
  })
  it('sees them again the next night, with no floor, and the audit fails once they are late', async () => {
    const landed = new Date(f.s(['log', '-1', '--format=%cI', 'HEAD']))
    const later = new Date(landed.getTime() + 72 * 3600 * 1000)
    const night2 = await runSync({ mode: 'dry-run', sourceDir: f.src, targetUrl: f.targetBare, github: fakeGithub([merged]), now: later })
    assert.deepEqual(night2.result.needsDecision.map((n) => n.sha), [f.up, f.u2])
    assert.deepEqual(night2.result.included, [])
    const audit = await runSync({ mode: 'audit', sourceDir: f.src, targetUrl: f.targetBare, github: fakeGithub([merged]), now: later })
    assert.equal(audit.exitCode, 1, audit.text)
    assert.match(audit.text, new RegExp(`MISSING ${f.u2.slice(0, 12)}`))
    assert.match(audit.text, new RegExp(`MISSING ${f.up.slice(0, 12)}`))
  })
  it('lets the settings resolve them, after which the baseline moves on', async () => {
    // With only u2 resolved, the merge from another line still holds the baseline before itself.
    const onlyU2 = { ...CONFIG, localOnlyCommits: { [f.u2]: 'mistyped value; kept here' } }
    const partial = await runSync({ mode: 'dry-run', sourceDir: f.src, targetUrl: f.targetBare, github: fakeGithub([merged]), configText: JSON.stringify(onlyU2), now: new Date(DAY) })
    assert.deepEqual(partial.result.needsDecision.map((n) => n.sha), [f.up])
    assert.equal(partial.result.baselineAfterMerge, f.u3)
    const settings = { ...CONFIG, localOnlyCommits: { [f.u2.slice(0, 9)]: 'mistyped value; kept here', [f.up]: 'came from another repository' } }
    const night3 = await runSync({ mode: 'dry-run', sourceDir: f.src, targetUrl: f.targetBare, github: fakeGithub([merged]), configText: JSON.stringify(settings), now: new Date(DAY) })
    const skipped = new Map(night3.result.skipped.map((u) => [u.sha, u.reason]))
    assert.equal(skipped.get(f.u2), 'local only: mistyped value; kept here')
    assert.equal(skipped.get(f.up), 'not proposed: came from another repository')
    assert.deepEqual(night3.result.needsDecision, [])
    assert.equal(night3.result.baselineAfterMerge, f.up)
  })
  it('stops on a settings key that names no single commit on the source', async () => {
    // The last key is a commit only the target has: the scratch clone holds it, but it is not the source's.
    const targetOnly = f.t(['commit', '-q', '--allow-empty', '-m', 'target only']) || f.t(['rev-parse', 'HEAD'])
    f.t(['push', '-q', 'origin', 'main'])
    for (const key of ['ABCDEF0', 'abcdef0', ' abcdef01', 'zzzzzzz', targetOnly]) {
      const settings = { ...CONFIG, localOnlyCommits: { [key]: 'x' } }
      await assert.rejects(
        runSync({ mode: 'dry-run', sourceDir: f.src, targetUrl: f.targetBare, baselineOverride: f.base, configText: JSON.stringify(settings), now: new Date(DAY) }),
        /localOnlyCommits: .* name no single commit on the source's branch/,
        key,
      )
    }
  })
})

describe('commits named local-only in the settings', () => {
  it('skips an untagged commit the settings name, and leaves a tagged one to its trailer', async () => {
    const f = fixture()
    const settings = { ...CONFIG, localOnlyCommits: { [f.c.c4.slice(0, 12)]: 'named in the settings', [f.c.c1.slice(0, 12)]: 'ignored: c1 has a trailer' } }
    const out = await runSync({ mode: 'dry-run', sourceDir: f.src, targetUrl: f.targetBare, baselineOverride: f.base, configText: JSON.stringify(settings), now: new Date(DAY) })
    const skipped = new Map(out.result.skipped.map((u) => [u.sha, u.reason]))
    assert.equal(skipped.get(f.c.c4), 'local only: named in the settings')
    assert.ok(shas(out.result.included).includes(f.c.c1))
    assert.ok(!out.result.needsDecision.some((n) => n.sha === f.c.c4))
  })
})

describe('the baseline', () => {
  it('is required on the first run', async () => {
    const f = fixture()
    await assert.rejects(runSync({ mode: 'dry-run', sourceDir: f.src, targetUrl: f.targetBare }), /baseline not found/)
  })
})

describe('run, then the next nights', () => {
  const f = fixture()
  const gh = fakeGithub([{ number: 50, state: 'open', mergedAt: null, mergeCommit: null, head: 'sync/test-2026-12-16', body: 'old', url: 'https://example.invalid/pull/50' }])
  let first
  it('pushes a new branch and opens one draft PR, closing the previous one as superseded', async () => {
    first = await runSync({ mode: 'run', sourceDir: f.src, targetUrl: f.targetBare, baselineOverride: f.base, github: gh, now: new Date(DAY), committer: BOT })
    assert.equal(first.branch, 'sync/test-2026-12-17')
    const bare = repo(f.targetBare)
    assert.equal(bare(['rev-list', '--count', 'main..sync/test-2026-12-17']), '5')
    assert.equal(bare(['log', '-1', '--format=%cn <%ce>', 'sync/test-2026-12-17']), `${BOT.name} <${BOT.email}>`)
    assert.equal(gh.calls[0][0], 'open')
    assert.equal(gh.calls[0][1].head, 'sync/test-2026-12-17')
    assert.equal(gh.calls[0][1].base, 'main')
    assert.match(gh.calls[0][1].body, /Baseline after merge: [0-9a-f]{40}$/)
    assert.deepEqual(gh.calls[1], ['close', 50, 'https://example.invalid/pull/101'])
  })
  it('opens nothing when the open sync PR already proposes the same batch, and never reuses a branch', async () => {
    const open = [{ number: 101, state: 'open', mergedAt: null, mergeCommit: null, head: first.branch, body: gh.calls[0][1].body, url: 'https://example.invalid/pull/101' }]
    const again = fakeGithub(open)
    const out = await runSync({ mode: 'run', sourceDir: f.src, targetUrl: f.targetBare, baselineOverride: f.base, github: again, now: new Date(DAY), committer: BOT })
    assert.ok(out.nothing)
    assert.deepEqual(again.calls, [])
    f.s.commit({ 'app/src/k.ts': 'k\n' }, 'feat: k', 'candidate')
    const later = await runSync({ mode: 'run', sourceDir: f.src, targetUrl: f.targetBare, baselineOverride: f.base, github: again, now: new Date(DAY), committer: BOT })
    assert.equal(later.branch, 'sync/test-2026-12-17-2')
    assert.equal(again.calls.filter((c) => c[0] === 'close').length, 1)
  })
  it('after a merge-commit merge, finds the baseline from the -x lines and keeps the unapplied commits in scope', async () => {
    f.t(['fetch', '-q', 'origin', first.branch])
    f.t(['merge', '-q', '--no-ff', '-m', 'Merge pull request #101 from example/sync', 'FETCH_HEAD'])
    f.t(['push', '-q', 'origin', 'main'])
    const merged = { number: 101, state: 'closed', mergedAt: DAY, mergeCommit: f.t(['rev-parse', 'HEAD']), head: first.branch, body: gh.calls[0][1].body, url: 'https://example.invalid/pull/101' }
    f.s.commit({ 'app/src/l.ts': 'l\n' }, 'feat: l', 'candidate')
    const out = await runSync({ mode: 'dry-run', sourceDir: f.src, targetUrl: f.targetBare, github: fakeGithub([merged]), now: new Date(DAY) })
    assert.match(out.text, new RegExp(`origin lines: ${f.c.h.slice(0, 12)}`))
    assert.match(out.text, new RegExp(`scan from ${f.c.c4.slice(0, 12)}`))
    const r = out.result
    assert.deepEqual(shas(r.conflicts), [f.c.c5, f.c.c6, f.c.c8, f.c.c9])
    assert.equal(r.included.length, 2)
    assert.ok(!r.included.some((u) => [f.c.c1, f.c.c4, f.c.i, f.c.h].includes(u.sha)))
    // A body naming an older baseline rescans c1..c4: those are known by their origin lines. c3 went in as Ported,
    // so its patch id differs from the source commit's and only its origin line can say it is already there.
    const older = { ...merged, body: merged.body.replace(/Baseline after merge: [0-9a-f]+$/, `Baseline after merge: ${f.base}`) }
    const rescan = await runSync({ mode: 'dry-run', sourceDir: f.src, targetUrl: f.targetBare, github: fakeGithub([older]), now: new Date(DAY) })
    const known = new Map(rescan.result.inTarget.map((u) => [u.sha, u.how]))
    assert.equal(known.get(f.c.c3), 'origin')
    assert.equal(known.get(f.c.c1), 'origin')
    assert.equal(known.get(f.c.c7), 'patch id')
    assert.ok(![...rescan.result.included, ...rescan.result.ported, ...rescan.result.skipped].some((u) => u.sha === f.c.c3))
    // An explicit --baseline is a floor: the scan starts there even though the origin lines name h.
    const floored = await runSync({ mode: 'dry-run', sourceDir: f.src, targetUrl: f.targetBare, baselineOverride: f.base, now: new Date(DAY) })
    assert.match(floored.text, new RegExp(`origin lines: ${f.c.h.slice(0, 12)}`))
    assert.match(floored.text, new RegExp(`scan from ${f.base.slice(0, 12)}`))
    assert.deepEqual(shas(floored.result.conflicts), [f.c.c5, f.c.c6, f.c.c8, f.c.c9])
    // Without the PR body, the -x lines alone start after h: the plan's rule, which loses the unapplied commits.
    const bare = await runSync({ mode: 'dry-run', sourceDir: f.src, targetUrl: f.targetBare, now: new Date(DAY) })
    assert.deepEqual(bare.result.conflicts, [])
  })
})

describe('after a squash merge', () => {
  it('takes the baseline from the PR body and lists the squash under Needs decision', async () => {
    const f = fixture()
    const gh = fakeGithub()
    const first = await runSync({ mode: 'run', sourceDir: f.src, targetUrl: f.targetBare, baselineOverride: f.base, github: gh, now: new Date(DAY), committer: BOT })
    f.t(['fetch', '-q', 'origin', first.branch])
    f.t(['merge', '-q', '--squash', 'FETCH_HEAD'])
    f.t(['commit', '-q', '-m', 'Shared changes (#101)'])
    f.t(['push', '-q', 'origin', 'main'])
    const merged = { number: 101, state: 'closed', mergedAt: DAY, mergeCommit: f.t(['rev-parse', 'HEAD']), head: first.branch, body: gh.calls[0][1].body, url: 'https://example.invalid/pull/101' }
    const out = await runSync({ mode: 'dry-run', sourceDir: f.src, targetUrl: f.targetBare, github: fakeGithub([merged]), now: new Date(DAY) })
    assert.equal(out.result.baseline, f.c.c4)
    assert.match(out.result.needsDecision[0].reason, /squash-merged/)
    // i and h were in the squash: their patch ids differ from it, so they apply as no change.
    const skipped = out.result.skipped.filter((u) => /no change/.test(u.reason)).map((u) => u.sha)
    assert.deepEqual(skipped, [f.c.i, f.c.h])
  })
})

describe('audit', () => {
  const f = fixture()
  const landed = new Date(f.s(['log', '-1', '--format=%cI', 'HEAD']))
  const at = (hours) => new Date(landed.getTime() + hours * 3600 * 1000)
  it('fails when a shared commit older than 48 hours is accounted for nowhere', async () => {
    const out = await runSync({ mode: 'audit', sourceDir: f.src, targetUrl: f.targetBare, baselineOverride: f.base, now: at(72) })
    assert.equal(out.exitCode, 1)
    assert.match(out.text, new RegExp(`MISSING ${f.c.c1.slice(0, 12)}`))
    assert.match(out.text, new RegExp(`ok      ${f.c.c2.slice(0, 12)} skipped: local only`))
    assert.match(out.text, new RegExp(`ok      ${f.c.c7.slice(0, 12)} in VTI Keyring \\(patch id\\)`))
  })
  it('passes while they are younger than 48 hours', async () => {
    const out = await runSync({ mode: 'audit', sourceDir: f.src, targetUrl: f.targetBare, baselineOverride: f.base, now: at(1) })
    assert.equal(out.exitCode, 0)
    assert.match(out.text, /pending/)
  })
  it('passes when the open sync PR includes or lists every one', async () => {
    const dry = await runSync({ mode: 'dry-run', sourceDir: f.src, targetUrl: f.targetBare, baselineOverride: f.base, now: at(72) })
    const body = dry.text.slice(dry.text.indexOf('Shared commits'))
    const open = [{ number: 9, state: 'open', mergedAt: null, mergeCommit: null, head: 'sync/test-x', body, url: 'https://example.invalid/pull/9' }]
    const out = await runSync({ mode: 'audit', sourceDir: f.src, targetUrl: f.targetBare, baselineOverride: f.base, github: fakeGithub(open), now: at(72) })
    assert.equal(out.exitCode, 0, out.text)
    assert.doesNotMatch(out.text, /MISSING/)
  })
})
