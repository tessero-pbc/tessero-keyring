# Agent payments e2e (iOS simulator, recorded)

Proves `docs/plans/agent-payments-plan.md` §6.1 Flows A, B, C and E on an iOS simulator against a lab built
from VTI `payments`, with a video of every case. The videos are the results.

- `lab/pay-lab.sh`: the lab. A member's VTA, a community VTA (simulated rail) with its VTC
  (community payment cards), a mediator and a DID host. Every service is bound to 127.0.0.1 and
  reached through a public tunnel: the app refuses localhost, ports and private names for a
  community. ngrok (the account's agent with `$LAB/ngrok-lab.yml`, the lab's own reserved domains,
  not committed; `$NGROK_REFUSE` or `$LAB/ngrok-refuse` names the domains it must never start)
  or, as a fallback, Cloudflare quick tunnels (`TUNNEL_PROVIDER=cloudflare`). One provider per run.
  Point `STACK` and `PNM_HOME` only at this lab: `lab-admin.mjs` exports the member agent's key
  secrets into `lab-state.json`, and `sync-mini` copies them to the simulator machine. Never use a
  real agent here.
- `lab/lab-admin.mjs`: the community's administrator and the website.
  - The administrator: a software EdDSA passkey claims the VTC install and answers its step-ups.
  - The website: `payments/community/pay` signed as the member's persona, on a group opened with
    `memberStepUp: always`. That gives the same operation-bound step-up and hand-off link as the
    portal.
- `run-agent-pay.mjs`: the Appium cases. `run-on-mini.sh` runs them on the Mac mini's
  "iPhone 17 AgentPay" simulator. It holds MINI-BUSY and refuses the nightly window.

## Build the lab (once)

Build VTI `payments` with one package per cargo call. `cargo build -p A -p B --features
A/x,B/y` silently left the payments features out (measured 2026-12-23). Then the mediator
v0.68.0 (with `mediator-setup`) and the DID-hosting daemon. See `~/agent-pay-lab/build*.sh`.

```sh
cargo build -p vta-service --features payments,webvh
cargo build -p vtc-service --features payments
cargo build -p pnm-cli -p cnm-cli -p vtc-mcp
```

**Lab-only VTA patch.** `vta-service/src/operations/payments.rs` seeds the simulated seller from
`VTA_LAB_SIM_PRICES`. A running VTA's simulated seller sells only what a test priced, so without
the patch nothing can be paid. It is never sent upstream.

## Run

```sh
lab/pay-lab.sh up               # mint everything (tunnels first), print stack.env
lab/pay-lab.sh claim            # the VTC's first administrator (soft passkey)
lab/pay-lab.sh setup-community  # branding "Riverside FC", group "Under-10 coaches",
                                # "Club card" (simulated rail), opened to the group
MINI=<ssh host> lab/pay-lab.sh sync-mini   # lab state, pnm and e2e to the simulator machine
# The app's own mediator: `yarn mediator --endpoint http://localhost:3010` in the build worktree,
# lab/mediator-front.mjs on 3011 (answers `/` with 200, whatever the query: netinfo checks
# `HEAD /?_=<ms>` and, for a plain-http mediator, counts only a 2xx, so without the front every
# frame shows "No internet connection"), then a tunnel of its own (ControlPersist would close it):
# ssh -N -o ControlMaster=no -o ControlPath=none -R 3010:127.0.0.1:3011 "$MINI"
ssh "$MINI" 'cd ~/agent-pay/repo/e2e/agent-pay && AP_CASES=switch,setup bash run-on-mini.sh <app>'
ssh "$MINI" 'cd ~/agent-pay/repo/e2e/agent-pay && AP_CASES=enrol,approve,decline,expired,deeplink,notmember,badlink,remove bash run-on-mini.sh <app>'
lab/pay-lab.sh down             # services and tunnels, by pid
```

Android fallback (A0n): a lab debug APK with its JS bundled (`~/agent-pay-lab/build-android.sh`,
MEDIATOR_URL a second local mediator at http://10.0.2.2:3013), then
`AP_CASES=switch,setup,a0n bash run-android.sh <apk>` on the lab's Mac: its own AVD
(AgentPay_API_33, port 5560), stopped by `adb emu kill` at the end.

Videos: every outcome is held 2.5 s (`AP_HOLD_MS`) before the next tap; iOS's paste permission is
answered "Allow Paste" through the alert API; a recorder never outlives the run (signals and
`run-on-mini.sh`'s trap).

The website by hand: `lab/pay-lab.sh new-payment` (prints `STEP_UP_LINK=` and `REFERENCE=`),
`continue [ref]` ("I approved it — continue"), `state [ref]`.

## Declared lab deviations

- The member pays as their own DID (memberStepUp `always`), not from a portal sign-in. The
  step-up, the hand-off and what the phone reads are the same.
- The card is on the simulated rail: brand "simulated", last four "0000". The group's mandate
  names the seller as the simulated seller's quote names itself ("simulated-seller"): a mandate
  matches the quote's seller id, not the target's address.
- Removing the last approval device starts upstream's 72-hour cooling-off, so `remove` runs last
  and a new run needs a new member (a re-minted lab).
- The simulated seller's prices are seeded by the lab patch above.
- Collection by default is disabled on the member's VTA (`pnm collection disable --context vta`).
  The app collects its persona's messages itself and does not claim them (`vta/collection/claim/0.1`),
  so with the VTA also collecting, the two race for the persona's inbox. If the VTA wins, it takes
  and refuses the community's membership cards, and the join stays on "Sent — … is deciding".
  Upstream's collection doc says to disable it while such a client is in use. The race was seen on
  Android at def28712f and is an app gap, not a lab one.
- An expired code (K8a) is the hand-off link with `_exp` moved into the past. The app reads `_exp`
  offline and refuses it before sending anything. A code that runs out while K5a is open is not
  timed here.
- "Not a member" (K8c) is a link whose `_from` names another did:webvh (the DID host's).
- Face ID is the simulator's (`mobile: enrollBiometric`, `sendBiometricMatch`). The simulator does
  not enforce the keychain's biometric access control, so this proves the flow, not the key's
  protection (plan §8).

On one throwaway Linux machine, from the root of a clean checkout: `CI_TIER=dev bash e2e/agent-pay/cloud/run-cloud.sh`. It builds the lab
and the app, runs `switch,setup,a0n` on an emulator, and leaves the results in `.ci-logs/`. Sources and downloaded
tools are pinned in the script. The Android SDK, the emulator image and the default Rust toolchain are the machine's.
