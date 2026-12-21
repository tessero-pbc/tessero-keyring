#!/usr/bin/env bash
# Fails if a JS bundle carries the approver key lab. The lab (app/src/approver-key-lab: a lab screen, a launch chooser
# and a Developer row) is bundled only in a test build made with KEYRING_APPROVER_TEST=1; every other build resolves
# its one door to app/metro/approverKeyLabStub.tsx (app/metro.config.js), so the lab's strings must be absent from every
# bundle this script is given. It inspects the build's output, independent of the sources' own checks
# (scripts/ci/check-approver-lab-gating.mjs).
#
#   scripts/ci/check-no-approver-lab.sh <bundle-file> [<label>]
#   scripts/ci/check-no-approver-lab.sh --expect <bundle-file> [<label>]   # the opposite: fails when the lab is NOT in it
set -euo pipefail
expect=0
if [[ "${1:-}" == "--expect" ]]; then expect=1; shift; fi
bundle="${1:?usage: check-no-approver-lab.sh [--expect] <bundle-file> [label]}"
label="${2:-$bundle}"
if [[ ! -s "$bundle" ]]; then
  echo "::error::no bundle to check at ${bundle}" >&2
  exit 2
fi
# The marker the real door exports, the screen's own title, and a test ID of the chooser: any one means the lab is in.
markers=(APPROVER_KEY_LAB_BUILD 'Approver key lab screen' ApproverKeyTestGateOpen)
found=()
for m in "${markers[@]}"; do
  if grep -qF -- "$m" "$bundle"; then found+=("$m"); fi
done
if [[ "$expect" == 1 ]]; then
  if [[ ${#found[@]} -ne ${#markers[@]} ]]; then
    echo "::error::${label}: this should be an approver key lab test build, but only ${#found[@]} of ${#markers[@]} lab markers are in the bundle (${found[*]:-none})." >&2
    exit 1
  fi
  echo "${label}: the approver key lab is in this bundle (test build)"
  exit 0
fi
if [[ ${#found[@]} -gt 0 ]]; then
  echo "::error::${label}: the approver key lab is in this bundle (found: ${found[*]}). Only a test build made with KEYRING_APPROVER_TEST=1 may carry it." >&2
  exit 1
fi
echo "${label}: no approver key lab"
