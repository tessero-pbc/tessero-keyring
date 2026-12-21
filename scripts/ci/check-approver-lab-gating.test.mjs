// The approver-key-lab gating check: it passes on this repository, and it fails for each way the lab could reach a
// default build. Each failure case copies the few files the check reads into a temp tree, breaks one thing, and
// expects a problem that names it (so a check that fails for another reason does not pass the test by accident).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { checkGating } from './check-approver-lab-gating.mjs'

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const FILES = [
  'app/App.tsx',
  'app/src/screens/Developer.tsx',
  'app/src/approver-key-lab/index.tsx',
  'app/metro/approverKeyLabStub.tsx',
  'app/metro/isApproverKeyLabImport.js',
  'app/metro.config.js',
  'app/jest.config.js',
  'app/android/app/build.gradle',
  'app/android/gradle.properties',
  'packages/core/src/index.ts',
  '.github/workflows/staging.yaml',
  '.github/workflows/test-builds.yml',
]
const LAB_WORKFLOW = '.github/workflows/approver-key-lab-build.yml'

const tree = (mutate) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'approver-gating-'))
  for (const f of FILES) {
    const src = path.join(repo, f)
    if (!fs.existsSync(src)) continue
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true })
    fs.copyFileSync(src, path.join(dir, f))
  }
  const edit = (f, fn) => fs.writeFileSync(path.join(dir, f), fn(fs.readFileSync(path.join(dir, f), 'utf8')))
  const add = (f, content) => {
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true })
    fs.writeFileSync(path.join(dir, f), content)
  }
  try {
    mutate?.({ edit, add, dir })
    return checkGating(dir)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}
const expectProblem = (problems, re) => assert.ok(problems.some((p) => re.test(p)), `no problem matching ${re} in:\n${problems.join('\n')}`)

test('this repository is gated', () => {
  assert.deepEqual(checkGating(repo), [])
})

test('the copied tree is clean too (the control for the failures below)', () => {
  assert.deepEqual(tree(), [])
})

test('the core barrel naming the screen fails', () => {
  expectProblem(tree(({ edit }) => edit('packages/core/src/index.ts', (s) => s + "\nexport { default as ApproverKeyTest } from './screens/ApproverKeyTest'\n")), /packages\/core\/src\/index\.ts names the approver key lab/)
})

test('another app file importing the screen directly fails', () => {
  expectProblem(tree(({ add }) => add('app/src/screens/Other.tsx', "import ApproverKeyTest from '@/approver-key-lab/ApproverKeyTest'\n")), /Other\.tsx imports '@\/approver-key-lab\/ApproverKeyTest'/)
})

test('a caller importing past the door fails (the metro swap would not apply)', () => {
  expectProblem(tree(({ edit }) => edit('app/App.tsx', (s) => s.replace("'./src/approver-key-lab'", "'./src/approver-key-lab/ApproverKeyTest'"))), /App\.tsx imports '\.\/src\/approver-key-lab\/ApproverKeyTest'/)
})

test('a caller that stops using the door fails', () => {
  expectProblem(tree(({ edit }) => edit('app/App.tsx', (s) => s.replace("import { ApproverKeyLabGate } from './src/approver-key-lab'\n", ''))), /no longer imports the lab through its door/)
})

test('metro that keeps the lab by default fails', () => {
  expectProblem(tree(({ edit }) => edit('app/metro.config.js', (s) => s.replace('const stripApproverKeyLab = !approverKeyLabEnabled(process.env)', 'const stripApproverKeyLab = false'))), /must be stripped unless the switch says otherwise/)
  expectProblem(tree(({ edit }) => edit('app/metro.config.js', (s) => s.replace('if (stripApproverKeyLab && isApproverKeyLabImport', 'if (isApproverKeyLabImport'))), /no longer swaps the lab door for the stub/)
})

test('a jest config that keeps the lab by default fails', () => {
  expectProblem(tree(({ edit }) => edit('app/jest.config.js', (s) => s.replace('const approverKeyLabDoor = approverKeyLabEnabled(process.env)', 'const approverKeyLabDoor = true'))), /no longer maps the approver key lab door to the stub/)
})

