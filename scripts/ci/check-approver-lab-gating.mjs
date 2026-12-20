#!/usr/bin/env node
// check-approver-lab-gating.mjs: the approver key lab stays in the test build, in the sources.
//
// The lab (app/src/approver-key-lab: a lab screen, a launch chooser, a Developer row) and its Gradle block exist so a
// person can try the approver key on a real phone. They are reachable only in a test build:
//   JS      app/metro.config.js swaps the lab's one door for app/metro/approverKeyLabStub.tsx unless the build is made
//           with KEYRING_APPROVER_TEST=1, so a default build never reaches the screen.
//   native  app/android/app/build.gradle reads -PkeyringApproverTest only inside `if (project.hasProperty(...))`.
// This check fails when something could let the lab into a default build:
//   1. a file other than the door's two callers (app/App.tsx, app/src/screens/Developer.tsx) reaches into
//      app/src/approver-key-lab, or the barrel of a package names the screen;
//   2. a caller imports anything but the door (the metro rule swaps only the door);
//   3. metro.config.js (and jest.config.js, for the tests) does not strip the lab by default (the switch must be `=== '1'`, the rule must be applied);
//   4. build.gradle names the property outside its `hasProperty` block, or a gradle.properties / .env file sets it;
//   5. a workflow sets the switch or the property, other than the manual lab workflow (the way "only test builds set
//      E2E_CLOCKS" is held), or the manual lab workflow gains another trigger, a secret, or a way to publish;
//   6. staging.yaml no longer refuses the switch in both store builds.
// The bundle itself is checked by scripts/ci/check-no-approver-lab.sh.
//
//   node scripts/ci/check-approver-lab-gating.mjs [<repo root>]   → problems on stderr, exit 1; "ok" otherwise

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const LAB_WORKFLOW = '.github/workflows/approver-key-lab-build.yml'
const DOOR_CALLERS = ['app/App.tsx', 'app/src/screens/Developer.tsx']
const DOOR = /^(\.\/src\/|@\/)approver-key-lab$/
const SKIP_DIRS = new Set(['node_modules', 'build', 'dist', '.git', 'Pods', 'xbuild', 'artifacts', '__tests__'])

const read = (root, rel) => (fs.existsSync(path.join(root, rel)) ? fs.readFileSync(path.join(root, rel), 'utf8') : null)

const walk = (root, dir, accept, out = []) => {
  const full = path.join(root, dir)
  if (!fs.existsSync(full)) return out
  for (const e of fs.readdirSync(full, { withFileTypes: true })) {
    const rel = `${dir}/${e.name}`
    if (e.isDirectory()) {
      if (!SKIP_DIRS.has(e.name)) walk(root, rel, accept, out)
    } else if (accept(rel)) out.push(rel)
  }
  return out
}

