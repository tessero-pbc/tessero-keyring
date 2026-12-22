# Approver key on Android — the same four guarantees as on iPhone

**Status:** Accepted, building. Steps 7.1 and 7.2 are built on `feat/android-approver-key` (not pushed); 7.3 and 7.4 are to do.
<!-- plan-format: tiers -->
**Scope:** The approver key of `packages/core/src/modules/trust-tasks/vtcApprover/` works on Android phones and tablets with the same guarantees it gives on iPhone, and on iPad too, with one capability rule for both platforms.
**Companions:** [`approver-key-android-plan/`](./approver-key-android-plan/) — review index in §12
**Parent / related:** [openvtc-integration-plan.md](./openvtc-integration-plan.md) (Trust Tasks); the agent-payments plan depends on this one (this plan's §9.4)

## Overview
<!-- plan-part: human -->

> **Human part: for people deciding and reviewing.** What this is, what a person
> sees, how we'll know it works, and what is needed from whom. It adds nothing: the
> numbered precision part below is authoritative, and if the two disagree, the
> precision part wins and this part is the bug.

A member who approves things for their community does it with a key that lives only on their phone and opens only with their face or fingerprint. Until now that key worked only on an iPhone. This plan makes an Android phone (and an iPad, or an Android tablet) hold the same kind of key, with the same four promises: a fresh key for each community and identity that never leaves the phone; a face or fingerprint for every single approval, never the PIN; a key that stops working for good if someone adds or removes a face or fingerprint; and the phone's security chip where it has one. (§1, §3)

**Who this is for** (§1.1)

- Android member: approves requests for their community from an Android phone or tablet.
- iPhone member: does the same from an iPhone or iPad, and must see no change in what is promised.
- Stories: 7 in P0, 2 in P1.

```mermaid
flowchart LR
    A[Member taps Set up approvals] --> B{Can this device hold a key?}
    B -- no: no fingerprint or face, or no lock screen --> X[Approvals don't work on this device]
    B -- yes --> C[Face or fingerprint asked<br/>Android only: to keep the key]
    C --> D[Face or fingerprint asked<br/>to sign the enrolment]
    D --> E[Enrolled]
    E --> F[Each approval: face or fingerprint again]
    F -- biometrics changed --> L[Key lost: set up approvals again]
```
The journey is the same on both platforms except for the one extra prompt Android asks while keeping a new key. (§3.3, §6)

Screens: not drawn, because no screen changes in this plan's built steps; the copy changes of step 7.3 are listed word for word in §6.2.

**Walk through it.** 1. The member taps "Set up approvals" and their device is checked; 2. on Android the system asks for a fingerprint or face to keep the new key; 3. it asks again to sign the enrolment; 4. each later approval asks once more. If the device cannot hold a key, the member is told so and nothing is made; if the biometrics change, the next approval says the key was lost. (§6.1)

What it does not claim: that the sign-in key (`uvKey.ts`) gives these guarantees on Android. It probably does not, and that is a separate follow-up (§9.5).

**How we'll know it works**

| Claim | Proved by | Runs where | Status |
|---|---|---|---|
| Android uses the native store, never react-native-keychain; each signature asks again; cancel codes 5, 10, 13; lost on a biometric change; secret zeroed; delete | `vtcApproverKey.test.ts`, "on Android" | jest, CI | Passing (591 tests in the module) |
| One capability rule: iPhone and iPad with Face ID or Touch ID; Android with a lock screen and a strong biometric; nothing else | `vtcApproverKey.test.ts`, "which devices" | jest, CI | Passing |
| iPhone behaviour unchanged | the module's existing tests, unchanged apart from their mocks | jest, CI | Passing |
| Alias, sealed-file format and capability mapping | `ApproverKeyStoreTest.kt` | Gradle unit test | See §8.2 |
| Per-use strong biometric, no PIN, ended by an enrolment change, StrongBox or TEE | Lab cases L-A1 to L-A8 | a physical Android phone | Not run |
| The same on iPhone | Lab cases L-I1 to L-I5 | a physical iPhone | Not run |

**Where it stands:** built and unit-tested on a local branch; not pushed; the physical-phone lab cases are not run. Nothing is wired to screens, so no release behaviour changes. (§9)

**Open decisions**

| Question | Recommendation | Who decides | By when, or what it blocks |
|---|---|---|---|
| None | — | — | — |

**Decisions made**

| Decision | Who | When | Why |
|---|---|---|---|
| Android parity is required; its absence was an oversight | Brendan | 2026-12-18 | members on Android must have the same guarantees |
| The Android store is native Kotlin in `react-native-attestation`, not react-native-keychain | Brendan | 2026-12-18 | react-native-keychain 10.0.0 on Android allows the PIN, a 5-second reuse and survives a biometric change |
| One capability rule on both platforms; tablets admitted when capable | Brendan | 2026-12-18 | parity, and no device-type special case |

**Not doing:** the sign-in UV key (§9.5); wiring the approver screens into the app; key attestation evidence for approver keys. (§1)

---

<!-- plan-part: precision -->

> **Precision part: for implementers and agents.** Complete, exact and normative:
> implement from this part. Sections are numbered, and a bare `§n` means this
> plan's section n.

## 1. Scope, non-goals and baseline

Scope: the approver keys of `packages/core/src/modules/trust-tasks/vtcApprover/` (`approverKey.ts`, `availability.ts`, `gate.ts`, the enrol flow's call) and the native store they use on Android (`packages/react-native-attestation`). Baseline: `origin/release/tessero` at `4cfc25c60` (2026-12-18). The module was built by Alberto Leon on 4–5 December 2026 (PRs #1589–#1668 of the former framework repository; `d81c49155`, `cef3bd66a`, `cb3f27b3d` here) as iPhone only, and is behind its switch (`vtcApproverFlag.ts`) with no app screen calling it.

Non-goals: the sign-in UV key (`module/uvKey.ts`), recorded as a finding in §9.5; wiring the screens; approver key attestation; a react-native-keychain upgrade.

### 1.1 User stories

**Personas:** Android member: a community member who approves requests from an Android phone or tablet · iPhone member: the same, from an iPhone or iPad

| Story id | Persona | Story | Tier | Acceptance | Flow | Step / test |
|---|---|---|---|---|---|---|
| US-1 | Android member | As an Android member, I want to set up approvals on my phone, so that I can approve for my community | P0 | A new key is sealed after one fingerprint or face, and the enrolment is signed after a second | A | 7.1, 7.2, `vtcApproverKey.test.ts` "on Android" |
| US-2 | Android member | As an Android member, I want every approval to ask for my fingerprint or face, never my PIN, so that nobody with my PIN can approve | P0 | Each signature opens the key once; the prompt offers no PIN; a cancel (codes 5, 10, 13) says nothing and approves nothing | A3 | 7.1, 7.2, `vtcApproverKey.test.ts`; lab L-A3, L-A4 |
| US-3 | iPhone member | As an iPhone member, I want approvals to work as they did, so that nothing I rely on changes | P0 | The keychain item, its access control and every existing iOS test are unchanged | A | 7.2, `vtcApproverKey.test.ts` (iOS cases) |
| US-4 | Android member | As a member on a device that cannot hold a key, I want to be told so before anything is made, so that I am not left with a half-made key | P0 | `notAvailable`; no key sealed, no record kept | A1e | 7.2, `vtcApproverKey.test.ts` "which devices" |
| US-5 | Android member | As a member whose fingerprints or faces changed, I want the key to stop working and to be told, so that someone who added their finger cannot approve as me | P0 | The next signature is `lost`; nothing is made in its place | A3l | 7.1, 7.2; lab L-A5, L-I3 |
| US-6 | iPhone member | As a member who uninstalls the app or restores a backup on a new phone, I want the approver keys not to come with it, so that only this phone approves for me | P0 | A restored or new phone has no key and no sealed file; the record, if restored, reads `lost` | A3l | 7.1 (no-backup storage); lab L-A7, L-I4 |
| US-7 | Android member | As a member who removes the phone's lock screen, I want the key to end, so that an unlocked phone cannot approve | P0 | The next signature is `lost` (Android) or `lost` (iOS, item deleted with the passcode) | A3l | 7.1; lab L-A6, L-I5 |
| US-8 | Android member | As an Android member, I want the screens to name my fingerprint or face, not Face ID, so that the words fit my phone | P1 | The §6.2 copy, with `{{biometric}}` | A | 7.3 |
| US-9 | iPhone member | As a tester, I want each guarantee shown on a real phone of each platform, so that we know the hardware does what the code asks | P1 | L-A1–L-A8 and L-I1–L-I5 recorded as passed | A | 7.4, §8.3 |

## 2. Current state

Read at `4cfc25c60`; every claim below was checked in the code, not assumed.

- `availability.ts` was `Platform.OS === 'ios' && interfaceIdiom === 'phone'`. Android and iPad were shut out; `vtcApproverKey.test.ts:236-251` asserted it.
- `approverKey.ts` keeps each 32-byte Ed25519 secret, hex, with react-native-keychain 10.0.0: `accessControl: BIOMETRY_CURRENT_SET`, `accessible: WHEN_PASSCODE_SET_THIS_DEVICE_ONLY`; reads it with `getGenericPassword` for each signature; deletes with `resetGenericPassword`. A missing item reads `false` and is reported `lost`; a cancel is read from the error's words (`/cancel/i`).
- react-native-keychain 10.0.0 on Android (`node_modules/react-native-keychain/android/.../CipherStorageKeystoreAesGcm.kt:160-178`, `KeychainModule.kt:720-770`): `BIOMETRY_CURRENT_SET` is treated like `BIOMETRY_ANY`; the AES-GCM key has `setUserAuthenticationParameters(5, AUTH_BIOMETRIC_STRONG | AUTH_DEVICE_CREDENTIAL)` (the PIN opens it, an unlock is reused for 5 seconds) and `setInvalidatedByBiometricEnrollment` is never called. So the iOS guarantees 2 and 3 do not hold there.
- On iOS, `getSupportedBiometryType()` (`RNKeychainManager.m:418-443`) answers Face ID or Touch ID only when `canEvaluatePolicy(DeviceOwnerAuthenticationWithBiometrics)` succeeds, i.e. a biometric is enrolled (which needs a passcode); otherwise `null`.
- `packages/react-native-attestation` is a TurboModule (codegen `RNAttestationSpec`, `src/NativeAttestation.ts`) with an old-architecture fallback (`android/src/oldarch/AttestationSpec.kt`); the app has `newArchEnabled=true`. Android-only methods (e.g. `isPlayIntegrityAvailable`) are in the shared spec and not implemented in `ios/Attestation.mm`; `index.ts` guards them by `Platform.OS`. It is autolinked; `AttestationPackage.kt` registers it. It already uses `androidx.biometric:biometric:1.1.0`, `BiometricPrompt`, StrongBox-then-TEE and `KeyPermanentlyInvalidatedException` (`AttestationModule.kt:240-590`).
- Android SDK levels (`app/android/build.gradle`): `minSdkVersion 24`, `compileSdkVersion 36`, `targetSdkVersion 36`.
- Backup (`app/android/app/src/main/AndroidManifest.xml:35`, `res/xml/data_extraction_rules.xml`): `android:allowBackup="false"`, and the Android 12+ rules exclude every domain from cloud backup and device transfer.
- `ownerConfirm.ts:34-51` reads an Android prompt cancel by its codes 5, 10 and 13.
- The enrol request's `label` is sent as `undefined` (`enrolFlow.ts:167`): no device or model name leaves the phone, on either platform, so there is nothing to align.

## 3. Design

### 3.1 The four guarantees, and how each platform gives them

| Guarantee | iPhone, iPad | Android |
|---|---|---|
| 1. A fresh random Ed25519 key per community and identity; the secret never leaves the device, is never in a backup, never on another device | `ed25519.utils.randomSecretKey()`; keychain item `WHEN_PASSCODE_SET_THIS_DEVICE_ONLY` (never synced, never restored elsewhere) | the same JS key; sealed with a per-key Keystore AES-256-GCM key that cannot be exported; the sealed file in `noBackupFilesDir/vtc-approver/` (never backed up), and the app's backup rules exclude everything besides |
| 2. Every signature needs a fresh strong biometric; no passcode fallback, no time window | `BIOMETRY_CURRENT_SET`: biometric only, read per signature | `setUserAuthenticationRequired(true)`; API 30+: `setUserAuthenticationParameters(0, AUTH_BIOMETRIC_STRONG)`; API 24–29: `setUserAuthenticationValidityDurationSeconds(-1)`; opened only through a `BiometricPrompt.CryptoObject` with `BIOMETRIC_STRONG` and a Cancel button (no device credential) |
| 3. A change to enrolled biometrics ends the key for good, reported `lost`, never silently replaced | `BIOMETRY_CURRENT_SET` items stop reading; a missing item is `lost` | `setInvalidatedByBiometricEnrollment(true)`: `KeyPermanentlyInvalidatedException` at `Cipher.init` is `LOST` → `lost` |
| 4. Hardware-backed where the device has it | Secure Enclave protects keychain items with biometric access control | StrongBox when `FEATURE_STRONGBOX_KEYSTORE` (API 28+), else the TEE; a key the Keystore reports outside secure hardware is deleted and refused (`NOT_HARDWARE` → `notAvailable`) |

### 3.2 Capability rule (both platforms)

`approverKeysAvailable(): Promise<boolean>`, asked every time (never cached):

- iOS: `interfaceIdiom` is `phone` or `pad`, and `getSupportedBiometryType()` answers non-null (Face ID or Touch ID enrolled). A Mac, TV or other idiom is out.
- Android: `approverKeyCapability()` is `ready`: `KeyguardManager.isDeviceSecure` and `BiometricManager.canAuthenticate(BIOMETRIC_STRONG) == BIOMETRIC_SUCCESS`. Phones and tablets alike.
- Anything else: `false`. A device that cannot is `notAvailable`, and nothing is made or read.

**Assumption:** a device whose biometrics were all removed after enrolling reports `notAvailable` (it can no longer hold a key) until one is enrolled again, and then `lost` for that key. Reason: the capability check runs before every use, on both platforms alike. Fallback, same tier: read the key first and report `lost` when the read says so, if testers find `notAvailable` confusing.

### 3.3 The Android store (step 7.1)

`packages/react-native-attestation/android/src/main/java/com/attestation/ApproverKeyStore.kt`, called from `AttestationModule.kt`:

- `approverKeyCapability(): 'ready' | 'noLock' | 'noBiometric' | 'noHardware' | 'unavailable'`.
- `approverKeySeal(alias, secret: number[], title)`: refuses a name that is not `keyring.vtc-approver.z<base58>` (`BAD_ALIAS`), a secret not 32 bytes, an existing key (`EXISTS`); makes the Keystore key (§3.1); checks it is in secure hardware; inits `AES/GCM/NoPadding` for encryption; shows the prompt bound to that cipher; on success writes `[version 1][iv length][iv][ciphertext+tag]` atomically (a `.partial` file renamed); on any failure deletes the key and file it made. The bytes are zeroed natively and in `index.ts`.
- `approverKeyOpen(alias, title)`: `NOT_FOUND` when the key or file is gone; `LOST` on `KeyPermanentlyInvalidatedException` or an unreadable file or failed tag; otherwise the prompt, then the 32 bytes; the native copy is zeroed.
- `approverKeyDelete(alias)`: deletes both; true when both are gone.
- A prompt error rejects with code `BIOMETRIC_<n>` and the message `code: <n>, msg: <text>`.

**Assumption:** sealing asks for the biometric once, because a symmetric Keystore key bound to per-use authentication needs it for encryption as well as decryption. So Android enrolment asks twice (seal, then sign the enrolment) where iOS asks once. Reason: the decided design is an AES-GCM wrapping key. Fallback, same tier: an asymmetric wrapping key (Keystore RSA-OAEP, whose public half encrypts without a prompt) removes the seal prompt with the same four guarantees.

### 3.4 `approverKey.ts` (step 7.2)

Platform dispatch on `Platform.OS === 'android'`: `sealApproverKey`, `openApproverKey`, `deleteApproverKey` from `@bifold/react-native-attestation` in place of the keychain calls; the iOS path is the keychain path as before. `toEnrol(place, prompt = '')` passes the enrol flow's prompt to the seal (an empty one gets the app's name natively). Android failures are mapped by code, never by words (`androidFailure`): `BIOMETRIC_5|10|13` → `cancelled`; `LOST`, `NOT_FOUND` → `lost`; `NOT_HARDWARE` → `notAvailable`; anything else → `unavailable`. At seal time a `lost` cannot happen and is reported `unavailable`. The secret read for a signature is zeroed in `finally`, on both platforms, whatever happens.

## 4. Constraints (cited)

- Android: `KeyGenParameterSpec.Builder.setUserAuthenticationParameters` is API 30; `setInvalidatedByBiometricEnrollment` API 24; `setIsStrongBoxBacked` and `FEATURE_STRONGBOX_KEYSTORE` API 28; `KeyInfo.getSecurityLevel` API 31 (`isInsideSecureHardware` before). With `minSdkVersion 24`, each is version-gated in `ApproverKeyStore.kt`.
- Android: a key with per-use authentication (duration 0 or -1) can only be unlocked by a Class 3 (strong) biometric through a `CryptoObject`; removing the secure lock screen permanently invalidates auth-bound keys.
- StrongBox supports AES-256 keys.
- iOS: an item with `kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly` is deleted when the passcode is removed and is never in a backup restored to another device.

## 5. Decisions and rejected alternatives

- Native Kotlin store (decided, §Overview). Rejected as the primary path: a `.yarn/patches` patch to react-native-keychain 10.0.0 setting the same four parameters; it remains the fallback if native code cannot land.
- Rejected: shutting Android out (the previous state).
- Rejected: a per-device-type rule (phones only). Tablets meet the same rule when capable.

## 6. UX: screens, states, copy, accessibility

No screen is wired into the app, and steps 7.1 and 7.2 change no screen. Step 7.3 changes copy only.

### 6.1 Flow walkthroughs

#### Flow A: Set up approvals and approve

**Who:** Android member or iPhone member
**Entry:** the approver enrol screen (not yet reachable in the app)
**Preconditions:** onboarded, the identity's agent linked, the switch on
**Stories:** US-1, US-2, US-3, US-4, US-5, US-6, US-7, US-8, US-9

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| A1 | enrol | the invite's community | taps "Set up approvals" | checks the device (§3.2) | A2 or A1e | 7.2, "which devices" |
| A1e | enrol, error | "Approvals don't work on this device. They need {{biometric}} or a fingerprint or face set up, and a screen lock." (7.3) | taps "Done" | nothing made | end | 7.2, 7.3 |
| A2 | system prompt (Android only) | the prompt's title | gives a fingerprint or face | seals the new key | A3 | 7.1, "on Android" |
| A3 | system prompt | the prompt's title | gives a fingerprint or face | signs (enrolment, then each approval) | end | 7.2 |
| A3c | the request again | nothing new | cancels | nothing signed | A1 or the request | 7.2, cancel codes |
| A3l | result | "{{biometric}} changed, so this device's approval key stopped working. Set up approvals again." (7.3) | taps "Done" | the record keeps `enrolled` until the flow ends it | end | 7.2, lost |

**Alternate states:** empty none, because the flow starts from an invite · error A1e, A3l · waiting none, because the prompt is the system's · expired as the enrol flow already handles · cancel A3c · permission denied none, because no permission is asked

### 6.2 Copy for step 7.3

`{{biometric}}` is the name from `getSupportedBiometryType()`: "Face ID", "Touch ID", "fingerprint", "face" (Android `Fingerprint`/`Face`/`Iris` map to "fingerprint"/"face"/"iris"), and "your phone's lock" when nothing is named. English below; French and Portuguese follow the module's PROPOSED rule (`screens/copy.ts` header).

- `faceIdNote` → "Approve asks for {{biometric}}."
- `refusalIphoneOnly` (renamed `refusalDeviceCannot`) → "Approvals don't work on this device. They need a fingerprint or face set up, and a screen lock."
- `refusalKeyLost` → "{{biometric}} changed, so this device's approval key stopped working. Set up approvals again."

## 7. Steps and acceptance criteria

### 7.0 Tiers, lanes and order

| Tier | Exit criterion | Demo or test |
|---|---|---|
| P0 | Approver keys work on Android with the four guarantees, and iPhone is unchanged, behind the switch | `vtcApproverKey.test.ts` and `ApproverKeyStoreTest.kt` pass |
| P1 | The words fit each platform, and each guarantee is shown on a physical phone of each platform | §6.2 copy in `copy.ts`; lab L-A1–L-A8, L-I1–L-I5 recorded |
| P2 | Not applicable, because everything requested is in P0 and P1 | — |

| Lane | Owner | Steps |
|---|---|---|
| native and core | Brendan | 7.1, 7.2 |
| UI copy | Alberto Leon | 7.3 |
| test (physical phones) | Brendan | 7.4 |

```mermaid
flowchart LR
    S1[7.1 Android store] --> S2[7.2 approverKey dispatch]
    S2 --> S3[7.3 copy]
    S2 --> S4[7.4 lab on phones]
    linkStyle 0 stroke-width:4px
    linkStyle 2 stroke-width:4px
```
Critical path: 7.1 → 7.2 → 7.4. 7.3 runs beside 7.4.

| PR n of N | Step | Tier | Base | Can start after |
|---|---|---|---|---|
| 1 of 4 | 7.1 | P0 | release/tessero | none |
| 2 of 4 | 7.2 | P0 | PR 1 | PR 1 |
| 3 of 4 | 7.3 | P1 | PR 2 | PR 2 |
| 4 of 4 | 7.4 | P1 | PR 2 | PR 2 |

7.1 alone changes nothing a person sees (its methods have no caller); 7.2 is what lets an Android device hold a key. They may also land together as one PR.

### 7.1 The Android store (P0)

**Owner:** Brendan

Built: `ApproverKeyStore.kt`, four methods in `AttestationModule.kt`, the old-architecture spec, `NativeAttestation.ts`, and `index.ts` wrappers (`approverKeyCapability`, `sealApproverKey`, `openApproverKey`, `deleteApproverKey`). Acceptance: the module compiles for Android; `ApproverKeyStoreTest.kt` passes; the key spec is exactly §3.1's Android column.

### 7.2 Platform dispatch and the capability rule (P0)

**Owner:** Brendan

Built: `approverKey.ts`, `availability.ts` (now async), `gate.ts` (awaits it before the checks known at once), `enrolFlow.ts` (passes its prompt to `toEnrol`), `jestSetup.js` (the new functions in the shared mock). Acceptance: `vtcApproverKey.test.ts` "which devices" and "on Android" pass; every other module test passes unchanged apart from its keychain mock (Face ID enrolled) and the "another device" cases, which use a Mac now that iPad is admitted.

### 7.3 Platform-neutral copy (P1)

**Owner:** Alberto Leon

`screens/copy.ts` per §6.2, a hook giving `{{biometric}}`, the screens test updated. Acceptance: no "iPhone" or "Face ID" literal remains in `vtcApprover/screens/`.

### 7.4 Lab cases on physical phones (P1)

**Owner:** Brendan

Run §8.3 and record each result in a dated companion. Acceptance: every case passes, or its failure is filed as a finding against this plan.

## 8. Testing

### 8.1 Jest (CI)

`packages/core/src/modules/trust-tasks/__tests__/vtcApproverKey.test.ts`: "which devices" (iPhone and iPad with Face ID or Touch ID; Android `ready`; Mac, TV, other OS, no biometrics, failed question, each non-ready Android answer) and "on Android" (seal through the native store with the given words and the handed secret zeroed; each signature opens again; secret zeroed after signing and when the key ends meanwhile; cancel codes 5, 10, 13; lockout, no activity, words without a code → `unavailable`; `LOST`, `NOT_FOUND` → `lost`, nothing made; another key under the name → `lost`; seal cancelled, `NOT_HARDWARE`, `EXISTS`, false → no record; delete through the native store). All iOS cases are kept.

### 8.2 Gradle unit test

`packages/react-native-attestation/android/src/test/java/com/attestation/ApproverKeyStoreTest.kt`: alias accepted and refused (paths, non-base58, other names), the sealed-file format, the capability mapping.

### 8.3 Lab cases (physical phones; emulators prove none of the hardware claims)

Android (a phone with a fingerprint sensor; ideally one with StrongBox, e.g. a Pixel 3 or later, and one without), a debug build with the switch on and a developer entry that calls `toEnrol` and `signer(...).sign` (the screens are not wired):

- L-A1 Capability: no lock screen → `notAvailable`; lock screen but no fingerprint → `notAvailable`; both → enrols.
- L-A2 Enrol: one prompt to seal, one to sign; the prompt shows Cancel and no "Use PIN".
- L-A3 Each signature prompts; two signatures within 5 seconds prompt twice.
- L-A4 Cancel by the button, by back, and by sending the app to the background: each `cancelled`.
- L-A5 Add a fingerprint in Settings, then sign: `lost`; remove one: `lost` (with a second key enrolled before the change).
- L-A6 Remove the screen lock, set it again, then sign: `lost`.
- L-A7 Uninstall and reinstall; or `adb backup`/device transfer to a second phone: no key, no `files/../no_backup/vtc-approver/` file.
- L-A8 `adb logcat -s VRC:ApproverKey` says `StrongBox` on a StrongBox phone, `TEE` otherwise.

iPhone (Face ID or Touch ID):

- L-I1 Enrol and sign: one prompt to sign the enrolment; one per approval.
- L-I2 Cancel: `cancelled`.
- L-I3 Add an alternate appearance or a fingerprint, then sign: `lost`.
- L-I4 Restore an encrypted backup to another iPhone: no approver key.
- L-I5 Turn the passcode off and on, then sign: `lost`.

## 9. Security, privacy, migration and rollout

### 9.1 Security

The secret exists in JS memory for the length of one signature, as on iOS (where it crosses the bridge as a hex string, which cannot be zeroed); on Android it crosses as a number array, zeroed on both sides after use. Native rejections carry codes, not secrets.

### 9.2 Privacy

Nothing leaves the device; no device or model name is sent (§2).

### 9.3 Migration

None: no approver key exists on any Android device (it was shut out), and iOS storage is unchanged.

### 9.4 Rollout, and the agent-payments plan

The module is behind `vtcApproverFlag.ts` with no screen calling it, so release behaviour does not change. The agent-payments plan depends on step 7.2 for "an approver key on both platforms" and on 7.4 for any claim of hardware guarantees on a real phone; until 7.4 has run it states the Android guarantees as built and unit-tested, not proven.

### 9.5 Follow-up finding: the sign-in UV key

`module/uvKey.ts` keeps its secret with react-native-keychain `BIOMETRY_CURRENT_SET` (`uvKey.ts:64`, `storage: AES_GCM` at line 96). On Android that gives the PIN fallback and the 5-second window of §2, and no end on a biometric change. Not fixed here; the same native store (or its pattern) is the likely fix, in its own plan.

### 9.6 Risks

- An Android vendor whose StrongBox refuses AES-256 or GCM: caught, and the TEE is used (logged).
- iOS: the four Android-only spec methods are not implemented in `Attestation.mm`, as with the module's other Android-only methods; calling them on iOS would fail, and `index.ts` guards each by `Platform.OS`.
- A prompt that cannot be shown (no `FragmentActivity`): `NO_ACTIVITY` → `unavailable`.

## 10. Upstream asks and blocked on whom

| Ask | Id | Blocks (step, tier) | Fallback meanwhile |
|---|---|---|---|

None. Step 7.4 needs a physical Android phone and a physical iPhone in a tester's hands.

## 11. Open questions

None; the assumptions are in §3.2 and §3.3 and collected in the companion.

## 12. Reviews

| Rev | Companion |
|---|---|
| 1 | [`2026-12-18-bam.md`](./approver-key-android-plan/2026-12-18-bam.md) |
