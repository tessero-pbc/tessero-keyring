# Data map and retention

> **DRAFT FOR COUNSEL REVIEW. Not legal advice.**
> **Status / open items:** built from the research notes (R) and code at `01d5e6f0`; sections 5, 6 and 9 updated in step F. **Section 10 (2026-12-08) records what is deployed and wins over sections 2 to 4 where they differ.** "Production" rows are `[to verify]` because the production mailbox's configuration and host are not in the repository (plan A4, Q1). Push-token and log retention are set at 30 days (to be applied to the deployment); figures marked TBD are still open (plan D4). Legal bases are proposals for counsel.

Legend: **V** read in code/config at the stated location; **R** from the research notes; **TBD** not decided.

## 1. Phone (not ours to hold)

| Data | Where | Retention | Evidence |
|---|---|---|---|
| Chats, contacts, credentials, keys | Askar wallet on the phone | User-set: forever (default), 1 year, 6 months, 30 days; disappearing timers enforced by the recipient's app only | R §2.3 |
| Chat photos | App-private files, iOS excluded from backup | Until deleted | R §2.2 |
| Attestation evidence | Only when hardware attestation is on (`useHardwareAttestation`, default false, `packages/core/src/contexts/store.tsx:54` V). Added to each relationship credential the phone issues, so the counterparty (and a witness in a witnessed exchange) receives it: platform, authentication method, hardware public key, certificate chain. Detail and the linkability finding in section 9 | Held by the counterparty | `evidence.ts:338-382` V; `vrc-manager.ts:709-720` V; section 9 |
| Co-presence (Bluetooth) evidence | Signed into a witnessed-exchange transcript | Held by the witness and counterparty | R §2.5 |

The app developer is generally not a controller of purely on-device data we cannot access, except where the app sends data off the phone (EDPB 07/2020; M).

## 2. Wallet mailbox (Affinidi mediator v0.53.0 on Redis)

| Data | Contents | Retention | Basis (proposed) | Evidence |
|---|---|---|---|---|
| Account | DID hash, ACL flags, activity timestamps | Until `account/remove` or dormant prune `[period TBD, step E]`. Open sign-up: accounts are never removed otherwise | Contract, 6(1)(b) | `mailbox.toml:81,122` V; `account/remove` `trust_tasks/accounts.rs:539` V |
| Session | `SESSION:<id>` holding the plaintext DID; access JWT 900 s, refresh 86 400 s | Until TTL (up to 24 h) | Contract; security | `mailbox.toml:130-131` V; plaintext DID R |
| Queued message | Ciphertext, sender/recipient hashes, timestamps, size (1 MiB cap) | 7 days (`message_expiry_seconds = "604800"`), removed on acknowledgement; `delivered_expiry_seconds = "0"` (off; collected-but-unacked mail keeps 7 days; proposal 3 days, D4) | Contract | `mailbox.toml:186-189` V |
| Redis AOF | Appended writes including ciphertext | Until an AOF rewrite; `--appendonly yes --appendfsync everysec`; rewrite schedule `[TBD, step E]`; backups: `openvti-infra` declares daily snapshots of the encrypted data volume, 7 kept (`snapshot_retention_days`) | Security | `mailbox/docker-compose.yml:74` V |
| Logs | JSON lines at `info` (DIDs in some auth/pickup lines at v0.33.1; v0.53.0 mostly hashes; no client IPs at info) | 14 days in CloudWatch (`/kvti/wallet`, checked 2026-12-09); level to `warn` in step E | Legitimate interests, 6(1)(f) | `mailbox.toml:27-29` V; R §1.2 |
| Rate limiter | Client IP buckets | In memory only | Legitimate interests | R §1.2 |
| Proxy (Caddy) | No access log | None | n/a | `mailbox/Caddyfile:14-16` V |
| Network metadata | Client IP at the TCP level | Not stored by us beyond the above | n/a | R §2.1 |

What `account/remove` leaves behind: messages the account sent that sit in others' queues, peer queues, `SESSION:*` until TTL, audit log, others' access lists, global counters; the DID can re-register (R §1.2).

## 3. Gateway's mediator (`deploy/keyring-messaging/mediator/`)

Only the gateway signs in (`explicit_allow`, `mediator.toml:91` V). Same fields and 7-day expiry (`mediator.toml:125` V). It is not reachable by phones.

## 4. Push gateway

