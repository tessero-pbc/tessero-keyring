#!/bin/bash
# The Android fallback (A0n): this lab's own AVD (AgentPay_API_33) on emulator port 5560, headless, on the machine the
# lab runs on; then the cases; then the emulator stopped by its own console (`adb emu kill`), never by signal.
#   AP_CASES=switch,setup,a0n bash run-android.sh <apk>
# Holds MACBOOK-BUSY (no-clobber, own owner line) and refuses 04:45-07:00Z (the nightly).
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
F=$HOME/.keyring-gate/MACBOOK-BUSY
APK=${1:?the lab APK}
AVD=${ANDROID_AVD:-AgentPay_API_33}; PORT=${EMU_PORT:-5560}; SERIAL=emulator-$PORT
hm=$(date -u +%H%M); if [ "$hm" -ge 0445 ] && [ "$hm" -lt 0700 ]; then echo "inside the nightly window, not running"; exit 4; fi
LINE="Pay-Tester agent-pay Android A0n run ($AVD on $SERIAL) $(date -u +%FT%TZ) pid $$"
( set -C; echo "$LINE" > "$F" ) 2>/dev/null || { echo "MACBOOK-BUSY held: $(cat "$F")"; exit 3; }
export ANDROID_HOME=$HOME/Library/Android/sdk JAVA_HOME=/Library/Java/JavaVirtualMachines/zulu-17.jdk/Contents/Home
export PATH=$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH
stop_emu() { adb -s $SERIAL emu kill >/dev/null 2>&1; for _ in $(seq 1 30); do adb devices | grep -q "^$SERIAL" || break; sleep 1; done; }
trap 'stop_emu; [ "$(cat "$F" 2>/dev/null)" = "$LINE" ] && rm -f "$F"; echo "[android] emulator stopped, flag released"' EXIT
nohup emulator -avd "$AVD" -port $PORT -no-window -no-audio -no-snapshot-save -no-boot-anim > /tmp/agentpay-emu.log 2>&1 &
adb -s $SERIAL wait-for-device
for _ in $(seq 1 120); do [ "$(adb -s $SERIAL shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break; sleep 2; done
echo "[android] $SERIAL booted"
export NVM_DIR=$HOME/.nvm; . $NVM_DIR/nvm.sh >/dev/null; nvm use 20.19.2 >/dev/null
LAB=${LAB:-$HOME/agent-pay-lab}
set -a; . $LAB/stack/stack.env; set +a
export PLATFORM=android ANDROID_AVD=$AVD ANDROID_SERIAL=$SERIAL ANDROID_APK="$APK" APPIUM_PORT=${APPIUM_PORT:-4753}
# UiAutomator2's system port: 8200 is often a lab VTC's on this Mac.
export ANDROID_SYSTEM_PORT=${ANDROID_SYSTEM_PORT:-8291}
export STACK=$LAB/stack STACK_DIR=$LAB/stack PNM_BIN=$LAB/bin/pnm PNM_HOME=$LAB/stack/pnm-member VTI_SECURE_STORE=file RUNNER_VTA=member
export ENROL_MANAGER="$HERE/../../scripts/openvtc/local-vti-stack/enrol-manager.sh"
export E2E_RUN_DIR=${E2E_RUN_DIR:-$HOME/Documents/agent-pay-results/${AP_SHA:+$AP_SHA-}android-$(date -u +%Y%m%dT%H%M%SZ)}
echo "[android] apk $APK · run $E2E_RUN_DIR"
cd "$HERE/.." && node agent-pay/run-agent-pay.mjs