const importSpecifiers = (src) => [...src.matchAll(/(?:from|import|require\()\s*['"]([^'"]+)['"]/g)].map((m) => m[1])

/** Every problem found under `root`, as strings. Empty when the lab is gated as described above. */
export function checkGating(root) {
  const problems = []
  const need = (rel) => {
    const s = read(root, rel)
    if (s === null) problems.push(`${rel} is missing`)
    return s ?? ''
  }

  // 1 + 2. Who reaches the lab.
  const sources = [
    ...walk(root, 'app', (f) => /\.(tsx?|jsx?|mjs)$/.test(f) && !/\.test\.[tj]sx?$/.test(f)),
    ...walk(root, 'packages', (f) => /\/src\/.*\.(tsx?|jsx?)$/.test(f) && !/\.test\.[tj]sx?$/.test(f)),
  ].filter((f) => !f.startsWith('app/src/approver-key-lab/') && !f.startsWith('app/metro/') && f !== 'app/metro.config.js' && f !== 'app/jest.config.js')
  for (const f of sources) {
    const src = read(root, f)
    for (const spec of importSpecifiers(src)) {
      if (/approver-key-lab|ApproverKeyTest/.test(spec) && !(DOOR_CALLERS.includes(f) && DOOR.test(spec))) {
        problems.push(`${f} imports '${spec}': only ${DOOR_CALLERS.join(' and ')} may import the lab, and only through its door (./src/approver-key-lab or @/approver-key-lab)`)
      }
    }
    if (!DOOR_CALLERS.includes(f) && /ApproverKeyTest\b|approver-key-lab/.test(src)) {
      problems.push(`${f} names the approver key lab: only its door's two callers and metro may`)
    }
  }
  for (const f of DOOR_CALLERS) {
    const src = need(f)
    if (!importSpecifiers(src).some((s) => DOOR.test(s))) problems.push(`${f} no longer imports the lab through its door (./src/approver-key-lab or @/approver-key-lab)`)
  }
  need('app/src/approver-key-lab/index.tsx')
  need('app/metro/approverKeyLabStub.tsx')

  // 3. Metro strips the lab unless the switch is exactly 1.
  const metro = need('app/metro.config.js')
  if (!/const stripApproverKeyLab = !approverKeyLabEnabled\(process\.env\)/.test(metro)) {
    problems.push('app/metro.config.js: `const stripApproverKeyLab = !approverKeyLabEnabled(process.env)` is not there: the lab must be stripped unless the switch says otherwise')
  }
  if (!/if \(stripApproverKeyLab && isApproverKeyLabImport\(moduleName, context\.originModulePath\)\) \{\s*return \{ filePath: approverKeyLabStubPath/.test(metro)) {
    problems.push('app/metro.config.js: resolveRequest no longer swaps the lab door for the stub when stripApproverKeyLab')
  }
  const matcher = need('app/metro/isApproverKeyLabImport.js')
  if (!/return env\.KEYRING_APPROVER_TEST === '1'/.test(matcher)) {
    problems.push("app/metro/isApproverKeyLabImport.js: the switch must be `env.KEYRING_APPROVER_TEST === '1'` and nothing looser")
  }

  // The test runner sees a default build too: its door is the stub unless the same switch says otherwise.
  const jest = need('app/jest.config.js')
  if (!/approverKeyLabEnabled\(process\.env\)\s*\?\s*\{\}\s*:\s*\{ '\(\^\|\/\)approver-key-lab\$': '<rootDir>\/metro\/approverKeyLabStub\.tsx' \}/.test(jest)) {
    problems.push('app/jest.config.js no longer maps the approver key lab door to the stub unless the switch is on')
  }

  // 4. Gradle: the property only inside its own block; nothing sets it by default.
  const gradle = need('app/android/app/build.gradle')
  const lines = gradle.split('\n')
  let depth = 0
  let blockDepth = null
  lines.forEach((line, i) => {
    const opens = (line.match(/\{/g) || []).length
    const closes = (line.match(/\}/g) || []).length
    if (/keyringApproverTest/.test(line)) {
      const isGuard = /^\s*if \(project\.hasProperty\("keyringApproverTest"\)\) \{\s*$/.test(line)
      if (isGuard) blockDepth = depth
      else if (blockDepth === null && !/^\s*(\/\/|\*)/.test(line)) problems.push(`app/android/app/build.gradle:${i + 1}: keyringApproverTest outside its \`if (project.hasProperty("keyringApproverTest"))\` block`)
    }
    depth += opens - closes
    if (blockDepth !== null && depth <= blockDepth) blockDepth = null
  })
  if (!/hasProperty\("keyringApproverTest"\)/.test(gradle)) problems.push('app/android/app/build.gradle: the keyringApproverTest block is gone (the test build would have no application ID of its own and would replace the real app)')
  for (const f of [...walk(root, 'app/android', (n) => /(\.gradle|\.properties|\.kts)$/.test(n)), 'gradle.properties']) {
    const src = read(root, f)
    if (src === null || f === 'app/android/app/build.gradle') continue
    if (/keyringApproverTest|KEYRING_APPROVER_TEST/.test(src)) problems.push(`${f} names the approver key lab switch: it is set on the command line of a test build only`)
  }
  for (const f of walk(root, 'app', (n) => /\/\.env[^/]*$/.test(n) && !n.includes('node_modules'))) {
    if (/KEYRING_APPROVER_TEST/.test(read(root, f))) problems.push(`${f} names KEYRING_APPROVER_TEST: it is a build environment variable, never an .env value`)
  }

  // 5. Workflows.
  const wfDir = '.github/workflows'
  const workflows = fs.existsSync(path.join(root, wfDir))
    ? fs.readdirSync(path.join(root, wfDir)).filter((n) => /\.ya?ml$/.test(n)).map((n) => `${wfDir}/${n}`)
    : []
  for (const f of workflows) {
    if (f === LAB_WORKFLOW) continue
    // Comment lines only talk about the switch; a line that sets it is code.
    const src = read(root, f)
      .split('\n')
      .filter((l) => !/^\s*#/.test(l))
      .join('\n')
    if (/-PkeyringApproverTest|keyringApproverTest|approver-key-test\/build-android/.test(src)) problems.push(`${f} builds or names the approver key lab: only ${LAB_WORKFLOW} may`)
    if (/KEYRING_APPROVER_TEST(=|:\s)/.test(src)) problems.push(`${f} sets KEYRING_APPROVER_TEST: only ${LAB_WORKFLOW} may`)
  }
  const lab = read(root, LAB_WORKFLOW)
  if (lab !== null) {
    const on = lab.match(/^on:\s*\n((?:[ \t]+.*\n|\s*\n)*)/m)?.[1] ?? ''
    const triggers = [...on.matchAll(/^ {2}([a-z_]+):/gm)].map((m) => m[1])
    if (triggers.join() !== 'workflow_dispatch') problems.push(`${LAB_WORKFLOW}: its only trigger is workflow_dispatch (found: ${triggers.join(', ') || 'none'})`)
    if (/\$\{\{\s*secrets\./.test(lab)) problems.push(`${LAB_WORKFLOW} reads a secret: the lab build is debug-signed and needs none`)
    if (/gh (release|api)|softprops|action-gh-release|gh-pages|actions\/deploy|firebase|fastlane|play-publish|upload-google-play|testflight|appcenter/i.test(lab)) {
      problems.push(`${LAB_WORKFLOW} appears to publish the APK somewhere: it uploads a workflow artifact only`)
    }
    if (/^\s*(release|push|pull_request|schedule|workflow_run):/m.test(on)) problems.push(`${LAB_WORKFLOW} has a trigger besides workflow_dispatch`)
    if (!/permissions:\s*\n\s+contents: read/.test(lab)) problems.push(`${LAB_WORKFLOW} must declare \`permissions: contents: read\``)
  }

  // 6. Staging refuses the switch in both store builds.
  const staging = read(root, '.github/workflows/staging.yaml')
  if (staging !== null) {
    const guards = (staging.match(/KEYRING_APPROVER_TEST would be baked into a store build/g) || []).length
    if (guards < 2) problems.push(`.github/workflows/staging.yaml must refuse KEYRING_APPROVER_TEST in both the Android and the iOS build (found ${guards} guards)`)
    const bundleChecks = (staging.match(/check-no-approver-lab\.sh/g) || []).length
    if (bundleChecks < 2) problems.push(`.github/workflows/staging.yaml must run scripts/ci/check-no-approver-lab.sh on both store bundles (found ${bundleChecks})`)
  }
  return problems
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const root = path.resolve(process.argv[2] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'))
  const problems = checkGating(root)
  for (const p of problems) console.error(`::error::${p}`)
  if (problems.length) process.exit(1)
  console.log('ok: the approver key lab is gated behind the test build switch')
}
