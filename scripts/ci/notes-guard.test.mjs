import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('./notes-guard.mjs', import.meta.url))
const TF = '.github/testflight/whats-new.md'
const PLAY = '.github/play/whats-new.md'

function repo(t) {
  const dir = mkdtempSync(join(tmpdir(), 'notes-guard-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const git = (...args) =>
    execFileSync(
      'git',
      ['-c', 'user.name=t', '-c', 'user.email=t@example.org', '-c', 'commit.gpgsign=false', ...args],
      {
        cwd: dir,
        stdio: 'pipe',
      }
    )
  const write = (path, text) => {
    mkdirSync(join(dir, dirname(path)), { recursive: true })
    writeFileSync(join(dir, path), text)
  }
  const commit = (message) => git('add', '-A') && git('commit', '-q', '--allow-empty', '--no-verify', '-m', message)
  const run = (env = {}) =>
    spawnSync('node', [script], {
      cwd: dir,
      encoding: 'utf8',
      env: { ...process.env, ALLOW_UNCHANGED_NOTES: '', ...env },
    })
  git('init', '-q')
  write(TF, '• Old\n')
  write(PLAY, '• Old\n')
  write('app/src/a.ts', 'export const a = 1\n')
  write('app/package.json', JSON.stringify({ dependencies: { '@bifold/core': 'workspace:*', react: '19.0.0' } }))
  commit('first build')
  git('tag', 'staging-v0.2.0-210')
  return { git, write, commit, run }
}

test('app code changed but the notes did not: the build stops and names both files', (t) => {
  const { write, commit, run } = repo(t)
  write('app/src/a.ts', 'export const a = 2\n')
  commit('fix: a')
  const { status, stdout } = run()
  assert.equal(status, 1)
  assert.match(stdout, /::error::The app changed since staging-v0\.2\.0-210 \(app\/src\/a\.ts\)/)
  assert.match(stdout, /\.github\/testflight\/whats-new\.md and \.github\/play\/whats-new\.md did not/)
})

test('both notes files updated with the change: the build goes ahead', (t) => {
  const { write, commit, run } = repo(t)
  write('packages/core/src/b.ts', 'export const b = 1\n')
  write(TF, '• New\n')
  write(PLAY, '• New\n')
  commit('feat: b, with notes')
  const { status, stdout } = run()
  assert.equal(status, 0)
  assert.match(stdout, /the notes in both files changed too/)
})

test('only one notes file updated: the build stops and names the other', (t) => {
  const { write, commit, run } = repo(t)
  write('app/src/a.ts', 'export const a = 2\n')
  write(TF, '• New\n')
  commit('fix: a, TestFlight notes only')
  const { status, stdout } = run()
  assert.equal(status, 1)
  assert.match(stdout, /but the notes in \.github\/play\/whats-new\.md did not/)
  assert.doesNotMatch(stdout, /testflight\/whats-new\.md did not/)
})

test('notes_unchanged_ok lets the build through with a warning', (t) => {
  const { write, commit, run } = repo(t)
  write('app/src/a.ts', 'export const a = 2\n')
  commit('fix: a')
  const { status, stdout } = run({ ALLOW_UNCHANGED_NOTES: 'true' })
  assert.equal(status, 0)
  assert.match(stdout, /::warning::.*Going ahead: notes_unchanged_ok is set\./)
})

test('only what testers never get changed: the notes can stay', (t) => {
  const { write, commit, run } = repo(t)
  write('app/__tests__/a.test.ts', 'test\n')
  write('packages/core/src/__mocks__/m.ts', 'mock\n')
  write('packages/core/src/c.test.tsx', 'test\n')
  write('packages/core/README.md', 'doc\n')
  write('packages/core/scripts/gen.mjs', 'tool\n')
  write('packages/core/jest.config.js', 'config\n')
  write('packages/witness-server/src/w.ts', 'server\n')
  write('app/universal-link-site/index.html', 'page\n')
  write('scripts/ci/x.mjs', 'ci\n')
  write('docs/plan.md', 'doc\n')
  commit('tests, docs, tools, a server and a hosted page only')
  const { status, stdout } = run()
  assert.equal(status, 0)
  assert.match(stdout, /Nothing that ships changed since staging-v0\.2\.0-210/)
})

test('notes updated in an earlier commit than the app change still count', (t) => {
  const { write, commit, run } = repo(t)
  write(TF, '• New\n')
  write(PLAY, '• New\n')
  commit('docs: notes first')
  write('app/src/a.ts', 'export const a = 2\n')
  commit('fix: a, after the notes')
  const { status } = run()
  assert.equal(status, 0)
})

test('an edit to the instruction lines alone is not new notes', (t) => {
  const { write, commit, run } = repo(t)
  write('app/src/a.ts', 'export const a = 2\n')
  write(TF, '# reworded instructions\n• Old\n')
  write(PLAY, '# reworded instructions\n• Old\n')
  commit('fix: a, notes header only')
  const { status, stdout } = run()
  assert.equal(status, 1)
  assert.match(stdout, /testflight\/whats-new\.md and \.github\/play\/whats-new\.md did not/)
})

test('a dependency lock or patch change ships too', (t) => {
  const { write, commit, run } = repo(t)
  write('yarn.lock', 'lock\n')
  write('.yarn/patches/x.patch', 'patch\n')
  commit('chore: bump a dependency')
  const { status, stdout } = run()
  assert.equal(status, 1)
  assert.match(stdout, /yarn\.lock/)
})

test('a build made on a branch that later merged is the last build, not an older nearer tag', (t) => {
  const { git, write, commit, run } = repo(t)
  git('checkout', '-q', '-b', 'pr')
  write('app/src/a.ts', 'export const a = 5\n')
  write(TF, '• For 212\n')
  write(PLAY, '• For 212\n')
  commit('feat: built from the pull request branch')
  git('tag', 'staging-v0.2.0-212')
  git('checkout', '-q', '-')
  write('app/src/b.ts', 'export const b = 1\n')
  commit('fix: b on the release branch')
  git('tag', 'staging-v0.2.0-211')
  git('merge', '-q', '--no-ff', '--no-edit', 'pr')
  // Nearest by distance is 211; the last build in this history is 212, built from the merged branch.
  const { stdout } = run()
  assert.match(stdout, /since staging-v0\.2\.0-212/)
  assert.doesNotMatch(stdout, /not in this branch's history/)
})

test('a newer staging tag outside this branch stops the build', (t) => {
  const { git, write, commit, run } = repo(t)
  git('checkout', '-q', '-b', 'other')
  write('app/src/a.ts', 'export const a = 3\n')
  commit('built elsewhere')
  git('tag', 'staging-v0.2.0-211')
  git('checkout', '-q', '-')
  write(TF, '• New\n')
  write(PLAY, '• New\n')
  commit('docs: notes')
  const { status, stdout } = run()
  assert.equal(status, 1)
  assert.match(stdout, /staging-v0\.2\.0-211 is newer than staging-v0\.2\.0-210 but is not in this branch's history/)
})

test('no staging tag yet: nothing to compare, the build goes ahead', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'notes-guard-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  execFileSync('git', ['init', '-q'], { cwd: dir })
  execFileSync(
    'git',
    [
      '-c',
      'user.name=t',
      '-c',
      'user.email=t@example.org',
      '-c',
      'commit.gpgsign=false',
      'commit',
      '-q',
      '--allow-empty',
      '-m',
      'x',
    ],
    { cwd: dir }
  )
  const { status, stdout } = spawnSync('node', [script], { cwd: dir, encoding: 'utf8' })
  assert.equal(status, 0)
  assert.match(stdout, /No staging tag yet/)
})
