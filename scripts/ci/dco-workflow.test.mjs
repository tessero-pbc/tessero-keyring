// node --test scripts/ci/dco-workflow.test.mjs
// Guards the shape of .github/workflows/dco.yml: the check runs the base commit's copy of the script, never the PR's.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const wf = fs.readFileSync(path.join(here, '..', '..', '.github', 'workflows', 'dco.yml'), 'utf8')
const lines = wf.split('\n').filter((l) => !l.trim().startsWith('#'))

test('the script and its ref list are read from the base commit', () => {
  assert.ok(lines.some((l) => /git show "\$BASE:scripts\/ci\/dco-check\.mjs"/.test(l)))
  assert.ok(lines.some((l) => /git show "\$BASE:scripts\/ci\/dco-upstream-refs\.json"/.test(l)))
})

test('the only node invocation runs the copy outside the working tree', () => {
  const runs = lines.filter((l) => /\bnode\s/.test(l) && /dco-check/.test(l))
  assert.equal(runs.length, 1)
  assert.match(runs[0], /node "\$dir\/dco-check\.mjs"/)
  assert.doesNotMatch(runs[0], /scripts\/ci/)
})

test("the PR's own copy is used only in the bootstrap branch, with a warning", () => {
  const cps = lines.filter((l) => /^\s*cp\s.*scripts\/ci\/dco-check\.mjs/.test(l))
  assert.equal(cps.length, 1)
  const at = (re) => lines.findIndex((l) => re.test(l))
  assert.ok(at(/::warning/) < lines.indexOf(cps[0]) && at(/^\s*else\s*$/) < at(/::warning/))
  assert.ok(lines.some((l) => l.includes('::warning') && l.includes('DCO bootstrap')))
})