| Data | Contents | Retention | Basis | Evidence |
|---|---|---|---|---|
| Registration | Handle; raw APNs/FCM token in clear text; controller VTA DID; allowed triggers; `created_at` (file mode 0600) | 30 days without activity. Without the local patches: provisioned handles never expire; unprovisioned are swept after `GATEWAY_UNPROVISIONED_TTL_SECS` (default 3600); dead tokens swept. With patch 0006 and `GATEWAY_IDLE_TTL_SECS` set (30 days is 2592000; the gateway package's example still says 90 days; unset or 0 = off), a handle with no activity for that long is dropped, provisioned or not `[to verify at publication: deployed value]` | ePrivacy 5(3) strictly necessary; 6(1)(b) | `gw/src/store.rs:73,519,533` V; `gw/src/main.rs:44` V; default value R |
| Wake webhook | A handle only, never a token | Not stored | n/a | R §2.1 |
| Logs | No tokens or IPs at info; DIDs at warn | 30 days (`/kpush/docker`, the unused gateway host's group; it serves no traffic, so 30 is not stated for any live server) | Legitimate interests | R §1.3 |

From this app version, the app calls `push/unregister/0.2` (handle, platform, token) when notifications are turned off, on "Wipe this phone" and when an agent is removed (`app/src/push/pushGateway.ts`, `pushWake.ts` V; plan 7.4). It works only against a gateway with patch 0005 (`unsupportedType` otherwise, treated as "cannot unregister") `[to verify at publication: deployed gateway version]`. It is best effort with an 8 second timeout and no retry queue: if the gateway cannot be reached, the record stays on the phone and on the gateway until the next such action or the idle sweep. The gateway answers the same whether or not it held the handle, and nothing logs the token. Older app versions never call it, and a phone whose token changed or was deleted before the call (Android, after turning notifications off while offline) cannot prove the old handle, so a stale registration persists until the idle sweep (`docs/plans/push-notifications-plan.md:486-489`, V).

## 5. Apple and Google

APNs and FCM learn that a push for this app went to a device at a time (R §2.1, D). They are independent providers under their own terms. Firebase `app` and `messaging` SDKs are bundled even with push off (`app/package.json:85-86` V), but start nothing before the person turns notifications on: Android auto-initialisation is off in `app/firebase.json` (`messaging_auto_init_enabled: false`, merged into the manifest by the library's `build.gradle:84-90`), iOS remote-notification registration is off (`messaging_ios_auto_register_for_remote_messages: false`) and iOS Firebase Messaging auto-initialisation is off in `Info.plist` (`FirebaseMessagingAutoInitEnabled`, added in step F, needs a device build to confirm), the iOS pods are `Firebase/CoreOnly` with no Analytics (`Podfile:65-68`), analytics collection is deactivated on both platforms (`Info.plist`, `AndroidManifest.xml`), and `IS_ANALYTICS_ENABLED` is false in `GoogleService-Info.plist`. `FIRApp configure` runs at launch and contacts nobody by itself. Only `src/push/pushPlatform.ts` turns the start-up back on (`app/__tests__/push/pushPlatform.test.ts` pins this). After the person opts in, Android registers with FCM and iOS with APNs (the gateway sends to APNs directly); Google then learns of the install.

## 6. Remote logging (development builds only)

Release builds cannot send remote logs: the app gives its logger no endpoint unless it is a development build (`app/src/utils/logger.ts`, `isRemoteLoggingAvailable` in `app/src/constants.ts`; tests `app/__tests__/remoteLoggingRelease.test.ts`), whatever `REMOTE_LOGGING_URL` holds, and the Developer switch is not shown. So nothing here is collected from users, and the Privacy Notice and store forms do not list it. The code stays for developers: opt-in per session, 60-minute auto-off, identifiers redacted (`packages/remote-logs/src/redact.ts`). Making it available in a release build again needs the endpoint, its operator and retention to be known, and the notice, store forms and privacy manifest updated first.

## 7. Other parties the app may contact

Let's Encrypt (certificates), Cloudflare (dev tunnels only), GitHub raw (OCA schema fetch), the OTA update server (off unless the build names `OTA_UPDATE_URL`; section 10), DID resolution hosts, VTA and room hosts the user chooses (R §2.1). Each `[to verify per build]`.

## 8. Not held

Names, phone numbers, emails, contact lists, location, message content, chat history (R §2.1, §2.5; Android manifest `app/android/app/src/main/AndroidManifest.xml:7-24` V).

## 9. What a counterparty learns from attestation evidence

Read from the code that builds it, not from `docs/HARDWARE_ATTESTATION_FLOW.md`. When hardware attestation is on, the phone signs each relationship credential it issues with a key held in secure hardware and attaches one evidence block (`vrc-manager.ts:709-720` V, built by `HardwareEvidenceBuilder.buildEvidenceBlock`, `packages/core/src/hardware-signing/evidence.ts:338-382` V). The credential goes to the counterparty and, in a witnessed exchange, the witness sees it (`vrc-manager.ts:1165-1168`). It contains:

| Field | Value | Notes |
|---|---|---|
| `type` | `BiometricAttestation` or `DeviceAuthentication`, plus `HardwareKeyAttestation` | Reveals whether the person approved with a biometric or the device passcode |
| `authenticationMethod` (and legacy `biometricMethod`) | `FaceID`, `TouchID`, `Fingerprint`, `Face`, `Iris` or `DevicePasscode` | The exact method; the legacy field is present for non-passcode methods |
| `hardwareBinding` | `keyStorage` (`SecureEnclave`, `StrongBox`, `TEE`, `Software`, `Unknown`), `platform` (`ios` or `android`), P-256, ECDSA-SHA256, `publicKey` (base64) | Platform, hardware class and the device key's public half |
| `attestation` | `format` (`apple-appattest-v1` or `android-key-attestation-v3`) and the PEM certificate chain from Apple or Google | Chain contents below |
| `signature` | The ECDSA signature and the hash of the signed content | |
| `id`, `created` | Random `urn:uuid` and an ISO timestamp | Signing time to the millisecond |

What the certificate chain carries (from the platform's formats, not from our code): on Android the leaf certificate holds the key attestation extension (OID 1.3.6.1.4.1.11129.2.1.17, `AttestationModule.kt:66`), which includes security level, the app's package name and signing-certificate digest, OS version and patch levels, and the verified-boot state and key; the app does not request device-identifier attestation (no `setDevicePropertiesAttestationIncluded` in `AttestationModule.kt`). On iOS the chain is Apple's App Attest credential certificate, whose extension carries a nonce and which is specific to the key. The evidence does not carry the App Attest `rawAttestationObject`. `[to verify on a device: the fields actually present in a real Android chain and an iOS chain]`.

Is the key per relationship? No. One key per install, reused for every relationship, every credential and the Bluetooth co-presence signature. Android uses one fixed alias, `vrc_hardware_signing_key` (`AttestationModule.kt:62`); iOS uses one fixed keychain tag, `<bundle id>.com.advancedidentity.vrc.hardware-signing-key`, and one App Attest key id in the keychain (`Attestation.mm:289-295`, `:316-336`); `ensureHardwareKey` returns the existing key when `hasHardwareSigningKey()` is true (`key.ts:101-110`) and takes no relationship argument. The key is replaced only when it is invalidated (Android: new biometric enrolment, `setInvalidatedByBiometricEnrollment(true)`, `AttestationModule.kt:277, 316`; or the old biometric-only key migration), when attestation recovery fails, or on "Wipe this phone" (`wipePhone.ts:54`).

Consequence: the public key, and the leaf certificate, are a stable identifier. Any two counterparties (or a witness and a counterparty) that compare notes can tell they dealt with the same phone, even though each relationship otherwise uses its own DIDs. That undercuts the pairwise-DID design for people who turn attestation on. It is a recommendation for a later change, not done here: a key per relationship (the attestation is per key, so a fresh App Attest or Android attestation for each, at a cost in time and in Apple/Google calls), or a presentation that proves "a genuine hardware key signed this" without revealing the key. See the step F companion note.

Retention: held by each counterparty and witness for as long as they keep the credential; the app cannot recall it. The Privacy Notice states the categories (section 7).

## 10. What is deployed (checked 2026-12-08)

Read from the infrastructure repository and, where marked D, from the AWS account with read-only calls. Software settings marked C come from configuration, not from the running host. Server logs were not read.

Two message servers carry traffic, not one. Earlier sections and plan assumption A4 treat the wallet mailbox as the server `MEDIATOR_URL` names; it is not.

| Item | Message relay (`relay.keyring.tessero.network`) | Mailbox (`wallet.mediator.keyring.tessero.network`) |
|---|---|---|
| Used by | Every install: it is the build's `MEDIATOR_URL`, and contact messages go through it | Only with the "DIDComm v2 mailbox" developer switch on (off as shipped) and `MAILBOX_MEDIATOR_DID` set in the build |
| Software (C) | `didcomm-mediator-credo`, DIDComm v1, Askar SQLite | Affinidi mediator 0.57.0 with Redis 7.4.6 (append-only file on) |
| State on 2026-12-08 (D) | Serving | Not serving (502); the build environment has no `MAILBOX_MEDIATOR_DID` |
| Queued message expiry (C) | 7 days: an hourly job on the host deletes older messages (`relay_queue_max_age_days`; nothing expires while the mediator is stopped, and nothing alarms if the job fails) | 7 days (`message_expiry_seconds`); `delivered_expiry_seconds = 0` |
| Erasure from the phone (C) | None. An operator tool deletes one install's records, found by an invitation link made by that app (`openvti-infra` `docs/app-mediators.md`, "Expiry and erasure"). Snapshots and logs are not touched | `queue/purge`, `account/remove` (read at 0.53.0, not re-checked at 0.57.0, never run against the deployment) |
| Sign-up (C) | Open to anyone holding the invitation in the app | Open |
| Log level (C) | `warn` since `openvti-infra` #13 and #14 (`LOG_LEVEL=warn`, deployed and confirmed live 2026-12-09; relay push is off, no `fcmServiceAccount` key yet). At `info` the library logged every received message in full | `info` (the `warn` change in `deploy/keyring-messaging/mailbox/` is not what is deployed) |

- Logs: CloudWatch keeps 14 days for the message relay and the mailbox host (D), 30 days only for the gateway host's group, which serves no traffic (D). Each host's own Docker log, startup log and journal are limited to 14 days (C).
- No access log, load balancer or CDN log is configured (D). The web server's error log records the client IP on a server error (C).
- Disks are encrypted (D). Daily snapshots, the last 7 kept (C); a recycle-bin rule keeps a deleted snapshot of the message servers 30 more days (D).
- Push gateway: the host exists but runs nothing (D), and builds carry no `PUSH_GATEWAY_URL` (D). The planned image has patches 0001 to 0004 only: no `push/unregister`, no idle sweep. **Before notifications are turned on:** deploy patches 0005 and 0006 with `GATEWAY_IDLE_TTL_SECS=2592000`, then update Privacy Notice section 4.
- Relay logging at `warn` (2026-12-09): normal logs hold no message content and no push tokens; warning and error entries can include relay connection or DID identifiers; the web server's error log (Caddy, 14 days in the logging service) can include client IPs. `[to verify: whether the relay logs IPs at any level; host logs were not read]`
- The expiry job, the erasure tool, the 7 snapshots and the host log limit are `openvti-infra` #11 and #12, merged and deployed on 2026-12-08 after the account was read for this section; they were checked in that repository, not on the hosts.
- **Relay-sent notifications (temporary, test builds only; app flag `PUSH_RELAY_NATIVE`, off by default).** With the flag on and notifications turned on, the message relay stores the phone's FCM registration token and platform (`ios` or `android`) in a `PushNotificationsFcmRecord` on the connection, so one server holds both the queued messages and the device. It sends each notification itself through Google's FCM; iPhone delivery goes through Google to Apple. The text is fixed. The record has no expiry: the app sends null when notifications are turned off or blocked, wiping or uninstalling does not reliably do so, and the erasure tool removes it. This replaces "a random code, not the token", which holds only for the gateway path. The relay's Firebase settings are in `openvti-infra` and were not checked here.
- Not deployed (D): witness server, short-link service, any VTA, community or room host.
- **End of pilot (wind-down procedure).** The Terms and Privacy Notice say backups expire within 45 days after the pilot ends. That holds only if the operator does these steps at shutdown: delete the data volumes, then delete all remaining snapshots by hand (the snapshot policy creates no new ones once the volume is gone and, as understood, never deletes the last 7 `[to verify against AWS DLM documentation]`), after which the 30-day recycle bin applies (30 to 37 days in all). Recycle-bin rules cannot be purged by hand. Gateway snapshots are not in the bin today. Record the deletion and where it is announced.
- **OTA update server (`ota.keyring.tessero.network`).** Off in every build unless `OTA_UPDATE_URL` is set at build time (`app/src/ota/otaConfig.ts`); no released build carries it, and the server is not yet applied on AWS (`openvti-infra` `infra/environments/ota-prod`, read 2026-12-09; code only). When a build names it, `withOta.tsx` (`HotUpdater.wrap`) checks at app start and downloads a newer, signed bundle in the background, applied at a later start. Per check the phone sends a GET whose path carries: platform, native fingerprint hash (one value per native build, not per install), channel, minimum bundle id, running bundle id and the ring name (`ring0` to `ring2`, not a per-install cohort: `app/src/ota/rings.ts`), plus an SDK-version header and the usual HTTP headers; the app adds no custom headers, account, name or device identifier (`@hot-updater/react-native` 0.36.18 `DefaultResolver.ts`, read from the package). The server sees the phone's IP address and those fields. The hot-updater server and Caddy keep no access log; the server prints a per-request line only when `OTA_LOG_CHECKS=1` (path and time, no IP; not set in `files/env.tftpl`). Container logs, including any Caddy error entry (which can carry the client IP, as on the other hosts), go to CloudWatch with `log_retention_days` at its default of 30 (`variables.tf`; `terraform.tfvars` does not override). Bundles are served from the server's own data volume (`/files/<key>`), not S3 or CloudFront; the volume is snapshotted daily, 7 kept, and holds bundles and their metadata, no per-device data. Hosted on one EC2 instance in us-east-1. Stated in Privacy Notice sections 2 and 7. `[to verify: Caddy's error entries on this host against a live server; the HTTP headers the phones' network stack adds]`
- `https://keyring.tessero.network/privacy` serves a shorter interim notice. It is not generated from these files and has to be kept in step by hand.
