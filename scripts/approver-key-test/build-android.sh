#!/usr/bin/env bash
# Builds the approver key lab APK (docs/TESTING.md, "Approver key lab build"): a test build, never a store build.
#
# What makes it a test build, and the only way to get one:
#   KEYRING_APPROVER_TEST=1   the JavaScript bundle carries the lab screen, the launch chooser and the Developer row
#                             (app/metro.config.js swaps the lab's door for a stub otherwise)
#   -PkeyringApproverTest     the application ID network.tessero.openvti.keyring.approvertest, so it installs beside
#                             the real app and never touches its wallet (app/android/app/build.gradle)
# It is a release build (the JS is inside, no Metro needed on the phone) signed with the repository's debug keystore,
# with the env file app/.env.sample (no mediator, no push gateway, no E2E_CLOCKS).
#
#   scripts/approver-key-test/build-android.sh [abis]        # default abis: arm64-v8a,x86_64
#   APPROVER_TEST_OUT=/some/dir scripts/approver-key-test/build-android.sh   # also copy the APK there
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/../.." && pwd)
ABIS=${1:-arm64-v8a,x86_64}
APP_ID=network.tessero.openvti.keyring
SRC=$ROOT/app/android/app/google-services.json
DEST=$ROOT/app/android/app/src/release/google-services.json
BUNDLE_CACHE=$ROOT/app/android/app/build/generated/assets/createBundleReleaseJsAndAssets

die() { echo "build-android: $*" >&2; exit 1; }
[ ! -e "$DEST" ] || die "$DEST already exists; remove it if it is left from an interrupted build"
[ -z "${PLAY_STORE_JKS_PASSWD:-}" ] || die "PLAY_STORE_JKS_PASSWD is set: this build must be signed with the debug keystore"
[ -z "${E2E_CLOCKS:-}" ] || die "E2E_CLOCKS is set: this build does not carry the test clocks"

# The Firebase config has no client for the .approvertest ID; give this build a copy with one (the release app's
# client under the new name), removed on exit. Nothing registers with Firebase unless notifications are turned on.
mkdir -p "$(dirname "$DEST")"
trap 'rm -f "$DEST"; rmdir "$(dirname "$DEST")" 2>/dev/null || true' EXIT
node -e '
const fs = require("fs")
const [src, dest, appId] = process.argv.slice(1)
const config = JSON.parse(fs.readFileSync(src, "utf8"))
const base = config.client.find((c) => c.client_info.android_client_info.package_name === appId)
if (!base) throw new Error("no client for " + appId + " in " + src)
const copy = JSON.parse(JSON.stringify(base))
copy.client_info.android_client_info.package_name = appId + ".approvertest"
config.client.push(copy)
fs.writeFileSync(dest, JSON.stringify(config, null, 2))
' "$SRC" "$DEST" "$APP_ID"

export KEYRING_APPROVER_TEST=1
# Gradle does not track the JS sources (or this variable) as inputs of the bundle task, so an earlier bundle, made with the
# lab in or out, would be reused as it is: drop it so this build's JS is this build's.
rm -rf "$BUNDLE_CACHE"

cd "$ROOT/app/android"
# On a clean tree the app's CMake configure can run before the libraries' codegen exists ("add_subdirectory given
# source .../build/generated/source/codegen/jni/ which is not an existing directory"): generate it first.
ENVFILE=.env.sample ./gradlew generateCodegenArtifactsFromSchema -PkeyringApproverTest -PreactNativeArchitectures="$ABIS" \
  --console=plain -Dorg.gradle.logging.level=lifecycle
ENVFILE=.env.sample ./gradlew assembleRelease -PkeyringApproverTest -PreactNativeArchitectures="$ABIS" \
  --console=plain -Dorg.gradle.logging.level=lifecycle

APK=$ROOT/app/android/app/build/outputs/apk/release/app-release.apk
[ -s "$APK" ] || die "no APK at $APK"
# The test build must carry the lab, or it is a default build under another name. The bundle goes to a file first:
# `unzip -p | grep -q` under pipefail fails on grep's early exit (unzip gets SIGPIPE), which refused a good APK.
CHECK_DIR=$(mktemp -d)
trap 'rm -f "$DEST"; rmdir "$(dirname "$DEST")" 2>/dev/null || true; rm -rf "$CHECK_DIR"' EXIT
unzip -p "$APK" assets/index.android.bundle > "$CHECK_DIR/index.android.bundle"
"$ROOT/scripts/ci/check-no-approver-lab.sh" --expect "$CHECK_DIR/index.android.bundle" "the APK's bundle" \
  || die "the APK's bundle does not carry the whole approver key lab: it was not built as a test build"
if [ -n "${APPROVER_TEST_OUT:-}" ]; then
  mkdir -p "$APPROVER_TEST_OUT"
  cp "$APK" "$APPROVER_TEST_OUT/tessero-keyring-approver-test.apk"
  APK=$APPROVER_TEST_OUT/tessero-keyring-approver-test.apk
fi
echo "approver key test APK: $APK"
echo "install beside the real app (a physical phone): adb -s <serial> install -r \"$APK\""
