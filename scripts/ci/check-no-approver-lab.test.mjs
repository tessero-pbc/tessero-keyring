// The approver-key-lab bundle check: it must fail on a bundle carrying the lab and pass on one without it, in both
// directions (--expect for the test build), and refuse an empty or missing bundle rather than pass it.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const script = path.join(path.dirname(fileURLToPath(import.meta.url)), 'check-no-approver-lab.sh')
const run = (...args) => spawnSync('bash', [script, ...args], { encoding: 'utf8' })
const withBundle = (content, fn) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'approver-lab-'))
  const file = path.join(dir, 'index.bundle')
  fs.writeFileSync(file, content)
  try {
    return fn(file)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

const LAB = 'var a="APPROVER_KEY_LAB_BUILD";var b="TEST BUILD: not shipped. Approver key lab screen.";var c="ApproverKeyTestGateOpen";'

test('a bundle carrying the lab fails, naming what it found', () => {
  withBundle(LAB, (file) => {
    const r = run(file, 'test bundle')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /approver key lab is in this bundle/)
    assert.match(r.stderr, /APPROVER_KEY_LAB_BUILD/)
  })
})

test('one marker alone is enough to fail', () => {
  for (const marker of ['APPROVER_KEY_LAB_BUILD', 'Approver key lab screen', 'ApproverKeyTestGateOpen']) {
    withBundle(`var a=1;var m="${marker}";`, (file) => assert.equal(run(file).status, 1, marker))
  }
})

test('a bundle without it passes (the control for the failures above)', () => {
  withBundle('var a=1;var approverKeyLabBuild=!1;', (file) => {
    const r = run(file, 'test bundle')
    assert.equal(r.status, 0, r.stderr)
    assert.match(r.stdout, /no approver key lab/)
  })
})

test('--expect passes on the test build and fails on a default build', () => {
  withBundle(LAB, (file) => assert.equal(run('--expect', file).status, 0))
  withBundle('var a=1;', (file) => {
    const r = run('--expect', file, 'default build')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /should be an approver key lab test build/)
  })
  // Half a lab is not the lab: a partial match fails --expect.
  withBundle('var a="APPROVER_KEY_LAB_BUILD";', (file) => assert.equal(run('--expect', file).status, 1))
})

test('an empty or missing bundle is refused, not passed', () => {
  withBundle('', (file) => {
    assert.equal(run(file).status, 2)
    assert.equal(run('--expect', file).status, 2)
  })
  assert.equal(run('/nonexistent/index.bundle').status, 2)
})
