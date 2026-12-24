#!/usr/bin/env bash
# Agent payments on ONE throwaway Linux runner: builds the lab (VTI payments, mediator, DID host, redis) and the
# Android lab APK, brings the lab up behind Cloudflare quick tunnels (no account, no secret), then runs the recorded
# Android cases on a local emulator. Everything dies with the machine. From a clean checkout:
#   CI_TIER=dev bash e2e/agent-pay/cloud/run-cloud.sh      (results in .ci-logs/)
# AP_CASES picks the cases (default switch,setup,a0n). Linux runner only: it edits build.gradle and app/.env in place.
set -euo pipefail
[ "$(uname -s)" = Linux ] && [ -n "${CI_TIER:-}" ] || { echo "throwaway Linux machine only (it edits the checkout): set CI_TIER on one"; exit 2; }
ROOT=$PWD; HERE=$ROOT/e2e/agent-pay; LOGS=$ROOT/.ci-logs; export LAB=$HOME/agent-pay-lab
SRC=$LAB/src; mkdir -p "$LOGS" "$LAB/bin" "$SRC"; export PATH=$LAB/bin:$PATH
VTI_SHA=9ad891f89efbe835ac0c3e38937bf578977eda9a
MED_SHA=a82aff621a1ebbfc8ddabbddab8c79aecbbf6d82
WEBVH_SHA=2ca98210a45bb97a4f6ca4a6618f9786309a9c78
CFD_VERSION=2026.2.0; CFD_SHA256=176746db3be7dc7bd48f3dd287c8930a4645ebb6e6700f883fddda5a4c307c16
REDIS_SHA=ba181057223b04aba580a01b1b36662430aea4a0   # 7.2.7

step() { local n=$1 s=$SECONDS rc=0; shift; echo "=== $n"; "$@" > "$LOGS/$n.log" 2>&1 || rc=$?
  echo "[time] $n: $((SECONDS - s)) s (exit $rc)"; [ $rc = 0 ] || { echo "--- tail of $n"; tail -40 "$LOGS/$n.log"; }; return $rc; }
at() { git init -q "$SRC/$1"; git -C "$SRC/$1" fetch -q --depth 1 "https://github.com/$2.git" "$3"; git -C "$SRC/$1" checkout -q FETCH_HEAD; [ "$(git -C "$SRC/$1" rev-parse HEAD)" = "$3" ]; }

tools() {
  curl -fsSL --retry 3 -o "$LAB/bin/cloudflared" "https://github.com/cloudflare/cloudflared/releases/download/$CFD_VERSION/cloudflared-linux-amd64"
  echo "$CFD_SHA256  $LAB/bin/cloudflared" | sha256sum -c -; chmod +x "$LAB/bin/cloudflared"
  at redis redis/redis "$REDIS_SHA"; make -C "$SRC/redis" -j4 MALLOC=libc redis-server; cp "$SRC/redis/src/redis-server" "$LAB/bin/"
  # pay-lab.sh asks lsof only "which pid listens on this port". The VTA and VTC harden themselves on Linux
  # (not dumpable), so neither lsof nor ss may name their pid: then it is read from the lab's own pid file.
  cat > "$LAB/bin/lsof" <<'SH'
#!/usr/bin/env bash
for a in "$@"; do case "$a" in -iTCP:*) p=${a#-iTCP:} ;; esac; done
line=$(ss -Hltnp "sport = :$p"); [ -n "$line" ] || exit 1
pid=$(printf '%s\n' "$line" | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u | head -1)
if [ -z "$pid" ]; then
  case $p in 6391) n=redis ;; 7337) n=mediator ;; 8334) n=dids ;; 8310) n=member ;; 8311) n=community ;; 8320) n=vtc ;; *) exit 1 ;; esac
  pid=$(cat "$HOME/agent-pay-lab/stack/pids/$n.pid"); kill -0 "$pid" || exit 1
