#!/usr/bin/env bash
# The store build's switch for relay-native push (.github/workflows/staging.yaml; app/src/push/pushMode.ts), a
# temporary mode for tester builds: the message relay is given the phone's Firebase token and sends the notification.
#
#   scripts/ci/relay-push-env.sh android|ios     (from any directory: the workflow runs it from app/, as
#                                                 `bash ../scripts/ci/relay-push-env.sh`)
#
# PUSH_RELAY_NATIVE=true appends PUSH_RELAY_NATIVE=true to app/.env. Unset, empty or false: writes nothing. With
# PUSH_GATEWAY_URL set the gateway path wins, and this writes nothing. The build's Firebase file must be from the
# project whose key the relay sends with (PUSH_FCM_PROJECT_ID): a token from another project cannot be sent to.
set -euo pipefail

platform=${1:?android or ios}
# The repository root, from this file's own location, so the caller's directory does not matter.
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
say() {
  echo "Relay-native push (${platform}): $1"
  if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
    echo "- Relay-native push (${platform}): $1" >>"${GITHUB_STEP_SUMMARY}"
  fi
}

case "${PUSH_RELAY_NATIVE:-}" in
  '' | false) say "off"; exit 0 ;;
  true) ;;
  *) echo "::error::PUSH_RELAY_NATIVE must be 'true', 'false' or unset"; exit 1 ;;
esac

if [ -n "${PUSH_GATEWAY_URL:-}" ]; then
  say "off, because PUSH_GATEWAY_URL is set and the gateway path is used"
  exit 0
fi

case "${platform}" in
  android) project=$(jq -r '.project_info.project_id // empty' "${root}/app/android/app/google-services.json") ;;
  ios) project=$(/usr/libexec/PlistBuddy -c 'Print :PROJECT_ID' "${root}/app/ios/GoogleService-Info.plist") ;;
  *) echo "::error::platform must be android or ios"; exit 1 ;;
esac

if [ -z "${PUSH_FCM_PROJECT_ID:-}" ] || [ "${project}" != "${PUSH_FCM_PROJECT_ID}" ]; then
  echo "::error::PUSH_RELAY_NATIVE is on, but the build's Firebase project is '${project}' and PUSH_FCM_PROJECT_ID is '${PUSH_FCM_PROJECT_ID:-unset}'. Set PUSH_FCM_PROJECT_ID to the relay's Firebase project and supply that project's config file."
  exit 1
fi

echo "PUSH_RELAY_NATIVE=true" >>"${root}/app/.env"
say "**on** (tester builds only), Firebase project ${project}"
