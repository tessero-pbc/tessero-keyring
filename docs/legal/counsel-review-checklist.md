# Counsel review checklist

> **DRAFT FOR COUNSEL REVIEW. Not legal advice.**
> **Status / open items:** the fifteen questions come from research notes section 6 (R, 2026-12-03). The "Affects" column names the document and section a different answer would change. The research's legal survey ran only four searches; everything marked [M] there needs the primary text.
>
> **Decided by the owner (2026-12-09), no longer open:** Q3 legal bases (accepted as drafted in `privacy-notice.md` §6); Q5 EU/UK representative (none appointed; the app is not offered to or directed at people in the EU or UK); Q7 transfers (data is processed in the United States, no EU transfer mechanism is relied on, no DPF certification is claimed); Q14 liability cap (US$100 in total for all claims, `terms-of-use.md` §9). Still open: the other questions, in particular Q6 (DPO and DPIA), the governing-law wording, the age assumption and every `[to verify]` marker.

## 1. The fifteen questions

| # | Question | Affects |
|---|---|---|
| 1 | Controller, joint controller or processor status for the mediator when we run it versus a community, and for push-token storage? | `records-of-processing-and-dpia-screening.md` §1; `privacy-notice.md` §1; plan A7 |
| 2 | Are push tokens and DIDs in our hands data we must support rights requests for; can we rely on Art. 11 and 12(2)? | `privacy-notice.md` §9; `children-and-age-policy.md` §3 |
| 3 | Does the ePrivacy "strictly necessary" exemption cover push tokens, and does Art. 5(1) apply to us as an OTT service? | `privacy-notice.md` §4, §6; `data-map-and-retention.md` §4 |
| 4 | Is mere-conduit available given store-and-forward; does a hosted data room become hosting? | `terms-of-use.md` §5; `law-enforcement-requests-policy.md` §2 |
| 5 | Which of EU, UK and DSA representatives are required, and who acts? | `privacy-notice.md` §1; `breach-runbook.md` §4; plan D5 |
| 6 | DPIA and DPO needed at expected scale? | `records-of-processing-and-dpia-screening.md` §1, §2 |
| 7 | DPF versus SCCs while C-703/25 P is pending? | `privacy-notice.md` §8; `records-of-processing-and-dpia-screening.md` §4 |
| 8 | Does an app-store age signal create COPPA "actual knowledge"; what do TX, UT, LA require of a no-account developer? | `children-and-age-policy.md` §2; `store-and-distribution-posture.md` §4 |
| 9 | Which US state laws reach us at our size; does Washington MHMDA reach credential data? | `privacy-notice.md` (add US-state section); `store-and-distribution-posture.md` §1 |
| 10 | Law-enforcement policy: what we hold, notice policy, handling TOLA and IPA notices? | `law-enforcement-requests-policy.md` §2 to §3 |
| 11 | Can we geoblock China, India, Korea, Australia? | `store-and-distribution-posture.md` §1; plan A3 |
| 12 | Do VC and did:webvh logs count as immutable personal data under the EDPB blockchain guidelines? | `data-map-and-retention.md` §1; `privacy-notice.md` §3 |
| 13 | Attestation evidence shared with counterparties (platform, auth method, persistent key): personal data we must disclose, and does it need minimising? | `data-map-and-retention.md` §1; plan step F(f) |
| 14 | Liability caps, indemnities and insurance in the Terms for a no-account service. | `terms-of-use.md` §8 to §9 |
| 15 | Which entity is the controller (app text, URLs and repo org name different parties)? | All documents; plan A1 |

## 2. Weakest items needing primary-source checks (R §7)

Utah and Louisiana status; California AADC; KOSA; DUAA commencement; India and Australia timelines; EDPB blockchain guidelines; member-state Art. 8 age table; the SRB holding (C-413/23 P); Apple and Google policy text; Signal's actual message TTL, 120-day deletion, GDPR support article and EU representative; iOS backup exclusion beyond chat media; whether `reportProblem` sends to Loki when remote logging is off (answered in plan §2.1: `report()` ignores the opt-in).

## 3. Facts counsel should not assume

- The production mailbox's operator, host, logging and exact configuration are not in the repository (plan A4, Q1). The drafts assume v0.53.0 and the repo's `mailbox.toml`.
- Erasure operations were read in the v0.53.0 source (plan §2.2) but have not been run against production.
- `delivered_expiry_seconds = "0"` means the shortening is off, not that delivered mail is dropped.
- Account removal does not delete messages already queued for others, and the address can sign up again.

## 4. Decisions asked of Brendan (not counsel)

Delivered-mail expiry (D4), pilot gating (D6), token encryption at rest (D7), dormant-account period. Decided: EU/UK representatives (D5: none), token retention 30 days idle (D3), pilot end date December 31, 2027 and user cap 2,000 (A10).
