import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { notesFrom } from './release-notes.mjs'

const script = fileURLToPath(new URL('./release-notes.mjs', import.meta.url))
const root = fileURLToPath(new URL('../../', import.meta.url))

function repo(t) {
  const dir = mkdtempSync(join(tmpdir(), 'release-notes-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const git = (...args) =>
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.org', '-c', 'commit.gpgsign=false', ...args], {
      cwd: dir,
      stdio: 'pipe',
    })
  const commit = (message) => git('add', '-A') && git('commit', '-q', '--allow-empty', '--no-verify', '-m', message)
  git('init', '-q')
  return { dir, git, commit, run: (max = '500') => spawnSync('node', [script, 'notes.md', max], { cwd: dir, encoding: 'utf8' }) }
}

test('instruction lines and surrounding blank lines are dropped', () => {
  assert.deepEqual(notesFrom('# how to\n\n• One\n\n• Two\n\n', 500), { notes: '• One\n\n• Two', cut: false })
})

test('the limit counts characters, not bytes, and never splits one', () => {
  assert.equal(notesFrom('•'.repeat(500), 500).cut, false)
  const { notes, cut } = notesFrom('•'.repeat(501), 500)
  assert.equal(cut, true)
  assert.equal([...notes].length, 500)
  assert.ok(!notes.includes('�'))
})

test('notes unchanged since the last staging tag are still used, with a warning', (t) => {
  const { dir, git, commit, run } = repo(t)
  writeFileSync(join(dir, 'notes.md'), '# how to\n• Hello testers\n')
  commit('docs: notes')
  git('tag', 'staging-v0.2.0-207')
  commit('Merge pull request #1 from a/b\n\nSigned-off-by: Someone <s@example.org>')
  const { status, stdout, stderr } = run()
  assert.equal(status, 0)
  assert.equal(stdout, '• Hello testers\n')
  assert.match(stderr, /::warning file=notes\.md::The notes have not changed since staging-v0\.2\.0-207/)
})

test('notes changed since the last staging tag carry no warning', (t) => {
  const { dir, git, commit, run } = repo(t)
  writeFileSync(join(dir, 'notes.md'), '• Old\n')
  commit('docs: notes')
  git('tag', 'staging-v0.2.0-207')
  writeFileSync(join(dir, 'notes.md'), '• New\n')
  commit('docs: new notes')
  const { stdout, stderr } = run()
  assert.equal(stdout, '• New\n')
  assert.doesNotMatch(stderr, /::warning/)
})

test('a missing file, or one with only instructions, prints nothing and does not fail', (t) => {
  const { dir, commit, run } = repo(t)
  commit('chore: start')
  assert.deepEqual([run().status, run().stdout], [0, ''])
  writeFileSync(join(dir, 'notes.md'), '# only instructions\n')
  assert.deepEqual([run().status, run().stdout], [0, ''])
})

test("this repository's own notes fit their stores' limits", () => {
  for (const [file, max] of [
    ['.github/play/whats-new.md', 500],
    ['.github/testflight/whats-new.md', 3900],
  ]) {
    const { notes, cut } = notesFrom(readFileSync(join(root, file), 'utf8'), max)
    assert.ok(notes.length > 0, `${file} holds no notes`)
    assert.equal(cut, false, `${file} is longer than ${max} characters`)
  }
})

test('both platforms take their notes through this script', () => {
  const workflow = readFileSync(join(root, '.github/workflows/staging.yaml'), 'utf8')
  assert.ok(workflow.includes('node scripts/ci/release-notes.mjs .github/play/whats-new.md 500'))
  assert.ok(workflow.includes('node scripts/ci/release-notes.mjs .github/testflight/whats-new.md 3900'))
})
