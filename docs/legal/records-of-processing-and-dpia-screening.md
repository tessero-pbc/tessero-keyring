# Records of processing (Art. 30) and DPIA screening

> **DRAFT FOR COUNSEL REVIEW. Not legal advice.**
> **Status / open items:** the small-organisation exemption from Art. 30 rarely applies to ongoing processing (M), so a record is kept. Roles assumed (A7). Open: DPO decision (counsel Q6), whether the screening result needs a full DPIA at the expected scale, the host agreement. Fields are detailed in `data-map-and-retention.md`.

## 1. Record of processing

| Field | Entry |
|---|---|
| Controller | Tessero PBC, Inc., a Delaware public benefit corporation headquartered in California; contact privacy@tessero.network; representative: none appointed, as the app is not offered to or directed at people in the EU or UK; DPO: none `[counsel]` |
| Purposes | Relay encrypted messages; wake devices that opted into notifications; secure and troubleshoot the service; respond to legal requests |
| Data subjects | App users (pseudonymous addresses); their contacts' addresses as recipients |
| Categories of data | DIDs, session data, encrypted messages with timestamps and sizes, IP addresses (transient), push tokens and handles, operational logs; in builds with app updates on, the update server sees the IP address and the platform, native build, channel, running bundle and update group of each check (no account, name or device identifier) |
| Recipients | Apple (APNs), Google (FCM), hosting provider Amazon Web Services (which also hosts the update server), the other party in a conversation, authorities under `law-enforcement-requests-policy.md` |
| Transfers | Hosted in US East (N. Virginia); Apple and Google global; processed in the United States; not directed at the EU or UK, so no EU transfer mechanism is relied on |
| Retention | Message relay: queue until collected, at most 7 days; connection records indefinitely; in test builds with relay-sent notifications, the FCM token until notifications are turned off; backups 7 daily plus 30 days; mailbox queue 7 days; session up to 24 h; account until removed or dormant `[period]`; token 30 days without activity; logs 14 days (the unused gateway host's log group 30; the update server's 30, when it is in use: no access log, error entries only) |
| Security | `security-programme.md` |

## 2. DPIA screening (Art. 35)

| Trigger (EDPB/WP248 criteria, M) | Present? | Note |
|---|---|---|
| Evaluation or scoring | No | None |
| Automated decisions with legal effect | No | None |
| Systematic monitoring | Partly | Relay sees connection timing; no profiling |
| Sensitive data or highly personal | No for us | Content is opaque to us; credentials may contain such data, held on the phone |
| Large scale | No for the pilot (at most 2,000 users) | Re-screen before raising the cap |
| Matching or combining datasets | No | |
| Vulnerable subjects (children) | Risk managed | 18+ (A2); `children-and-age-policy.md` |
| Innovative technology | Yes | Decentralised identifiers, hardware attestation |
| Prevents exercising rights | Partly | We cannot identify users easily; Art. 11 and in-app deletion mitigate |

**Screening result (proposed):** a full DPIA is probably not required for a bounded pilot, since fewer than two strong criteria apply and content is opaque; document and re-screen before scale-up, EU/UK availability, or enabling rooms hosted by Tessero. Counsel to confirm.

## 3. Legitimate-interests note (security logs)

Purpose: detect abuse and faults. Necessity: the relay runs at warn level (deployed 2026-12-09): its normal logs hold no message content and no push tokens; warning and error entries can include identifiers such as connection or DID identifiers; the web server's error log (Caddy, shipped to the logging service, 14 days) can include IP addresses `[to verify: whether relay logs include IPs at any level]`. Balance: data is pseudonymous and short-lived; people can delete the account. `[Counsel to confirm.]`

## 4. Transfer impact

Data is processed in the United States (Amazon Web Services, US East (N. Virginia), `us-east-1`). The service is not directed at people in the EU or UK, so no EU or UK transfer mechanism (Data Privacy Framework, standard contractual clauses) is relied on, and Data Privacy Framework certification is not claimed. No transfer impact assessment is needed on that basis; revisit if the app is ever offered to people in the EU or UK.