fi
echo "$pid"
SH
  chmod +x "$LAB/bin/lsof"
}
vti() {
  at vti OpenVTC/verifiable-trust-infrastructure "$VTI_SHA"; cd "$SRC/vti"
  git apply "$HERE/cloud/vta-lab-prices.patch"
  # One package per call: together, the payments features are silently left out.
  cargo build --locked -p vta-service --features payments,webvh
  cargo build --locked -p vtc-service --features payments
  cargo build --locked -p pnm-cli
  cp target/debug/{vta,vtc,pnm} "$LAB/bin/"
}
messaging() {
  at mediator affinidi/affinidi-messaging-mediator "$MED_SHA"; cd "$SRC/mediator"
  # LAB ONLY: a phone's did:peer names the mediator's host 7 times over, and a quick tunnel's long random host takes it
  # past the resolver's default 1000 bytes (1123 measured; ngrok's 27-character host gives 974). The VTA allows more too.
  # The mediator does this itself from v0.71.0 (its #484, the same 4096): drop these lines when MED_SHA moves there.
  local cfg=crates/affinidi-messaging-mediator/src/common/config/mod.rs
  sed -i 's/^    let mut config = DIDCacheConfigBuilder::default()$/&\n        .with_max_did_size_in_bytes(4096)/' "$cfg"
  [ "$(grep -c 'with_max_did_size_in_bytes(4096)' "$cfg")" = 1 ]
  cargo build --locked -p affinidi-messaging-mediator
  cargo build --locked -p affinidi-messaging-mediator-setup --no-default-features
  cp target/debug/{mediator,mediator-setup} crates/affinidi-messaging-mediator/conf/atm-functions.lua "$LAB/bin/"
  at webvh affinidi/affinidi-webvh-service "$WEBVH_SHA"; cd "$SRC/webvh"
  cargo +1.100.1 build --locked -p did-hosting-daemon --no-default-features --features store-fjall,did-methods
  cp target/debug/did-hosting-daemon "$LAB/bin/"
}
app() {
  cd "$ROOT"; cp app/.env.sample app/.env
  yarn install --immutable; yarn build:packages
  # The app's own mediator, reached by the emulator through the front that answers `/` with 200.
  nohup node scripts/local-mediator.js --port 3012 --endpoint http://10.0.2.2:3013 > "$LOGS/app-mediator.log" 2>&1 &
  timeout 240 bash -c 'until curl -s -o /dev/null http://127.0.0.1:3012; do sleep 2; done'
  timeout 60 bash -c "until grep -q '^MEDIATOR_URL=http' app/.env; do sleep 1; done"
  nohup node "$HERE/lab/mediator-front.mjs" 3013 3012 > "$LOGS/mediator-front.log" 2>&1 &
  # LAB ONLY: the JS is bundled into the debug APK, so no Metro.
  sed -i 's/^react {$/react {\n    debuggableVariants = []/' app/android/app/build.gradle; grep -q 'debuggableVariants = \[\]' app/android/app/build.gradle
  cd app/android
  ./gradlew generateCodegenArtifactsFromSchema -PreactNativeArchitectures=x86_64 --console=plain -q
  # --write-locks, as the app's own Android setup does: a strict build stops, because the committed lock lacks
  # commons-compress 1.27.1 (seen 2026-12-24). What this build adds or changes is kept in locks.diff.
  ./gradlew assembleDebug --write-locks -PreactNativeArchitectures=x86_64 --console=plain
  git diff -- '*.lockfile' > "$LOGS/locks.diff"; git diff --stat -- '*.lockfile'
  unzip -l "$(find app/build/outputs/apk/debug -name '*.apk' | head -1)" | grep assets/index.android.bundle
}
e2e_install() { cd "$ROOT/e2e"; npm ci --no-audit --no-fund;
  # ffmpeg is not on the image, and a job has no root: a pinned static build, checked against its known digest.
  cd "$LAB"; npm pack --silent @ffmpeg-installer/linux-x64@4.1.0; echo "6390568462d4fd6a508ce02b3488170f7cf99b1c5d57c738d42f94d799ec139c85f2d55c74219eb79ccfb39672dd36ba6d4ee1686a48cebcaeb6a086400fd6f0  ffmpeg-installer-linux-x64-4.1.0.tgz" | sha512sum -c -
  tar -xzf ffmpeg-installer-linux-x64-4.1.0.tgz package/ffmpeg; install -m 755 package/ffmpeg "$LAB/bin/ffmpeg"; "$LAB/bin/ffmpeg" -hide_banner -encoders | grep libx264
}
# The emulator's own recordings are ~1.3 MB a second. The large original goes only once its small copy plays.
videos() {
  local f o; for f in "$LOGS"/run/*.webm; do [ -e "$f" ] || continue; o=${f%.webm}.mp4
    ffmpeg -nostdin -v error -y -i "$f" -vf 'fps=15,scale=540:-2' -c:v libx264 -preset veryfast -crf 28 -pix_fmt yuv420p -movflags +faststart "$o" && ffmpeg -nostdin -v error -i "$o" -f null - && rm "$f"
  done; ls -la "$LOGS/run"
}
boot() {
  nohup emulator -avd Pixel_8_API_33 -port 5554 -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -dns-server 8.8.8.8,1.1.1.1 > "$LOGS/emulator.log" 2>&1 &
  timeout 300 adb -s emulator-5554 wait-for-device
  timeout 300 bash -c 'until [ "$(adb -s emulator-5554 shell getprop sys.boot_completed 2>/dev/null | tr -d "\r")" = 1 ]; do sleep 2; done'
}

pids=(); for s in tools vti messaging app e2e_install; do step $s $s & pids+=($!); done
rc=0; for p in "${pids[@]}"; do wait "$p" || rc=1; done; [ $rc = 0 ] || { echo "a build failed"; exit 1; }

export STACK=$LAB/stack STACK_DIR=$LAB/stack PNM_BIN=$LAB/bin/pnm VTI_SECURE_STORE=file
export TUNNEL_PROVIDER=cloudflare TUNNEL_WAIT_SECS=900 TUNNEL_RETRY_SECS=60
step boot boot & b=$!
step lab-up bash "$HERE/lab/pay-lab.sh" up || { cp -r "$STACK/logs" "$LOGS/stack" 2>/dev/null; exit 1; }
step lab-claim bash "$HERE/lab/pay-lab.sh" claim
step lab-community bash "$HERE/lab/pay-lab.sh" setup-community
wait $b

set -a; . "$STACK/stack.env"; set +a
export PLATFORM=android ANDROID_AVD=Pixel_8_API_33 ANDROID_SERIAL=emulator-5554 ANDROID_SYSTEM_PORT=8291 APPIUM_PORT=4753
ANDROID_APK=$(find "$ROOT/app/android/app/build/outputs/apk/debug" -name '*.apk' | head -1); export ANDROID_APK
export PNM_HOME=$STACK/pnm-member RUNNER_VTA=member ENROL_MANAGER=$ROOT/scripts/openvtc/local-vti-stack/enrol-manager.sh
export E2E_RUN_DIR=$LOGS/run AP_CASES=${AP_CASES:-switch,setup,a0n}
cd "$ROOT/e2e"; rc=0; s=$SECONDS
node agent-pay/run-agent-pay.mjs 2>&1 | tee "$LOGS/runner.log" || rc=$?
echo "[time] cases: $((SECONDS - s)) s (exit $rc)"
adb -s emulator-5554 logcat -d > "$LOGS/logcat.txt" 2>/dev/null || true
cp -r "$STACK/logs" "$LOGS/stack" || true
step videos videos || true
exit $rc