test('a looser switch fails', () => {
  expectProblem(tree(({ edit }) => edit('app/metro/isApproverKeyLabImport.js', (s) => s.replace("env.KEYRING_APPROVER_TEST === '1'", 'Boolean(env.KEYRING_APPROVER_TEST)'))), /nothing looser/)
})

test('the Gradle property outside its block fails, and inside it passes', () => {
  expectProblem(
    tree(({ edit }) => edit('app/android/app/build.gradle', (s) => s.replace('versionName System', 'applicationIdSuffix project.hasProperty("keyringApproverTest") ? ".x" : ""\n        versionName System'))),
    /keyringApproverTest outside its/,
  )
  expectProblem(tree(({ edit }) => edit('app/android/app/build.gradle', (s) => s.replace(/if \(project\.hasProperty\("keyringApproverTest"\)\)/, 'if (true)'))), /block is gone/)
})

test('a gradle.properties or .env that sets the switch fails', () => {
  expectProblem(tree(({ edit }) => edit('app/android/gradle.properties', (s) => s + '\nkeyringApproverTest=true\n')), /gradle\.properties names the approver key lab switch/)
  expectProblem(tree(({ add }) => add('app/.env.sample', 'KEYRING_APPROVER_TEST=1\n')), /\.env\.sample names KEYRING_APPROVER_TEST/)
})

test('another workflow building or setting the lab fails', () => {
  expectProblem(tree(({ edit }) => edit('.github/workflows/test-builds.yml', (s) => s + '\n      - run: echo "KEYRING_APPROVER_TEST=1" >> .env\n')), /test-builds\.yml sets KEYRING_APPROVER_TEST/)
  expectProblem(tree(({ edit }) => edit('.github/workflows/test-builds.yml', (s) => s + '\n      - run: ./gradlew assembleRelease -PkeyringApproverTest\n')), /test-builds\.yml builds or names the approver key lab/)
})

test('a comment that names the switch is not a setting of it', () => {
  assert.deepEqual(tree(({ edit }) => edit('.github/workflows/test-builds.yml', (s) => s + '\n      # KEYRING_APPROVER_TEST=1 builds the lab; -PkeyringApproverTest too\n')), [])
})

const LAB_OK = `name: Approver key lab build
on:
  workflow_dispatch:
permissions:
  contents: read
jobs:
  build:
    runs-on: ubuntu-22.04
    steps:
      - run: scripts/approver-key-test/build-android.sh
      - uses: actions/upload-artifact@v4
`
test('the lab workflow: manual only, no secrets, no publishing', () => {
  assert.deepEqual(tree(({ add }) => add(LAB_WORKFLOW, LAB_OK)), [])
  expectProblem(tree(({ add }) => add(LAB_WORKFLOW, LAB_OK.replace('  workflow_dispatch:\n', '  workflow_dispatch:\n  push:\n    branches: [main]\n'))), /only trigger is workflow_dispatch/)
  expectProblem(tree(({ add }) => add(LAB_WORKFLOW, LAB_OK + '      - run: echo ${{ secrets.MEDIATOR_URL }}\n')), /reads a secret/)
  expectProblem(tree(({ add }) => add(LAB_WORKFLOW, LAB_OK + '      - run: gh release create v1 app.apk\n')), /publish the APK/)
  expectProblem(tree(({ add }) => add(LAB_WORKFLOW, LAB_OK.replace('permissions:\n  contents: read\n', 'permissions:\n  contents: write\n'))), /permissions: contents: read/)
})

test('staging that stops refusing the switch fails', () => {
  expectProblem(tree(({ edit }) => edit('.github/workflows/staging.yaml', (s) => s.replaceAll('KEYRING_APPROVER_TEST would be baked into a store build', 'x'))), /must refuse KEYRING_APPROVER_TEST in both/)
  expectProblem(tree(({ edit }) => edit('.github/workflows/staging.yaml', (s) => s.replaceAll('check-no-approver-lab.sh', 'x.sh'))), /must run scripts\/ci\/check-no-approver-lab\.sh on both/)
})
