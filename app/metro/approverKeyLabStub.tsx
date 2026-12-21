/**
 * Build-time stand-in for `src/approver-key-lab/index.tsx`, substituted by `metro.config.js`'s `resolveRequest` unless
 * the build is made with `KEYRING_APPROVER_TEST=1`. Every default build (debug and release, store and CI) therefore
 * has no lab screen, no launch chooser and no Developer row: this module is all App.tsx and the Developer screen get.
 * The lab's strings are absent from the bundle, which `scripts/ci/check-no-approver-lab.sh` checks on every bundle CI
 * builds.
 *
 * Same public shape as the real module, so the two callers need no change either way.
 */
import React from 'react'

export const approverKeyLabBuild = false

/** Passes the app straight through: no chooser. */
export const ApproverKeyLabGate: React.FC<{ children: React.ReactNode }> = ({ children }) => <>{children}</>

/** Renders nothing: no Developer row. */
export const ApproverKeyLabDeveloperSection: React.FC = () => null
