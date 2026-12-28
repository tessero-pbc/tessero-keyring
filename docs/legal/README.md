# Legal and privacy drafts

**DRAFT FOR COUNSEL REVIEW. Not legal advice.** Nothing here is published, adopted or in force. These files are drafts prepared from the research notes and the code so that a lawyer can review one coherent set. They were written by engineers, not lawyers.

**Status:** draft, 2026-12-03. **Plan:** [`docs/plans/privacy-compliance-plan.md`](../plans/privacy-compliance-plan.md) (its §7.1 is the step that adds these files). **Open items:** every file has a "Status / open items" header; the consolidated list is in [`counsel-review-checklist.md`](./counsel-review-checklist.md).

## Conventions in every file

- `[to verify]` marks a statement not confirmed in code or a primary source.
- Bracketed tokens such as `[date of publication]`, `[name]` or `[period]` are placeholders. Nothing was invented to fill them; a default is proposed with its reason where one exists. The publication date is December 9, 2026; the liability cap (US$100) and the transfer position (processing in the United States, no EU transfer mechanism) are decided.
- Decided figures: privacy contact privacy@tessero.network, abuse contact abuse@tessero.network, push tokens kept 30 days without activity, logs 14 days (relay and mailbox hosts), hosting on Amazon Web Services in US East (N. Virginia), pilot to December 31, 2027 unless extended (announced in the app or by an app update), at most 2,000 users, California law and Los Angeles County courts. These are commitments: check each against the deployed systems before publication.
- Facts about our systems cite a file and line in this repository at commit `01d5e6f0`, or the research notes ("R": `/srv/dev/scratch/2026-12-03-bam-privacy-compliance-research.md` and `2026-12-03-bam-privacy-gap-closure-plan.md`), or an upstream clone at a stated commit (gateway `e542a9d`, mailbox source v0.53.0 `f6ed815`).
- The operator is **Tessero PBC, Inc.**, a Delaware public benefit corporation headquartered in California. The minimum age of **18** (plan §5.2 A2) is an assumption for counsel to confirm.
- A statement describing a feature a later step builds carries a marker `[ships with step X]`. (Step C's and step D's markers were removed when they shipped; what still depends on the deployed gateway is marked `[to verify at publication]`.) Do not publish such a statement before that step has shipped.

## Index

| File | What it is | Used by |
|---|---|---|
| [`privacy-notice.md`](./privacy-notice.md) | Art. 13-style privacy notice | In-app "Privacy Notice" screen; store listings |
| [`terms-of-use.md`](./terms-of-use.md) | Terms for the demonstration app | In-app "Terms of Use" screen |
| [`demo-notice.md`](./demo-notice.md) | The short first-run text, ready for localization | In-app "Before you start" screen |
| [`data-map-and-retention.md`](./data-map-and-retention.md) | Every data field by system, with retention, legal basis and evidence | Notice, Art. 30 record, store forms |
| [`security-programme.md`](./security-programme.md) | Written information-security programme (COPPA 2025 and Art. 32) | Counsel; regulators on request |
| [`breach-runbook.md`](./breach-runbook.md) | 72-hour flow and a notification route when there are no accounts | Operators |
| [`law-enforcement-requests-policy.md`](./law-enforcement-requests-policy.md) | Request handling, what we can produce, a transparency page skeleton | Operators; public page |
| [`records-of-processing-and-dpia-screening.md`](./records-of-processing-and-dpia-screening.md) | Art. 30 record and a DPIA screening | Counsel; regulators on request |
| [`children-and-age-policy.md`](./children-and-age-policy.md) | COPPA, Art. 8 and UK Children's Code posture; under-13 deletion procedure | Terms, operators |
| [`store-and-distribution-posture.md`](./store-and-distribution-posture.md) | TestFlight and Play tracks, Apple 2.2, drafted store form answers | Store submissions |
| [`counsel-review-checklist.md`](./counsel-review-checklist.md) | The fifteen questions mapped to documents, and the weakest items needing primary-source checks | Counsel |
