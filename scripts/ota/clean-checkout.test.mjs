// node --test scripts/ota/
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { NATIVE_CONFIG_PATHS, POD_INSTALL_PATHS, unexpectedChanges } from './clean-checkout.mjs'

const [pbxproj, lock, privacy] = POD_INSTALL_PATHS

test('the three files are the whole allowance: a fourth needs its own review', () => {
  assert.deepEqual(POD_INSTALL_PATHS, [
    'app/ios/AriesBifold.xcodeproj/project.pbxproj',
    'app/ios/Podfile.lock',
    'app/ios/PrivacyInfo.xcprivacy',
  ])
})

test('an allowed file may be edited in place, and nothing else', () => {
  const allow = { edited: POD_INSTALL_PATHS }
  assert.deepEqual(unexpectedChanges(` M ${pbxproj}\n M ${lock}\n M ${privacy}\n`, allow), [])
  for (const line of [` D ${lock}`, `M  ${lock}`, `MM ${lock}`, `?? ${lock}`, ' M app/ios/Podfile', ` M x/${lock}`, '?? app/src/x.ts'])
    assert.deepEqual(unexpectedChanges(` M ${pbxproj}\n${line}\n`, allow), [line])
})

test('with no allowance every line is unexpected; the native settings files are allowed in any state', () => {
  assert.deepEqual(unexpectedChanges(` M ${lock}\n`), [` M ${lock}`])
  assert.deepEqual(unexpectedChanges(NATIVE_CONFIG_PATHS.map((f) => `?? ${f}`).join('\n'), { any: NATIVE_CONFIG_PATHS }), [])
})
