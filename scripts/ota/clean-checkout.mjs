#!/usr/bin/env node
/**
 * What may differ in a checkout an over-the-air bundle is published from: nothing, except files a step of the publish
 * job is known to write. Anything else stops the publish.
 *
 *   node scripts/ota/clean-checkout.mjs --platform <ios|android|both>
 *
 * ota-publish.yml runs it before the native settings are written, and app/scripts/ota-deploy.mjs applies the same lists.
 *
 * On iOS the job runs `pod install` first, as the store build does, and it rewrites three tracked files. None of them is
 * in the bundle, which is JavaScript. Podfile.lock is also part of the native fingerprint, and it must be the rewritten
 * one that is hashed: the store build recorded its fingerprint after its own `pod install`. So the files are allowed, not
 * put back, and ota-deploy takes them only together with the fingerprint check.
 */
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const NATIVE_CONFIG_PATHS = [
  'app/ios/AriesBifold/Info.plist',
  'app/ios/AriesBifoldTests/Info.plist',
  'app/android/app/src/main/AndroidManifest.xml',
  'app/fingerprint.json',
]
export const POD_INSTALL_PATHS = [
  'app/ios/AriesBifold.xcodeproj/project.pbxproj',
  'app/ios/Podfile.lock',
  'app/ios/PrivacyInfo.xcprivacy',
]

/**
 * The `git status --porcelain --untracked-files=all` lines that nothing explains. `edited` paths may only be edited in
 * place (" M"): deleted, staged, renamed or new, they are unexpected too.
 */
export const unexpectedChanges = (porcelain, { any = [], edited = [] } = {}) =>
  porcelain
    .split('\n')
    .filter(Boolean)
    .filter((line) => !any.includes(line.slice(3)) && !(line.startsWith(' M ') && edited.includes(line.slice(3))))

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [flag, platform] = process.argv.slice(2)
  // both: a promote, which builds nothing and runs no pod install, so nothing may differ.
  if (flag !== '--platform' || !['ios', 'android', 'both'].includes(platform)) {
    console.error('usage: clean-checkout.mjs --platform <ios|android|both>')
    process.exit(2)
  }
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
  const status = execFileSync('git', ['status', '--porcelain', '--untracked-files=all'], { cwd: root, encoding: 'utf8' })
  const found = unexpectedChanges(status, { edited: platform === 'ios' ? POD_INSTALL_PATHS : [] })
  if (found.length) {
    console.error(found.join('\n'))
    console.error('::error::the checkout is not clean before the native OTA settings')
    process.exit(1)
  }
  console.log(status ? `only what pod install writes differs:\n${status.trimEnd()}` : 'the checkout is clean')
}
