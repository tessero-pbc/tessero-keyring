/**
 * The approver key lab switch, in two pure functions so they are unit-testable without booting Metro's config.
 *
 * `metro.config.js` swaps `src/approver-key-lab` (the lab's one door) for `metro/approverKeyLabStub.tsx` unless the
 * build is made with `KEYRING_APPROVER_TEST=1`: a default build then never reaches the lab screen, so none of it is
 * bundled. `scripts/approver-key-test/build-android.sh` sets the variable and Gradle's `-PkeyringApproverTest`
 * together; nothing else does (scripts/ci/check-approver-lab-gating.mjs).
 */

/** True when this build bundles the lab: the variable is exactly `1`. Anything else, or unset, is a default build. */
function approverKeyLabEnabled(env) {
  return env.KEYRING_APPROVER_TEST === '1'
}

/**
 * Whether `moduleName`, requested from `originModulePath`, is the lab's door: `./src/approver-key-lab` (App.tsx), or
 * the `@/approver-key-lab` alias (the Developer screen), which babel's module-resolver has already turned into a
 * relative path (`../approver-key-lab`) when Metro sees it, so any specifier ending in `/approver-key-lab` counts.
 * Requests from inside the lab's own folder are not (they name sibling files, never the door).
 */
function isApproverKeyLabImport(moduleName, originModulePath) {
  if (!/(^|\/)approver-key-lab(\/index)?$/.test(moduleName)) return false
  return !/[\\/]src[\\/]approver-key-lab[\\/]/.test(originModulePath ?? '')
}

module.exports = { approverKeyLabEnabled, isApproverKeyLabImport }
