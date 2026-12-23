#!/bin/bash
# Run the agent-pay Appium cases on the Mac mini's "iPhone 17 AgentPay" simulator. Holds ~/.keyring-gate/MINI-BUSY
# (no-clobber, own owner line), refuses the nightly window (04:45-07:00Z), and leaves no simulator booted.
#   AP_CASES=setup,enrol,approve bash run-on-mini.sh [app-dir]
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"; AP=$HOME/agent-pay
F=$HOME/.keyring-gate/MINI-BUSY
hm=$(date -u +%H%M); if [ "$hm" -ge 0445 ] && [ "$hm" -lt 0700 ]; then echo "inside the nightly window, not running"; exit 4; fi
freek=$(df -k / | tail -1 | awk '{print $4}'); [ "$freek" -ge 12792627 ] || { echo "only $((freek / 1048576)) GB free (a run starts at 12.2 GB; the floor is 12)"; exit 5; }
curl -s -m 5 -o /dev/null http://127.0.0.1:3010/ || { echo "the app's mediator (127.0.0.1:3010, ssh -R from the MacBook) does not answer"; exit 6; }
LINE="Pay-Tester agent-pay Appium run (${AP_CASES:-all}) on iPhone 17 AgentPay $(date -u +%FT%TZ) pid $$"
( set -C; echo "$LINE" > "$F" ) 2>/dev/null || { echo "MINI-BUSY held: $(cat "$F")"; exit 3; }
UDID=$(xcrun simctl list devices | grep "iPhone 17 AgentPay (" | grep -oE '[0-9A-F-]{36}' | head -1)
trap 'for p in $(pgrep -f "simctl io $UDID recordVideo"); do kill -INT $p; done; sleep 2; left=$(pgrep -f "simctl io $UDID recordVideo" | wc -l | tr -d " "); echo "[mini] recorders left: $left"; xcrun simctl shutdown "$UDID" >/dev/null 2>&1; [ "$(cat "$F" 2>/dev/null)" = "$LINE" ] && rm -f "$F"; echo "[mini] flag released, sim shut down"' EXIT
export NVM_DIR=$HOME/.nvm; . $NVM_DIR/nvm.sh >/dev/null; nvm use 20.19.2 >/dev/null
APP=${1:-$(ls -dt $AP/app/*/TesseroKeyring.app | head -1)}
set -a; [ -f $AP/stack/stack.env ] && . $AP/stack/stack.env; set +a
export PLATFORM=ios IOS_DEVICE_NAME="iPhone 17 AgentPay" IOS_PLATFORM_VERSION=26.3 IOS_APP="$APP" E2E_IOS_HEADLESS=1
export APPIUM_PORT=4752 WDA_LOCAL_PORT=8131 WDA_DERIVED_DATA=$HOME/Library/Developer/Xcode/DerivedData/keyring-wda
export STACK=$AP/stack STACK_DIR=$AP/stack LAB=$AP PNM_BIN=$AP/bin/pnm PNM_HOME=$AP/stack/pnm-member VTI_SECURE_STORE=file RUNNER_VTA=member
export ENROL_MANAGER=$AP/repo/scripts/openvtc/local-vti-stack/enrol-manager.sh
export E2E_RUN_DIR=$AP/runs/${AP_SHA:+$AP_SHA-}$(date -u +%Y%m%dT%H%M%SZ)-$(echo "${AP_CASES:-all}" | tr , +)
echo "[mini] app $APP · sim $UDID · run $E2E_RUN_DIR"
# A disk guard beside the run: under 11.5 GB free the run is stopped (its recorder and the sim with it, by the trap).
( while sleep 15; do k=$(df -k / | tail -1 | awk '{print $4}'); [ "$k" -lt 12058624 ] && { echo "[mini] DISK GUARD: $((k / 1048576)) GB free, stopping the run"; pkill -TERM -f "node agent-pay/run-agent-pay.mjs"; break; }; pgrep -f "node agent-pay/run-agent-pay.mjs" >/dev/null || break; done ) &
cd "$HERE/.." && node agent-pay/run-agent-pay.mjs
