# Agent payments — approving community-card payments first, behind a developer switch

**Status:** Proposed. For Brendan's review: community cards first, on iPhone and Android, behind a developer switch, on top of the approver key that the pre-plan [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md) brings to Android; then, as P2, Tessero as the owner's Agent Pay app for a card at their own VTA (D3, settled 2026-12-20).
<!-- plan-format: tiers -->
<!-- plan-ui: yes -->
**Scope:** Tessero Keyring as a member's approval device for community-card payments on the VTI `payments` branch, behind a developer switch; then, as P2 (D3, settled), Tessero as the owner's app for a card held by their own VTA.
**Companions:** [`agent-payments-plan/`](./agent-payments-plan/) — review index in §11
**Parent / related:** [`agent-connect-plan.md`](./agent-connect-plan.md) (a person's own AI agent), [`push-notifications-plan.md`](./push-notifications-plan.md); depends on the pre-plan [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md) (open as [draft PR #54](https://github.com/tessero-pbc/tessero-keyring/pull/54), branch `feat/android-approver-key`, built and unit-tested and proven on two phones, not yet merged)

## Overview
<!-- plan-part: human -->

> **Human part: for people deciding and reviewing.** What this is, what a person
> sees, how we'll know it works, and what is needed from whom. It adds nothing: the
> numbered precision part below is authoritative, and if the two disagree, the
> precision part wins and this part is the bug.

The VTI `payments` branch lets a community hold a payment card that the members of
a group spend from the community's website. The website can't spend on its own:
each payment waits until the member approves it on a device of their own, and the
branch's guide names Keyring as that device. This plan builds that approval in
Tessero Keyring, on iPhone and Android alike, behind a developer switch, together
with the screen where a member adds this phone as their approval device. (An
approval device is a phone a member has told their community to trust to say yes to
their payments; nothing is ever paid from it.) Much of the machinery already exists
in Keyring, unwired: the module that reads a community's request, checks it, keeps
an approval key behind Face ID and has the member's agent sign the answer. This plan
connects it to payments and adds the screens. The approval key itself working on
Android as it does on an iPhone is a separate pre-plan, [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md),
built and unit-tested, open as [draft PR #54](https://github.com/tessero-pbc/tessero-keyring/pull/54) (branch `feat/android-approver-key`), with its guarantees proven on two physical Android phones (a Samsung Galaxy S20+ on Android 13 and a Galaxy S25+ on Android 17, both with StrongBox); it is not yet merged, and this plan assumes it has landed. A second use, Tessero as the
owner's app for a card held by their own VTA, comes after the community flow as P2,
behind the same switch, on the simulated rail; Brendan settled that on 2026-12-20 (D3).
Nothing in P0 or P1 waits on it. (§1, §2.2, §3.3, §3.7)

**Who this is for** (§1.1)

- Member: an adult in a group at a community that holds a card; pays on the community's website and approves on their phone, an iPhone or an Android phone. They may have only a phone, belong to several communities, lose a phone, change their Face ID or fingerprints, or meet a code they did not expect.
- Owner: holds a card at their own VTA and lets their AI agent pay with it, within limits they set (P2, claimed since D3, 2026-12-20; starts on the simulated rail).
- Tester: turns on the developer switch and runs the flow against a test community, with no real money.
- Not for: a community's governors. Their approvals do not come to this phone. Large text, a screen reader and the member's own language are a rule on every screen, not a persona.
- Stories: 38; 29 in P0, 5 in P1, 4 in P2.

```mermaid
flowchart LR
    A["Developer options:<br/>Agent payments on"] --> B["Community screen → Payments<br/>(or My Agent → Payments → Approval devices)"]
    B --> C["Add this phone<br/>at a community (Face ID or fingerprint)"]
    C --> D["On the community's website:<br/>Pay with this card"]
    D --> E["Website shows a code:<br/>scan it, or copy its link and paste it on this phone"]
    E --> F["Approve a payment:<br/>warning, card, group, seller, ceiling"]
    F -->|Approve, Face ID or fingerprint| G["Back on the website within 5 minutes:<br/>I approved it — continue"]
    G --> H["The community pays once"]
    F -->|Decline| I["Nothing is paid"]
    F -->|The community refuses it| J["A plain message:<br/>nothing was paid"]
```
The member's journey in P0, the same on iPhone and Android: switch on, add this phone once, then approve each payment the website asks about. The website, not the phone, finishes the payment. (§6.1)

![Keyring screens K1–K4: Approval devices; the empty list; the Remove this phone at Riverside FC confirm sheet; Which community?; Add this phone as an approval device at Riverside FC; the same with the Face ID prompt; This phone now approves your Riverside FC payments; five devices already; already a device](./agent-payments-plan/screens/c1-keyring-approval-devices.png)

Adding this phone as a payment approval device (K1–K4), in the Tessero theme, drawn on an iPhone. (§6.2)

![Keyring screens K5–K8: Approve a payment, up to 40.00 USD at sportshop.example with Club card visa 4242 for Under-10 coaches; the same with Face ID; Approved, go back to the website; Declined, nothing will be paid; code expired; phone not set up, with Add this phone; not a member of this community in Keyring](./agent-payments-plan/screens/c2-keyring-approve-a-payment.png)

Approving a payment from a scanned code (K5–K8). (§6.2)

![The community's member portal V1–V3: Cards your groups may spend with Pay with this card and Your approval devices; the pay form; the approve-on-your-phone panel with a QR code and I approved it, continue; Paid](./agent-payments-plan/screens/c3-portal.png)

The community's own website as the VTC's `admin-ui` code draws it today (V1–V3): the member's side. These are not Tessero screens; they show where the phone comes in. (§2.1)

![The community's operator console V4–V5: the Club card page with its limits, the Under-10 coaches group and its sellers, a payment waiting for a governor; and the Open to a group form](./agent-payments-plan/screens/c4-console.png)

The community's administrator console (V4–V5), also the VTC's code: how a card is opened to a group with its own limits and sellers, and where a payment outside them waits. (§2.1)

The mocks are PNG strips drawn by the UI-UX lane, not the plan kit's SVGs; the companion says why and how they were made, and a step regenerates them with the kit (§6.2). **The strips show the earlier words, and an iPhone only.** The screens are the same on Android, with the phone's own biometric named in the prompt. The frames marked "revised" or "not drawn" in §6.1 have their words but no new picture yet; §6.2 lists them. (§6.1, §6.2)

**Walk through it.** Flow A: 1. most members start when the website refuses a first payment and says to add a device "from your wallet app (Payments → Approval devices)" (A0); 2. they open the community's screen and its Payments section, or My Agent → Payments → Approval devices (K1b); 3. tap "Add this phone" (from My Agent they first pick the community, K2, unless they are in only one); 4. confirm with Face ID or a fingerprint (K3a, K3b); 5. see "This phone now approves your Riverside FC payments." (K4a). Flow B: 1. on the website they pay with the card and see a code (V1b, V2); 2. scan it, or, paying on the phone itself, press and hold "Open it in your wallet", copy the link and tap "Paste a payment link" in Keyring (B0, B0p); 3. see the payment with the shared-card warning first (K5a); 4. approve with Face ID or a fingerprint (K5b); 5. see "Approved. Go back to the website and press "I approved it — continue" within 5 minutes." (K6); 6. press it, and the community pays once (V3). A decline (K7), an expired code (K8a), a phone not set up (K8b), a non-member (K8c), a request that can't be confirmed as the community's, an unreachable community or agent, an agent that no longer accepts this phone, or a community that refuses the approval each end with nothing paid, and say how to get a new code. A phone that can't hold an approval key says why and offers another phone of the member's, or the VTI browser wallet on a computer (A0n); a phone whose Face ID or fingerprints changed says it stopped approving and adds itself again in one step (A1l); a lost phone is removed on the community's website, and from P1 in the app (Flow C, Flow F). Flow D (P2, an Owner): 1. the owner's agent asks to pay at a seller and the owner's own VTA sends a request; 2. the phone shows the seller, amount and card (D1); 3. approve with Face ID or a fingerprint (D2); 4. see "Approved. Your agent can pay this now." (D3), or decline and see "Declined. Nothing was paid." (D3d). It runs on the simulated rail; a Link card is not claimed. (§6.1)

The phone never holds a card number, never pays and never signs a payment: it signs an approval of one exact payment, which the community spends once. The member's own agent (VTA) signs the answer as the member; the phone's approval key, kept behind its biometric on both platforms, signs only the approval statement. The community decides who may spend, and its VTA decides how much and where. (§3, §9)

**What the phone approval does not protect against.** It stops a stolen website login from spending. It does not stop a compromised member's VTA: that VTA holds the member's signing keys, so it can pay directly with no approval, and by our reading of the upstream code it can also enrol an approval device of its own and approve with it. This is untested, and accepted by Alberto and Brendan on 2026-12-21. (§9)

<details><summary>How it works underneath</summary>

```mermaid
sequenceDiagram
    participant B as Member's browser
    participant K as Tessero Keyring
    participant A as Member's VTA
    participant C as Community (VTC)
    participant W as Community's VTA
    participant S as Seller
    B->>C: payments/community/pay, with maxAmount
    C-->>B: refused: step-up request + hand-off handle
    B-->>K: the member scans the code, or pastes its link
    K->>C: auth/step-up/requests/show (handle), from a fresh did:key
    C-->>K: approve-request 0.5 (bound to the payment, signed by the community) + the payment
    Note over K: verifies the community's proof; checks this phone is offered; shows warning, card, group, seller, ceiling; Face ID or fingerprint opens the approval key
    K->>A: vault/sign-trust-task: sign the approve-response as the member
    A-->>K: signed for assertionMethod; Keyring checks the proof
    K->>C: approve-response 0.7, with the approval key's statement
    C-->>K: recorded (for 5 minutes), or a refusal code
    B->>C: the same pay request again
    C->>W: payments/pay under the group's mandate
    W->>S: quote, then pay with a one-time token
    W-->>C: paid
    C-->>B: paid
```
One payment from the website. Keyring's part is the scan to "recorded"; only the community's VTA and the seller handle the payment token. (§3.2–§3.6)

</details>

**How we'll know it works**

| Claim | Proved by | Runs where | Status |
|---|---|---|---|
| A member enrols this phone and approves a website payment, which pays once, on an iPhone and on an Android phone | the community-pay lab case, then one physical iPhone and one physical Android phone | the repo's VTC lab stack, then the phones | not run |
| Only the member's current Face ID or fingerprints open the approval key; a passcode or PIN alone does not; a changed set ends it | the pre-plan [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md)'s tests and physical-phone cases (emulators can't prove it) | the pre-plan's | Android: proven on two phones (S20+ on Android 13, S25+ on Android 17, both Samsung, both StrongBox); a TEE-only phone, a Pixel and the iPhone half not yet run |
| A phone whose key ended says so and adds itself again; a device that can't hold a key shows its routes | unit tests on the payments screens, then the physical-phone case on both platforms | jest, phones | not written |
| A request that is expired, not signed by the community, for another community, not offering this phone, or bound to a different payment is refused, and nothing is sent | the existing reader's tests (`vtcApproverShown.test.ts`), extended with a payment | jest, `packages/core` | partly written (the reader's) |
| The approval is accepted by the community's own verifier, signed with the right kind of key | the existing signer's tests, the lab confirmation (7.8), and test vectors from upstream (VTI-Q82) | jest, lab | partly written (the signer's) |
| A link copied on the phone opens the approval with no scan | a unit test and the lab case on both phones | jest, phones | not written |
| A payment link that opens Keyring directly is refused, nothing is sent, and the code still works when scanned or pasted | a unit test with scan and paste as controls, then the lab case on both phones | jest, phones | not written |
| Amounts show in the currency's own decimals (JPY 0, USD 2, KWD 3) | unit test on the amount formatter | jest | not written |
| Every refusal the community can give shows its own words and sends nothing more | a lab case for the refusal codes, and unit tests | lab, jest | not written |
| With the switch off, nothing new appears and a step-up code gets today's answer | unit test on the switch | jest | not written |
| An owner approves their agent's payment with their own card (P2), and the agent's repeated payment then pays, on the simulated rail | the own-card lab case with a `vta-mcp` agent | the repo's lab stack | not run |

**Where it stands:** proposed, with no decision open: on 2026-12-20 Brendan settled D3 (the own-card app is P2, behind the same switch, on the simulated rail), D4 (the type address is enough, no `kind` hint) and D5 (accept upstream's test community). The VTI `payments` branch is a draft that Affinidi keeps off `main`, its task addresses are provisional, and no money moves (test mode or a simulated seller only). The plan was written against upstream commit `f3c303394`, re-checked at `007dd875e`, and again on 2026-12-21 at the tip `f704f2489`, where the payment and approval code it cites is unchanged; the approval protocol P0 uses is unchanged between them (companions 2026-12-18-bam and 2026-12-18-bam-3). Keyring's existing approver module settles which key signs what. P0's run on an Android phone waits on the pre-plan [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md), built and proven on two Samsung Android phones (Android 13 and 17), open as [draft PR #54](https://github.com/tessero-pbc/tessero-keyring/pull/54) but not yet merged; if it has not landed, P0 is iPhone-only, a fallback Brendan does not want. The website's link host, `link.trustoverip.org`, has no DNS record, so tapping the link opens nothing on either platform; and Keyring refuses a payment link that opens it directly anyway, so scanning the code or pasting the link are the routes (VTI-Q87 asks for a Copy link control). P0 is built for the approval upstream accepts from the member identities Keyring has today; upstream `main` has since added a second approval version for identities that separate keys by role, which `payments` does not serve yet (this plan's §3.2). (this plan's §1, §2.1, §3.8, §7.0 and §10)

**Open decisions**

| Question | Recommendation | Who decides | By when, or what it blocks |
|---|---|---|---|
| D1. Which key signs as the member's identity at the community? | **Settled by the existing code**, no decision needed: the member's VTA signs every member document through `vault/sign-trust-task` and the phone checks the proof (`identitySignature.ts`); the approval is signed for `assertionMethod`. 7.8 only confirms it on the lab | none (kept for its id) | nothing |

No decision is open: D1 and D2 are closed, and D3, D4 and D5 were settled on 2026-12-20 (next table).

**Decisions made**

| Decision | Who | When | Why |
|---|---|---|---|
| Every part of this ships behind a developer switch, off by default | Alberto | 2026-12-18 | the branch is a draft and liability for a shared card is unsettled |
| The community-card flow comes first; the own-card app is the P2 option | Alberto | 2026-12-18 | the branch's guide already names Keyring as the member's device, and the community flow is the smaller, self-contained piece |
| The personas are Member, Owner and Tester; a community governor is not a persona, and accessibility is a rule | Brendan | 2026-12-18 | governors' approvals never reach this phone; the Tester is who turns the switch on |
| D3. Tessero Keyring is also the Owner's Agent Pay app for a card at their own VTA: P2, after the community flow, behind the same developer switch, starting on the simulated rail. The Owner persona is claimed (US-15, US-16, Flow D, step 7.7). A Link card is not claimed: it needs a second approval in Link itself | Brendan | 2026-12-20 | one app for both of a person's roles, and the design and mocks exist and hold at the tip. The cost is a larger app (14 screens) that duplicates what an operator can do from `pnm`. Same-tier fallback if wrong: 7.7 is dropped from P2 with nothing else changed (P0 and P1 never depend on it), the Owner persona returns to "not claimed", and an owner approves from `pnm` |
| D4. Upstream's question on a `kind` hint on a payment step-up (VTI-Q80): the operation's type address is enough; no hint is asked for. VTI-Q80 stays recorded, not filed | Brendan | 2026-12-20 | it is upstream's own baseline for P0, and a hint can be asked for later. Same-tier fallback if wrong: ask for the hint then; 7.4 matches the family by one constant either way |
| D5. Accept upstream's offer of a test community with a simulated seller (VTI-Q83) | Brendan | 2026-12-20 | free to take, and it exercises the seller side we do not own. Our own lab case still runs first. Same-tier fallback if wrong or unavailable: the repo's VTC lab stack, as 7.5 already plans |
| Seeing whether a payment was paid (US-22) is P1; a history and a waiting notice (US-28, US-29) stay as stated assumptions in P2; large text, a screen reader and every shipped language (US-30) are P1, with the rule and its first checks from P0 | Brendan | 2026-12-18 | no source asks for them yet; each has a same-tier fallback (§1.1) |
| Android and iPhone parity: every Member story works the same on both from P0 | Brendan | 2026-12-18 | "Need Android and iPhone parity." |
| The approval key's parity is a pre-plan of its own, [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md), built and unit-tested, open as [draft PR #54](https://github.com/tessero-pbc/tessero-keyring/pull/54) and proven on two Android phones (2026-12-20), not yet merged; this plan assumes it has landed, and keeps step 7.9 only as "moved" | Brendan | 2026-12-18 | the key is a workstream of its own, done now |
| Community cards first; the own-card app (step 7.7, P2) waits until P0 and P1 are done | Alberto, Brendan agreeing | 2026-12-21 | the community flow is what is being built now |
| The trust boundary is accepted: the member's VTA can pay without the phone. The phone approval stops a stolen website login, not a compromised VTA (§9) | Alberto ("yes acceptable, phone only"), Brendan agreeing on condition that §9 states it fully | 2026-12-21 | the member's VTA already holds the keys the member signs with |
| The first phase is built for level-1 members: the approval version and its proof purpose sit behind one interface (§3.2) | Alberto, Brendan agreeing | 2026-12-21 | upstream `main` now has a second approval version that `payments` does not serve and Keyring cannot yet have signed |
| A payment link that opens Keyring directly is refused; a step-up is approved only from a scan or a paste (§3.8) | Alberto, Brendan agreeing on condition that the refusal and its test are written in | 2026-12-21 | a link handed over by the system can come from any page, message or app |
| Alberto sends the questions to the upstream payments lead; Brendan gets copies (§10) | Alberto, Brendan agreeing | 2026-12-21 | one voice upstream |
| D2, closed: Android holds the approval key in native code in `packages/react-native-attestation`; a strong biometric and a screen lock on both platforms; tablets admitted when capable | Brendan | 2026-12-18 | the iPhone's guarantees, with code Keyring already maintains; react-native-keychain on Android opens the key with the PIN |
| A device that can't hold a key offers routes, not a dead end: another phone of the member's, or the VTI browser wallet on a computer | Brendan | 2026-12-18 | both are real at the tip (§3.3) |

**Not doing:** paying from the phone, holding any card data, the community's own website or console (they are the VTC's), administrators approving "waiting for a governor" payments on the phone, real money, opening Keyring from a payment link: such a link is refused, and a payment is approved only from a scan or a paste. (§1, §3.8)

---

<!-- plan-part: precision -->

> **Precision part: for implementers and agents.** Complete, exact and normative:
> implement from this part. Sections are numbered, and a bare `§n` means this
> plan's section n.

## 1. Scope, non-goals and baseline

**In scope (P0, P1).** Tessero Keyring as a member's payment approval device at a
community (VTC) that holds a payment card: a developer switch; enrolling, listing and
removing payment approvers (`payments/community/approvers/*`), on iPhone and Android
alike; reading a community's
operation-bound step-up from a `step-up` trigger link (a scan, or the link pasted on
the same phone), checking it, showing the payment, and answering it with
`auth/step-up/approve-response/0.7`; and, in P1, reading where the payment then
stands (`payments/community/status/0.1`).

**The P2 own-card app (D3, settled 2026-12-20).** Tessero Keyring as the owner's app for a card held by
the owner's own VTA: approving an agent's payment (`payment.authorize`), limits,
budgets, freezing and history. Its design and mocks exist from the same research
(companion, part 3); this plan schedules its first step, 7.7, as P2, behind the same
developer switch, on the simulated rail. P0 and P1 never depend on it.

**Not in scope.**

- Paying from the phone. A member may pay from their own agent with
  `payments/community/pay` signed by their DID, which needs no step-up; Keyring does
  not offer it.
- Card data of any kind. No schema has a field for a card number, and the phone
  shows a card only by label, brand and last four.
- The community's website and console. They are the VTC's `admin-ui`; V1–V5 show
  them for context only.
- An administrator approving a payment that waits for a governor. The console does
  it with a passkey today. A payment approver never answers an administrative
  step-up (`approvers/revoke/0.1`, Abstract: it "never answers an administrative
  act"), so a community governor is not a persona of this plan.
- An approver an administrator invited a member to enrol (`attest/0.1`). It still
  works upstream (§5), and `enrolFlow.ts` enrols one for the administrators' approver,
  but the payments screens do not offer it; K8b is decided from the request's own
  list of offered approvers (§3.5).
- A card several administrators of the owner's own VTA govern (a community
  instrument at a VTA). On such a card a waiting payment goes to every
  administrator; a phone may receive one, and showing it is left to the P2 option.
- Real money. Every test uses Stripe test mode or the simulated rail.
- Minors. Keyring is an 18+ app, so there is no minor persona.

**What this plan does not claim.** It does not claim that the approver key is held in
phone hardware (the community's rules rule that out, §3.3; the platform's hardware
holds only the lock around it, on iPhone and Android alike), nor that the phone
approval protects against a compromised VTA (§9), nor that a payment link opens
Keyring (it is refused, §3.8), nor that the VTI
`payments` branch is stable (it changes daily and says its drafts may change without
a version bump). It does not claim the Stripe Link rail, which upstream marks "Not
run against Link" (`vta-payments/src/link.rs@007dd875e:1-31`); the P2 option has
been read against it and `payments/instruments/authorize/0.1` (§3.7).
It does not build the approver key on Android: that is the pre-plan
[`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md), which this plan depends on (this plan's §2.2, this plan's §3.3, 7.9).

**Baseline.**

| What | Where | Commit |
|---|---|---|
| Tessero Keyring | `tessero-pbc/tessero-keyring`, `release/tessero` | `70b905e7e` (2026-12-18) |
| Tessero Keyring, re-checked at | the same branch | `4cfc25c60` (2026-12-18): no change under the paths §2.2 cites |
| Tessero Keyring, re-checked for the 2026-12-21 review | the same branch | `e54f9d96e` (2026-12-21): under `vtcApprover/` only `screens/copy.ts` changed (the app's name now comes from the brand pack, `brand.identity.appName`); `triggerLink.ts` and `vtiLinks.ts` are unchanged |
| react-native-keychain | the locked version, `yarn.lock` on `release/tessero` | 10.0.0 (read in `node_modules`) |
| VTI with payments, the plan written at | `OpenVTC/verifiable-trust-infrastructure`, branch `payments` | `f3c303394` (2026-12-18), 63 commits ahead of `main` by GitHub's compare, no pull request |
| VTI with payments, re-checked at | the same branch | `007dd875e` (2026-12-18): 62 commits after `f3c303394`; 68 ahead and 2 behind `main` by GitHub's compare, recomputed 2026-12-18; still the branch tip by `gh api …/branches/payments` at the third pass (companion 2026-12-18-bam-3), and not merged into `main` (`938536080`) |
| VTI, re-checked for the 2026-12-21 review | branches `payments` and `main` | `payments` at `f704f2489` (2026-12-20): the P0 files cited here (`payment_tasks.rs`, `payment_approvers.rs`, `step_up_response_tasks.rs`, `bound_step_up.rs`, `acl/approver.rs`, `vta/…/sign_trust_task.rs`, `vti-specs-payments`) are unchanged since `007dd875e`. `main` at `a4da97a59` (2026-12-21), for the second approval version (§3.2) |
| Mock theme | `release/tessero` | `9228f28ad` (2026-12-16) |
| The approver key on Android and iPhone | the pre-plan [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md), branch `feat/android-approver-key` | built and unit-tested; open as [draft PR #54](https://github.com/tessero-pbc/tessero-keyring/pull/54) (branch `feat/android-approver-key`, tip `ae7051fc2`, 2026-12-20); proven on two physical Android phones, a Samsung Galaxy S20+ (SM-G986U1), Android 13, and a Samsung Galaxy S25+ (SM-S936U), Android 17, each with the key sealed in StrongBox (companion [2026-12-20-bam](./agent-payments-plan/2026-12-20-bam.md)); not yet merged, so not on `release/tessero` (needs the merge of [PR #54](https://github.com/tessero-pbc/tessero-keyring/pull/54)); this plan assumes it has landed (this plan's §3.3) |
| VTI browser wallet (`vta-browser-plugin`) | `OpenVTC/vta-browser-plugin`, `main` and branch `payments` | `3045647` (2026-12-13) and `d964b7c` (2026-12-18): read for the A0n routes (§3.3) |
| trust-tasks-rs | `trustoverip/dtgwg-trust-tasks-tf`, tags | `trust-tasks-rs-v0.47.0` and `v0.48.1`: `TypeUri` read in both (§3.5) |

Between the two upstream commits the specifications and code this plan's P0 uses
(`payments/community/approvers/*`, `pay`, `mine`, `payment_approvers.rs`,
`bound_step_up.rs`, the hand-off) are unchanged in behaviour; what changed is listed
in the companion 2026-12-18-bam (§1 there) and touches this plan only at the P2
option and at the key rules of §3.2. A clone's own `origin/main` can be stale: the
counts above are GitHub's, not a local `git rev-list`.

### 1.1 User stories

**Personas:** Member: an adult in a group at a community that holds a card; pays on the community's website and approves on their phone, an iPhone or an Android phone; may have only a phone, several communities, a lost phone, a phone whose Face ID or fingerprints changed, or a code they did not expect (Keyring is an 18+ app) · Owner: holds a card at their own VTA and lets their AI agent pay with it within limits they set (P2, claimed since D3, 2026-12-20) · Tester: turns on the developer switch and runs the flow with a test community and no real money. **Not for:** a community's governors, whose approvals never reach this phone (an approver here "never answers an administrative act"). **Rule on every screen, not a persona:** large text, a screen reader and the member's own language (§6.2). **Parity:** every Member story holds on an iPhone and on an Android phone alike, with the same screens and words; only the name of the phone's own biometric differs (§6.2, "Platform words"). Brendan's requirement: "Need Android and iPhone parity."

**Basis.** Each story is grounded in a source or is an assumption: US-1 to US-14, US-17 to US-27 and US-31 to US-37 rest on the plan, the 17 Dec Keyring ask, the 18 Dec status update, the upstream tip or Keyring's own code (the companions 2026-12-18-bam and 2026-12-18-bam-2 list the basis for each); US-28 and US-29 are assumptions, each with a same-tier fallback in its row.

| Story id | Persona | Story | Tier | Acceptance | Flow | Step / test |
|---|---|---|---|---|---|---|
| US-1 | Tester | As a Tester, I want to turn agent payments on in Developer options, so that I can try them before they are released | P0 | With the switch on, My Agent shows a Payments row and a community screen shows a Payments section; with it off, nothing new shows | E | 7.1, `agentPaymentsSwitch.test.ts` |
| US-2 | Member | As a Member, I want to add this phone as my approval device at a community without asking an administrator, so that I can pay from its website the same day | P0 | K4a shows "This phone now approves your Riverside FC payments." and the website lists the device under "Your approval devices" | A | 7.3, `paymentEnrol.test.ts`, lab case |
| US-3 | Member | As a Member, I want to approve on my phone a payment I started on the website, so that a stolen browser login cannot spend | P0 | After Approve and the phone's biometric, K6 says to press "I approved it — continue" within 5 minutes, and pressing it pays once | B | 7.5, `vtcApproverFlow.test.ts`, lab case |
| US-4 | Member | As a Member, I want to see the community, card, group, seller and the most I will pay, in the currency's own decimals (JPY none, USD two, KWD three), so that I approve what will really be paid | P0 | K5a names all five, and the amount has the currency's own number of decimals, from the payment the community returned | B3 | 7.5, `ApprovePayment.test.tsx`, `currencyDecimals.test.ts` |
| US-5 | Member | As a Member, I want to decline a payment I did not start, or simply walk away, so that I know nothing is paid | P0 | K7 "Declined. Nothing will be paid." on Decline, and leaving the screen sends nothing | B3d | 7.5, `ApprovePayment.test.tsx` |
| US-6 | Member | As a Member, I want to see how long the request has left and be told when it has expired, so that I get a new code in time | P0 | K5a shows the time left from the request's own expiry; K8a, and nothing sent, when it has run out (also while K5a is open) | B2x, B3 | 7.4 and 7.5, `vtcApproverShown.test.ts`, `ApprovePayment.test.tsx` |
| US-7 | Member | As a Member scanning on a phone that is not set up, though another of my devices is, I want to add this phone or be pointed to the one I added, so that I can still pay | P0 | K8b offers "Add this phone" and says I can approve on the phone I added; after adding, A5 says to press "I approved it — continue" on the website for a new code | B2n, A5 | 7.3 and 7.4, `paymentStepUp.test.ts`, `paymentEnrol.test.ts` |
| US-8 | Member | As a Member, I want a code from a community I am not in to be refused, so that nothing is sent to a stranger | P0 | K8c, and nothing is sent | B2m | 7.4, `paymentStepUp.test.ts` |
| US-9 | Member | As a Member with five devices already, I want to be told to remove one and where, so that I can add this phone | P0 | K4b says to remove one on the community's website under "Your approval devices" (from P1, also in Flow F) | A4b, F | 7.3, `paymentEnrol.test.ts` |
| US-10 | Member | As a Member whose phone is already a device there, I want to be told so before anything is asked, so that I do not add it twice | P0 | K4c, found on the phone before enrolment starts | A4c | 7.3, `paymentEnrol.test.ts` |
| US-11 | Member | As a Member whose agent cannot be reached, I want to be told and to try again, so that a failure is not silent | P0 | A3e or B3e shows that the agent was not reached, and nothing was sent | A3e, B3e | 7.3 and 7.5, `vtcApproverIdentity.test.ts` |
| US-12 | Member | As a Member, I want a request bound to a different payment than the one shown to be refused, so that what I approve is what is paid | P0 | The phone refuses and sends nothing when the recomputed binding does not match | B2b | 7.4, `vtcApproverShown.test.ts` |
| US-13 | Member | As a Member who lost a phone, I want to stop it approving, so that whoever has it cannot approve my payments | P0 | The Payments section says "Lost a phone? Remove it on Riverside FC's website, under "Your approval devices"." (P0); from P1, Flow F removes it in the app. Flow C removes the phone in hand | C0, C, F | 7.1 and 7.3, `ApprovalDevices.test.tsx`; 7.6 for Flow F |
| US-14 | Member | As a Member paying on the phone itself, I want to open the website's code in Keyring with no second device, so that a phone is all I need | P0 | On the website I press and hold "Open it in your wallet", copy the link, and in Keyring tap "Paste a payment link": K5a opens with no scan. A link that opens Keyring directly is refused (US-38) | B0, B0p | 7.1 and 7.4, `paymentStepUp.test.ts`, lab case on both phones |
| US-15 | Owner | As an Owner, I want to approve my agent's payment with my own card with my phone's biometric, so that nothing is paid that I did not expect | P2 | D3 "Approved. Your agent can pay this now." after the biometric | D | 7.7, the own-card lab case with a `vta-mcp` agent |
| US-16 | Owner | As an Owner, I want to set limits and budgets and freeze my card, so that my agent spends only within them | P2 | Companion part 3, P-7 to P-12 | D | 7.7 (stage 2, companion part 3). **Assumption:** scheduled with 7.7 at the start of P2; fallback, same tier: the owner sets limits from `pnm` |
| US-17 | Member | As a Member adding a phone, I want to see which community I am adding it for, so that I approve for the right one | P0 | K2 is skipped when I am in one community or start from that community's screen, and K3a names the community | A2, A3 | 7.3, `ApprovalDevices.test.tsx` |
| US-18 | Member | As a Member adding a phone, I want to be told in plain words what an approval device can and cannot do, so that I know nothing is paid from my phone | P0 | K3a says what an approval device is and that nothing is ever paid from this phone | A3 | 7.3, `ApprovalDevices.test.tsx` |
| US-19 | Member | As a Member, I want to know the request really comes from my community, so that a fake code cannot fool me | P0 | A request whose community proof (for `authentication`) does not verify shows B2v and sends nothing | B2v | 7.4, `vtcApproverShown.test.ts` |
| US-20 | Member | As a Member, I want to see the shared-card liability warning first, in words I can act on, so that I know the risk before I approve | P0 | The warning is the first item on K5a and is also on K3a | B3, A3 | 7.5, `ApprovePayment.test.tsx` |
| US-21 | Member | As a Member whose approval the community refuses (expired, this phone removed on the website meanwhile, invalid), I want to be told which and what to do, so that I am not left guessing | P0 | B3r shows its own words for each refusal and says nothing was paid | B3r | 7.5, `ApprovePayment.test.tsx`, the refusal-codes lab case |
| US-22 | Member | As a Member after approving, I want to see whether it was paid, so that I need not go and check | P1 | K6 changes to "Paid." or "Not paid." from the community's status; in P0 the instruction to go back to the website stands | B4w, B4p, B4n | 7.6, `paymentStatus.test.ts` |
| US-23 | Member | As a Member who scans again after the app was closed, I want to be told why the code no longer works, so that I get a new one | P1 | B2r "This code was already opened. Go back to the website and press "I approved it — continue" to get a new code." | B2r | 7.6, `paymentStepUp.test.ts` |
| US-24 | Member | As a Member paying a seller that is a DID rather than a web address, I want to see the seller's identity, so that I know who is paid | P1 | K5a shows the seller's name when the target is a seller DID, and its web address otherwise | B3 | 7.6, `ApprovePayment.test.tsx` |
| US-25 | Member | As a Member whose community cannot be reached, I want to be told it is the community and not my agent, so that I try the right thing | P0 | A3g or B3g names the community, and nothing was sent | A3g, B3g | 7.3 and 7.5, `paymentEnrol.test.ts`, `ApprovePayment.test.tsx` |
| US-26 | Member | As a Member with no session at my VTA, I want to be told to reconnect, so that I know why nothing happens | P0 | A3h or B3h says the agent didn't answer and offers My Agent's "Try again", and nothing was sent | A3h, B3h | 7.3 and 7.5, `vtcApproverIdentity.test.ts` |
| US-27 | Member | As a Member, I want to see which phones can approve at a community and remove one that is not this phone, so that I know where my approvals can come from | P1 | F1 lists this community's phones and F2 removes another one | F | 7.6, `ApprovalDevices.test.tsx` |
| US-28 | Member | As a Member, I want to see what I approved and when, so that I can spot something I did not do | P2 | G1 lists each approval with community, seller, ceiling and time. **Assumption:** no source asks for it; fallback: the community's own website lists payments | G1 | not claimed, because it is an assumption with no source and no step |
| US-29 | Member | As a Member, I want to be told when a payment is waiting, without scanning, so that I need not watch the website | P2 | G2 shows a notice "A payment at Riverside FC is waiting for your approval." **Assumption:** the community has no way to wake the phone (VTI-Q88) and the push plan's wake-ups come from the member's own agent; fallback: scan or paste as today | G2 | not claimed, because it waits on VTI-Q88 and the push plan |
| US-30 | Member | As a Member, I want to use large text, a screen reader and my own language, so that I can approve without help | P1 | At the largest system text size and with a screen reader, every K screen reads and works, in each language the app ships. From P0 every string is in the translation files (the app's convention) and the K5 screen passes the accessibility checks of 7.5 | A, B, C, F | 7.5 (P0 checks) and 7.6, `paymentsAccessibility.test.tsx` |
| US-31 | Member | As a Member with an Android phone, I want to add it and approve with my fingerprint or face, so that I am not left out because of the phone I own | P0 | On an Android phone with a strong biometric set up, Flows A and B work with the same screens and words as on an iPhone; the system prompt names the fingerprint or face. The key's own behaviour on Android is the pre-plan [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md)'s (7.9, moved); this story is what the member sees | A, B | 7.3 and 7.5, `ApprovalDevices.test.tsx`, `ApprovePayment.test.tsx`, lab case on a physical Android phone |
| US-32 | Member | As a Member with an iPhone, I want to approve with Face ID or Touch ID, so that only I can approve | P0 | On an iPhone, Flows A and B work and each approval asks for Face ID or Touch ID; a passcode alone does not approve. The key's behaviour is as built (`approverKey.ts`), kept by the pre-plan | A, B | 7.3 and 7.5, `vtcApproverKey.test.ts`, lab case on a physical iPhone |
| US-33 | Member | As a Member whose device can't hold an approval key (no strong biometric or no screen lock set up, or a device that can't keep the key safely), I want to be told why and what to do, so that I am not stuck | P0 | A0n says which, and offers the routes that really exist (this plan's §3.3): set up a biometric in Settings; add another phone of mine at the community; or add the VTI browser wallet on a computer at the community's website ("Add this browser's wallet"). Nothing is sent. Whether a device can hold the key (`notAvailable`) is the pre-plan's rule | A0n | 7.3, `ApprovalDevices.test.tsx` |
| US-34 | Member | As a Member whose Face ID or fingerprints changed, I want to be told this phone stopped approving and to add it again in one step, so that I can keep paying | P0 | The Payments section and a scan show "This phone stopped approving your Riverside FC payments on 18 Dec, because the Face ID or fingerprints on it changed. Add it again." and "Add this phone again" removes the old device at the community and adds a new one. That a change ends the key (`lost`) is the pre-plan's guarantee on both platforms | A1l, B2l | 7.3, `paymentEnrol.test.ts`, lab case on both phones |
| US-35 | Member | As a Member paying for the first time, when the website tells me to add a device "from your wallet app (Payments → Approval devices)", I want to find exactly that in Keyring, so that my first payment is not a dead end | P0 | My Agent → Payments opens "Approval devices", and the community's screen has a Payments section, each leading to Flow A | A0, A | 7.1 and 7.3, `ApprovalDevices.test.tsx` |
| US-36 | Member | As a Member removed from the group or the community while a payment waits, I want to be told nothing was paid, so that I am not misled | P0 | Removed from the community: the community refuses the approval with `approverNotBound` and the phone shows B3r "can't approve" (§3.6). Removed from the group only: the approval is recorded and the phone shows K6, the website's re-sent payment is refused, and nothing is paid; from P1 the status read stays B4w and ends at B4 | B3r, B4, B4w | 7.5, `ApprovePayment.test.tsx`, lab case |
| US-37 | Member | As a Member whose agent no longer accepts this phone, I want to be told plainly, so that I reconnect it instead of retrying | P0 | A3a or B3a "Your agent no longer accepts this phone. Nothing was sent. Reconnect this phone to your agent in My Agent." | A3a, B3a | 7.3 and 7.5, `vtcApproverIdentity.test.ts`, `vtcApproverHolds.test.ts` |
| US-38 | Member | As a Member whose phone was handed a payment link by another app or page, I want Keyring to refuse it and say what to do, so that a payment only starts from something I chose to scan or paste | P0 | A `step-up` link opened by the system shows B0x, nothing is sent and the code is not spent: scanning or pasting it still works | B0x | 7.4, `paymentStepUp.test.ts`, `paymentDeepLink.test.tsx` |

A second device for the same member is a state the community handles (up to five
devices, each approving on its own), so US-7, US-9 and US-27 are its stories. A
payment that waits for a governor is the console's, not the phone's: the phone's
part ends at K6 either way, or, from P1, at the status shown in B4p or B4n. Most
members meet the website's refusal first (US-35): the community makes a hand-off
code only for a member who already holds an approver
(`vtc-service/src/acl/bound_step_up.rs@007dd875e:709-713`, "A hand-off only where
the subject's own wallet can answer"), so a scan of a step-up code by a phone that
is not set up (K8b) happens only for a member with another device already.

## 2. Current state

### 2.1 Upstream (VTI `payments`; read at `f3c303394`, re-checked at `007dd875e`)

- **Community cards.** A VTC built with the `payments` feature holds cards at its
  own VTA, with the VTC's DID as the single owner. Administrators holding
  `vtc.payments.manage` open a card to a group with that group's limits, sellers
  (`only` a list, or `anyVerified`) and end date; each opening is one open mandate
  at the VTA. A payment over the group's limits is refused (`overBudget`); one the
  group's mandate does not cover waits for one governor
  (`docs/03-vtc/payments.md`, "How it fits together", "Governing a card").
- **Paying from the member portal.** The portal's sign-in key may send
  `payments/community/pay` only with `maxAmount` and the member's own
  operation-bound step-up; the device that answers is "Your wallet app (Keyring, or
  the browser wallet)" (`docs/03-vtc/payments.md`, "Paying as a member"; rule 5 of
  `community/pay/0.1`, quoted in §4).
- **The hand-off.** The portal shows the `step-up` trigger link
  (`vtc-service/admin-ui/src/components/StepUpHandoff.tsx`, VTI-LNK-125 to 131);
  a wallet reads the request with `auth/step-up/requests/show/0.1`. The handle
  answers once: `take_handoff` gives the step-up to the first read of a live handle
  and `None` to every later one (`vtc-service`, `bound_step_up.rs`).
- **Payment approvers.** Members enrol and remove their own devices with
  `payments/community/approvers/{enrol/start,enrol/finish,list,revoke}/0.1`, signed
  with their own DID; at most five; a removed approver is never bound again
  (`vti-specs-payments/specs/payments/community/approvers/`). The approver's key is
  "an Ed25519 did:key" (`common.schema.json`, `PaymentApproverDid`, pattern
  `^did:key:z6Mk…`). `revoke` is signed as the member and names any live approver
  of the member's own by DID (`vtc-service/src/payment_approvers.rs`, `revoke`: the
  record must be payments-only, of this subject and live); it is not restricted to
  the approver that signs.
- **Reading a payment.** `payments/community/status/0.1` is a member-readable task
  (`vti-specs-payments/specs/payments/community/status/0.1/spec.md`): the member
  asks with the card's `cardId` and the payment's `reference`, and the answer
  carries `payment.state` (§3.6).
- **An invited approver.** "A step-up approver or passkey an administrator invited
  you to enrol approves your payments too" (`docs/03-vtc/payments.md`).
  `payment_factors_of` starts from the member's step-up factors and adds the payment
  approvers (`acl/bound_step_up.rs@007dd875e:576-588`). An invited approver is not in
  `payments/community/approvers/list` and cannot be removed by
  `approvers/revoke` (both keep `payments_only` records only, `acl/approver.rs:219-224`,
  `payment_approvers.rs:257-275`); it is listed and removed with
  `auth/step-up/approver/{list,revoke}`, by the member or an administrator over the
  member (`trust_tasks/step_up_approver_tasks.rs:23-28`). That `revoke` checks only
  the subject, so an administrator who knows a payment approver's DID can remove it
  there too (`step_up_approver.rs:1156-1170`), although the payments spec says "no
  administrator is involved" (VTI-Q89).
- **Other devices that approve.** Up to five payment approvers per member
  (`acl/approver.rs:63`, `MAX_PER_SUBJECT`). The website offers "Add this browser's
  wallet" when the VTI browser wallet is present (`members/Payments.tsx@007dd875e:238`):
  the plugin's branch `payments` (`d964b7c`, 2026-12-18, not merged, in no tag) enrols
  it as a payment approver through `window.vtaWallet.payments.enrolApprover`, signed
  as the member, with its Ed25519 key sealed under a WebAuthn-PRF key and no PIN path,
  and its existing `step-up-flows.ts` answers the step-up (it signs `attest/0.1`,
  which the community accepts beside 0.2). It is a side-loaded desktop Chromium
  extension (its README, "Load unpacked"; `"private": true`, version 0.2.0); it does
  not run in a phone's browser. The website's own page runs no passkey ceremony for a
  payment (`members/Payments.tsx:113-121`). A member may also pay from their own
  agent with no step-up (`payment_tasks.rs:1118`, the step-up applies only `if
  delegated`), which Keyring does not offer (§1).
- **The link's host.** `link.trustoverip.org` has no DNS record: the authoritative
  name server and a public resolver answer NXDOMAIN (checked 2026-12-18), so nothing
  is served there, no page and no association files. The step-up link's host is a
  constant (`admin-ui/src/lib/step-up-link.ts@007dd875e:10`, `STEP_UP_LINK_HOST`);
  the sign-in link's host is configurable (`admin_ui.sign_in_link_host`,
  `vtc-service/src/config.rs:1436-1443`), the step-up link's is not (VTI-Q87).
- **Where the tasks live.** The specifications "are published under an authority
  of their own (`https://trust-tasks.affinidi.com`, provisional)"
  (`vti-specs-payments/README.md`).

### 2.2 Tessero Keyring (at `70b905e7e`)

Paths are under `packages/core/src/modules/trust-tasks/` unless they start with
`packages/` or `app/`. `release/tessero` has since moved to `4cfc25c60` with no
change under these paths (`git diff --stat 70b905e7e 4cfc25c60` touches only
`__tests__/vtaRotation.test.ts` here).

**What exists: the community step-up approver (`vtcApprover/`).** 29 files from
#1589 to #1668 (4–5 Dec), built for a community's administrative step-ups. Its
flows and screens are wired to nothing yet: nothing outside the module imports it
but `packages/core/testids.json` (`approveFlow.ts:12`, "Nothing calls it yet: the
screens will"). Payments reuses it; it is not rebuilt.

| What | Where | What it does today | What it lacks for payments |
|---|---|---|---|
| Reading a community's step-up | `vtcApprover/shownStepUp.ts`, `checkShownStepUp` | Every check of §3.5 step 4 on a `requests/show` answer: issuer is the community and its proof verifies for `authentication` (:139-154); recipient and subject this phone's identity; clock within 45 s (:21-25); not expired; `sessionId` absent and `boundTo` present; `approverSigned` accepted and this phone's approver listed; exact JSON; the digest equals `boundTo`. Refusals `malformed`, `notFromCommunity`, `otherIdentity`, `clock`, `expired`, `notOneOperation`, `approverNotAccepted`, `approverNotListed`, `bindingMismatch`, `numberNotExact` (:28-47) | A test with a payments operation, including a `type` that carries `#request` (§3.5) |
| The binding digest | `vtcApprover/stepUpDigest.ts` | `domain_digest` with `vtc/step-up/v1\0`, tested against upstream's pinned vectors and the browser plugin's (`__tests__/vtcApproverShown.test.ts:22-47`, `fixtures/vtcApproverPluginVector.json`) | nothing |
| The approver key | `vtcApprover/approverKey.ts`, `ApproverKeys` | One software Ed25519 key per community and identity, in react-native-keychain with `BIOMETRY_CURRENT_SET` (:51) and `WHEN_PASSCODE_SET_THIS_DEVICE_ONLY` (`storeSecret`, :56-64), read for one signature and zeroed (:86-92); a changed Face ID or fingerprint set "ends a key" and it reads as `lost` (:5-6, :84-85). Failures `notAvailable`, `exists`, `notUsable`, `cancelled`, `lost`, `unavailable`, `held` (:22-35). Header: "iPhone only." (:8) | Nothing here: Android is the pre-plan [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md)'s, which keeps these failure codes (this plan's §3.3, 7.9 moved); words that are not "Face ID" only are this plan's (this plan's §6.2) |
| Where the key may live | `vtcApprover/availability.ts`, `approverKeysAvailable` | `Platform.OS === 'ios' && interfaceIdiom === 'phone'` (:8-9); the test excludes Android, iPad and Mac on purpose (`__tests__/vtcApproverKey.test.ts:236-250`); no commit gives a reason (#1592, d81c49155: "iPhone only. Nothing uses it yet."). Nothing else in Keyring excludes a tablet: `ownerConfirm.ts`, `uvKey.ts` and `AttestationModule.kt` have no idiom check; iPad is a build target (`app/ios/AriesBifold.xcodeproj/project.pbxproj:732`, `TARGETED_DEVICE_FAMILY = "1,2"`) | Nothing here: the rule of this plan's §3.3 for both platforms is the pre-plan's |
| The approver statement | `vtcApprover/approverStatement.ts` | `signStepUpStatement` and `signEnrolStatement` (purpose `enrol`, `boundTo` the enrolment id, :172); payload `{purpose, subject, audience, challenge, boundTo}`; proof for `authentication`; checked locally before use; each statement bound once | It builds `attest/0.1` (`ATTEST_TYPE`, :20); payment enrolment requires `attest/0.2` (§3.4) |
| Signing as the member | `vtcApprover/identitySignature.ts`, `signAsIdentity`, `withIdentityAgent` | The VTA signs as the identity with `vault/sign-trust-task` (0.2, else 0.1; `module/VtaClient.ts:253-254, :2651-2670`) from the persona's vault entry; `assertionMethod` for `approve-response`, `authentication` otherwise (:93-94); the returned proof is checked against the persona's DID document for that purpose (:140-153); a VTA that signs for `authentication` only is `agentNeedsUpdate` (:154-156) | The payments document types (§3.2) |
| The answer and its check | `vtcApprover/approveFlow.ts`, `answerCheck.ts`, `communityPost.ts`, `communityReply.ts` | One answer inside one VTA session; Face ID first; decline needs none; "approved" only when the community signed `recorded` with the same `boundTo` (`answerCheck.ts:53-55`); a send that may have arrived is `mayHaveGone` | The payments refusal codes, namespaced (§3.6) |
| Enrolling an approver | `vtcApprover/enrolFlow.ts`, `enrolRequest.ts` | Enrolment by an administrator's invitation, through `auth/step-up/approver/redeem/{start,finish}/0.1` | `payments/community/approvers/enrol/{start,finish}/0.1`, `list`, `revoke` (§3.4) |
| Records, holds and the gate | `vtcApprover/approverRecords.ts`, `holds.ts`, `gate.ts` | A record per key `{did, communityDid, identityDid, vtaDid, state: made→sent→enrolled→ended, endedBy: lost, revoked, agentGone or left}`, no secret, in the encrypted wallet (:7, :18-37); an agent that refused this phone is held (`holds.ts`); `gate.ts` refuses when `off`, `notAvailable`, `locked`, `agentGone`, `agentLeaving`, `held` or `expired` | Being opened by the payments switch (§3.1) |
| The switch it has | `vtcApprover/vtcApproverFlag.ts` | Off unless turned on, in memory only, with the release kill `VTC_APPROVER_REMOTE_OFF`; not in Developer options | Payments has its own switch (§3.1) |
| Its screens | `vtcApprover/screens/` (`ApproveRequestView.tsx`, `ApprovalResultView.tsx`, `copy.ts` in English, French and Portuguese) | Administrative actions in words; results approved, declined, may have gone, refused; `refusalIphoneOnly` "Approvals only work on an iPhone." and `refusalKeyLost` "Face ID changed, …" (`copy.ts:163-169`) | The payment display (K5a) and platform-neutral words |

**Elsewhere in Keyring.**

| What | Where | What it does today | What this plan needs |
|---|---|---|---|
| The phone's own VTA step-ups | `module/stepUp.ts`, `stepUpRequestOf` | Accepts a step-up from the phone's own VTA, within a session, answered `didSigned`; refuses a community's (`notFromTheAgent`, :172; `boundStepUp`, :169; `evidenceUnsupported`, :179) | Unchanged: the community's go through `checkShownStepUp` |
| Proof purpose | `module/proofPurpose.ts`, `purposeForDocumentType`, `ATTESTATION_SLUGS` (:10) | Three slugs signed for `assertionMethod`; upstream lists a fourth, `auth/oob/grant` (`vta-sdk/src/trust_task_proof/purpose.rs:125`), which payments does not use | Unchanged |
| Trigger links | `module/triggerLink.ts`, `module/vtiLinks.ts` | `isTriggerLink` accepts any `https` or `tessero` link whose fragment has `_from`, `_id`, `_exp` or `_type`, on any host (`vtiLinks.ts:170-176`); that routing "serves a scan, a paste and a deep link alike" (:197-199); no `step-up` flow type | A `step-up` flow type (§3.5) |
| Pasting a link | `packages/core/src/screens/PasteUrl.tsx`, from the scanner's "Paste a URL" (`packages/core/src/components/misc/QRScanner.tsx:300-323`) | Reads the clipboard (:73) and hands the text to `connectFromScanOrDeepLink` (:95) | The same-phone route (§3.8) |
| Links the phone claims | `app/ios/AriesBifold/AriesBifold.entitlements:7-10`; `app/android/app/src/main/AndroidManifest.xml:48-91` | `invite.keyring.tessero.network` and `witness.keyring.tessero.network` only, and the schemes `tessero`, `didcomm`, `did`, `vetting-ticket`, `openid-credential-offer`, `web+interaction`; not `link.trustoverip.org` | §3.8 |
| Community screen | `screens/VtiCommunity.tsx` (route `Screens.VtiCommunity`, in `packages/core/src/navigators/VtaStack.tsx`); reached by `openCommunityFrom` in `screens/CommunityCardDetails.tsx`; under Settings → "My VTA" when agent connect is on (`myVtaRoute`, `module/vtiLinks.ts`) | A member's screen for one community, with Polls, Badges, Rooms and Directory sections each shown `membership ? <…Section/>` (:367-372), then the non-member block, Leave and About. `membership` comes from the phone's own store (`useCommunityJourney` → `readJoinState`, `module/vtiJoin.ts:330-336`), so the sections render with no VTA session. Section headings are short uppercase labels (`screens/CommunitySection.tsx:13`), strings in `packages/core/src/localization/en/en.json` with French and Portuguese beside it | A Payments section after Directory, `membership ? <CommunityPaymentsSection/> : null` (§6.2) |
| My Agent | `screens/MyAgent.tsx`, `packages/core/src/navigators/MyAgentStack.tsx` | The agent's own screen | A Payments row opening "Approval devices" (the website's words) |
| Android Keystore code | `packages/react-native-attestation/android/src/main/java/com/attestation/AttestationModule.kt` | Kotlin with `androidx.biometric.BiometricPrompt` (:12), a StrongBox key falling back to the TEE (:279-307), `setInvalidatedByBiometricEnrollment(true)` (:277, :316), and `KeyPermanentlyInvalidatedException` caught (:378) | The home of the Android approver key (§3.3) |
| Developer switches | `vtcApprover/vtcApproverFlag.ts`; `packages/core/src/modules/rooms/roomNameWritingSwitch.ts` | A switch off unless turned on, and a saved developer setting with a release kill | The Agent payments switch (§3.1) |
| Payments | none | Nothing sends a `payments/*` task | §3.4 to §3.6 and §3.8, on top of `vtcApprover/` |

## 3. Design

### 3.1 The switch

`agentPaymentsSwitch.ts`, built like `vtcApprover/vtcApproverFlag.ts` ("Off unless a
developer turns it on") but saved, like `roomNameWritingSwitch.ts`: off by default;
turned on from Settings → Developer options → "Agent payments (test)"; a release kill
(`AGENT_PAYMENTS_REMOTE_OFF`) that wins over the setting. Off: My Agent shows no
Payments row, a community screen shows no Payments section, no `payments/*` task is
sent, and the scanner answers a `step-up` code as it answers any unknown flow today
("This code needs a newer version of the app.").

It is a switch of its own, not `vtcApproverFlag`: turning payments on must not turn
on the administrators' step-up approver, which is a different feature. `gate.ts`
and `withIdentityAgent` take the switch of the use that calls them (payments, or
the administrators' approver), and refuse with `off` when that one is off.

### 3.2 Signing as the member

Every document the phone sends the community as the member is signed by the
member's VTA, as the identity at that community, through the existing
`signAsIdentity` (`vtcApprover/identitySignature.ts`): the VTA signs with
`vault/sign-trust-task` from the persona's vault entry (`VtaClient.ts:253-254`,
`signTrustTask` at :2651-2670), and the phone checks the returned proof against the
persona's DID document for the purpose the type calls for (:140-153). The phone never
signs as the persona, as for sign-in (`module/oobSignInAgent.ts:12-16`: "the phone
never signs as the persona: the VTA signs `identify` (for `authentication`) and the
grant (for `assertionMethod`) with `vault/sign-trust-task`"). The key the phone
borrows elsewhere (`borrowKey`, `VtaClient.ts:3729`) is not used here.

| Document | Proof purpose | Why |
|---|---|---|
| `approvers/enrol/start`, `enrol/finish`, `list`, `revoke`; `payments/community/mine`; `payments/community/status`; `vtc/groups/show/0.1` | `authentication`, signed by the VTA as the member | the spec examples carry `"proofPurpose": "authentication"`; `proofPurposeFor` (`identitySignature.ts:93-94`) |
| `requests/show` | `authentication`, by a fresh `did:key` made for the read | VTI-LNK-129 |
| `auth/step-up/approve-response/0.7` (the P0 approval version, below) | `assertionMethod`, signed by the VTA as the member | `step_up_response_tasks.rs:21-22`: "made for `assertionMethod`, by a key the signer lists under `assertionMethod`"; `ATTESTATION_SLUGS` |
| The approver statement (`attest/0.2`) | `authentication`, by the approver's own `did:key` | `acl/approver.rs`, `verify_statement` |

`signAsIdentity` is extended to the payments document types above. Its existing
errors keep their meaning and frames: `agentUnreachable` → A3e/B3e, no VTA session →
A3h/B3h, `agentRefused` with `accessRevoked` (the agent no longer accepts this phone;
`holds.ts` then holds it) → A3a/B3a, `agentNeedsUpdate` (a VTA from before VTI #1997
that signs everything for `authentication`) and `identityCannotApprove` (no
`assertionMethod` key) → B3u "Your agent needs an update before it can approve
payments. Nothing was sent.", `agentNeedsApproval` → the agent's own consent
screen, as for sign-in.

**The approval version and its proof purpose sit behind one interface.** A new
`vtcApprover/approvalVersion.ts` answers, for a member identity, the pair it
approves with:

```ts
type ApprovalVersion = { responseType: string; proofPurpose: ProofPurpose }
function approvalVersionFor(persona: CommunityPersona): ApprovalVersion
```

P0 returns `approve-response/0.7` with `assertionMethod` for every identity. The
answer's builder (`approveFlow.ts`), `proofPurposeFor` and the check of the returned
proof (`identitySignature.ts`) take both values from it, and nothing else names the
version or the purpose of an approval. A second version is then one more answer from
this function, plus whatever the VTA needs to be asked for it.

**Upstream's level-2 approval (read on `main` at `a4da97a59`, 2026-12-21; not run).**
VTI #3464 (`9184e9551`) added `auth/step-up/approve-response/0.8`: the 0.7 payload,
signed with the approver's `operational` key for `authentication` (VTI-KEY-089), for
an approver that separates its keys by role (key assurance level 2 or 3, whose
`assertionMethod` lists only attestation keys, which may not sign a Trust Task
document). The purpose follows the version, and a version a verifier does not know is
refused (`vta-sdk/src/trust_task_proof/purpose.rs`, `required_proof_purpose`). The
community on `main` serves 0.7 and 0.8. What matters here:

- **`payments` does not serve 0.8.** Its tip `f704f2489` predates the commit, so a
  community built from it takes 0.7 only.
- **Keyring could not have 0.8 signed yet.** `vault/sign-trust-task` 0.1 and 0.2,
  which Keyring uses, refuse to sign an approval for `authentication` for every
  identity; the version that can, 0.4 (with a user-verification decision bound to
  the document), is pinned on `main` but not served
  (`vta-service/src/operations/vault/sign_trust_task.rs`).
- **Member identities here are persona DIDs**, and upstream states "A persona DID
  has no key assurance level" (`vta-sdk/src/key_assurance/persona.rs`, VTI-KEY-191),
  so 0.7 is expected to keep working for them.
- A member identified by a DID at level 2 or 3 has no route to approve, on either
  branch. The VTA refuses to sign for `assertionMethod` with its attestation key.
  **Assumption:** the phone shows B3u then; no such identity was tried, and the
  words ("needs an update") would not be exact. Fallback, same tier: B3r invalid.
- New communities on `main` are set up at level 2 by default (VTI #3432). That
  concerns the community's own keys, not the member's, and the phone verifies the
  community's request for `authentication` either way. Not run.

**When to revisit:** when `payments` takes `main` and `vault/sign-trust-task/0.4` is
served, 7.8 is repeated.

### 3.3 The approver key, on iPhone and Android

One key per community and identity, made on the phone, its `did:key` the approver's
DID, used for nothing else: `ApproverKeys` (`vtcApprover/approverKey.ts`) as it is. It
is never a key of the member's DID document (the community refuses that,
`approverNotDistinct`). **It is an Ed25519 `did:key`**: the community accepts nothing
else (`common.schema.json`, `PaymentApproverDid`; `verify_statement`: "issuer is not
an Ed25519 did:key"). Secure Enclave and StrongBox keys are P-256, so the Ed25519
secret itself is a software key; what the platform holds in hardware is the lock
around it.

**The same guarantees on both platforms.** (1) every use needs a biometric enrolled
now, and a passcode or PIN alone never approves; (2) a change to the enrolled Face
ID or fingerprints ends the key, which then reads as `lost`; (3) the key never
leaves the phone, in a backup or otherwise; (4) the secret is in memory for one
signature only (`approverKey.ts:86-92`).

- **iPhone:** as built. react-native-keychain 10.0.0 maps `BIOMETRY_CURRENT_SET` to
  `kSecAccessControlTouchIDCurrentSet` (`node_modules/react-native-keychain/ios/RNKeychainManager/RNKeychainManager.m:193-194`);
  `WHEN_PASSCODE_SET_THIS_DEVICE_ONLY` keeps it out of backups; a read after the set
  changes returns nothing, which `approverKey.ts:84-85` reads as `lost`.
- **Android, and both platforms' rule: the pre-plan [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md).**
  **Assumption:** that pre-plan has landed before this plan's P0 exit: `ApproverKeys`
  keeps its API and its failure codes (`notAvailable`, `exists`, `notUsable`,
  `cancelled`, `lost`, `unavailable`, `held`, `approverKey.ts:22-35`) and gives the
  four guarantees above on iPhone and Android alike, hardware-backed where the phone
  has it. **Why:** Brendan's decision of 2026-12-18 makes the key's parity a workstream
  of its own, built and unit-tested on `feat/android-approver-key` (open as [draft PR #54](https://github.com/tessero-pbc/tessero-keyring/pull/54), not yet merged) and proven on two physical phones (below). **Fallback, same
  tier:** if it has not landed, P0 ships for iPhone members only, with an Android
  phone shown A0n's "can't keep a key" words, which is the module's behaviour today
  (`availability.ts:8-9`). Brendan does not want that fallback ("Need Android and
  iPhone parity"); it is stated only so P0 still stands on its own. The reasons the
  pre-plan exists, read here and kept for the record: react-native-keychain 10.0.0 on
  Android opens its key with the device PIN, for 5 seconds after any unlock, and does
  not end it on a new fingerprint (`KeychainModule.kt:723-738`,
  `cipherStorage/CipherStorageKeystoreAesGcm.kt:161-175`; companion 2026-12-18-bam-2
  §3). **Proven on two physical Android phones (2026-12-19 and 2026-12-20, companion
  2026-12-20-bam §1):** a Samsung Galaxy S20+ (SM-G986U1), Android 13, and a Samsung
  Galaxy S25+ (SM-S936U), Android 17 (API 37), the key sealed in StrongBox on both.
  Both: capability ready; enrolment prompts twice (the seal, then the signature)
  with no PIN or pattern fallback; a fresh fingerprint for every signature, two quick
  signatures in a row included; the Cancel button, Back and Home each give `cancelled`
  and the key still signs (on the S25+ with no fingerprint success logged during the
  cancels, and the app not crashing); adding a fingerprint ends the key (`lost`);
  uninstalling and reinstalling cannot reach the old key; the package is not
  backup-eligible. Removing the screen lock ends the key: proven on the S20+ only
  (L-A6 was skipped on the S25+). **Not proven:** a phone with a TEE and no StrongBox, a
  Pixel (the prompt's look and the driver's detection of it), device-to-device transfer,
  behaviour with face unlock enrolled (not checked on either phone), L-A6 on the S25+,
  and the whole iPhone half (L-I1 to L-I5, no Mac here; the iPhone run is Alberto's).
  Emulators cannot prove it: their software Keystore is refused
  as `NOT_HARDWARE`, by design. Parity claims stay gated on a TEE-only or Pixel Android
  phone and an iPhone run. **New callers must await `approverKeysAvailable()`**,
  now asynchronous (`Promise<boolean>`). **Decided (D2, closed):** the Android key store is native code in
  `packages/react-native-attestation`, beside the Keystore, StrongBox and
  `BiometricPrompt` code it has (§5).
- **Where it may live.** The pre-plan's rule, decided by Brendan on 2026-12-18: a
  strong biometric enrolled and a screen lock set, on iPhone and Android; tablets of
  both platforms are admitted when they meet it (no source gave a reason to exclude
  them, and nothing else in Keyring does, §2.2); a device that cannot is
  `notAvailable`, which this plan shows as A0n.
- **When it can't (A0n): the routes that really exist.** Investigated at the tips
  named in §1 (companion 2026-12-18-bam-3 §3). Nothing is sent from A0n.
  1. **No biometric or no screen lock:** set one up in the phone's Settings, then come
     back. A0n checks again on return.
  2. **Another phone of the member's own:** add it at the community from Keyring on
     that phone; a member may hold up to five approval devices
     (`acl/approver.rs@007dd875e:63`), each approving on its own.
  3. **The VTI browser wallet on a computer:** the community's website offers "Add
     this browser's wallet" (`members/Payments.tsx@007dd875e:238`), and the wallet
     then answers the step-up itself (§2.1). It is a side-loaded desktop extension and
     its payments enrolment is on its unmerged `payments` branch (`d964b7c`), like the
     VTI payments feature itself; A0n names it as "the VTI browser wallet on a
     computer" and makes no claim beyond that.
  Not offered: paying from the member's own agent, which needs no approval device
  (`payment_tasks.rs:1118`) but which Keyring does not do (§1); an approval on the
  website itself, which runs no passkey ceremony for a payment
  (`members/Payments.tsx:113-121`); the browser wallet in a phone's browser, where it
  does not run.
- **When it ended (A1l, B2l).** A record whose key reads as `lost` shows "This phone
  stopped approving your Riverside FC payments on {date}, because the Face ID or
  fingerprints on it changed. Add it again." "Add this phone again" first removes the
  old approver at the community (`approvers/revoke`, "not found" counts as removed,
  §3.4), so ended keys do not pile up towards the cap of five, then runs Flow A.
- **Label.** "Tessero Keyring — {{model}}", the phone's model name
  (`react-native-device-info`, `getModel()`, already a dependency of `app/` and
  `packages/core`), cut to 64 characters (`PaymentApproverLabel`); never the device
  name the person set, which often carries their own name (§9). "Tessero
  Keyring" here and in the copy of §6 is the brand pack's `brand.identity.appName`, never
  a literal in `packages/`, which the brand-leak check blocks.

### 3.4 Enrolling this phone

1. **Locally first.** If this phone already holds a live approver record for this
   community, show A4c at once; nothing is sent. That record may come from an
   administrator's invitation: upstream lets an invited approver approve payments too
   (§2.1), so the answer holds (but see §3.9). A fresh key per enrolment means the
   community will never answer `approverAlreadyBound` for it, so this answer cannot
   come from the server (upstream defines it as "bound already, here, to anyone, or
   was bound and removed" for a DID). If `await approverKeysAvailable()` (the pre-plan's rule, this plan's §3.3) is false, A0n.
2. `payments/community/approvers/enrol/start/0.1`, payload `{}`, signed as the
   member (§3.2); the answer opens a short-lived, single-use enrolment and carries
   its id and a challenge. New request builders sit beside `enrolRequest.ts`'s
   `redeem/*` ones; `enrolFlow.ts`'s order (make or reuse the key, mark it sent, sign
   the statement, finish, check the answer, mark it enrolled) is reused.
3. The approver key signs `auth/step-up/approver/attest/0.2` with
   `{purpose: "enrol", subject: <member DID>, audience: <community DID>,
   challenge, boundTo: <enrollmentId>}`, recipient the community, after the
   biometric (`signEnrolStatement`, with `ATTEST_TYPE` raised to 0.2; for `stepUp`
   the community accepts 0.1 and 0.2, `acl/approver.rs:65-84`, so 0.2 serves both).
   The statement meets the checks the community makes (`acl/approver.rs`,
   `verify_statement`; attest 0.2's policy):
   - the issuer is the approver's Ed25519 `did:key`, and not the subject;
   - the proof is made for `authentication` and is over the statement as sent;
   - `recipient` and `payload.audience` are both the community's DID;
   - `issuedAt` is present and falls inside the enrolment's lifetime (the community
     allows 60 seconds of clock skew either side, `acl/approver.rs`);
   - the statement's `id` is new: a statement is spent once.
4. `payments/community/approvers/enrol/finish/0.1` with
   `{enrollmentId, approverDid, label, statement}`, signed as the member. The answer
   is `{approver: PaymentApprover}`, which requires `approverDid` and `enrolledAt`
   and may carry `label` and `lastUsedAt`
   (`vti-specs-payments/specs/payments/community/approvers/enrol/finish/0.1/payload.schema.json@007dd875e:38-44`;
   `vti-specs-payments/specs/payments/_shared/0.1/common.schema.json:989-1013`); the phone checks `approverDid` and
   records the key as enrolled (`approverRecords.ts`).
5. Errors map to K4b (`tooManyApprovers`), A3g (the community could not be reached),
   A3e (the VTA could not be reached), A3h (no VTA session), A3a (the agent no longer
   accepts this phone), and A4e for `enrollmentNotFound`, `statementInvalid`,
   `approverNotDistinct` and `approverAlreadyBound` should it ever come. When this
   enrolment was started from a scan (K8b), the end is A5, not "Done": the hand-off
   handle was spent by the read (§3.5), so the website must make a new code.

List uses `approvers/list/0.1` (up to five). Remove uses `approvers/revoke/0.1
{approverDid}`; a `payments:approverNotFound` answer means the community no longer
holds the approver, which counts as removed: the phone then drops its own record and
key and shows C3, so "Try again" cannot loop. Removing this phone also deletes its
approver key.

**The payments screens remove only what payments enrolled.** Upstream's
`approvers/revoke` knows payment approvers only, so for a key an administrator's
invitation enrolled it answers `approverNotFound` although the community still holds
it, and the rule above would delete a live administrator's key. So each record says
which enrolment made it (payments, or invitation; a record that does not say is an
invitation's, the only enrolment built today). For an invitation's record the
payments screens show the phone as able to approve, with no "Remove", and payment
enrolment never reuses or deletes its key.

### 3.5 Reading and checking a payment step-up

1. The scanner, or a pasted link (§3.8), gives a trigger link whose `_type` is
   `/vti/flow/step-up/0.1`, from a scan or a paste only (§3.8). `triggerLink.ts` gains
   this flow type, with `maxLifetimeSeconds: 300` (VTI-LNK-125: `_exp` required, at
   most 300 s); `_exp` past → K8a.
2. `_from` must be a community where the member holds an identity
   (`VtiIdentityStore`); otherwise K8c, and nothing is sent.
3. The phone resolves `_from`, and sends `auth/step-up/requests/show/0.1` with the
   handle `_id`, signed by a fresh `did:key` made for this read. Every dead handle
   answers the same `notFound` → K8a. **A handle answers once:** the read spends it
   (`take_handoff`, `bound_step_up.rs@007dd875e:783-810`), so the phone keeps the
   answer in memory for the life of the screen. If the app is closed after the read, a
   second scan finds the handle dead and shows B2r (P1; P0 shows K8a).
4. The answer is checked by `checkShownStepUp` (`vtcApprover/shownStepUp.ts`, §2.2),
   unchanged:
   - **the community's proof** verifies against the community's DID document for
     **`authentication`** (the community signs the request it returns with
     `sign_operational_doc`, `proofPurpose: authentication`,
     `vtc-service/src/credentials/signer.rs@007dd875e:455-462`, called from
     `step_up_handoff_tasks.rs:103-111`), and its issuer is `_from`; otherwise B2v;
   - `recipient` and `subject` are the member's identity there;
   - not expired, by the request's own `expiresAt`, which wins over the link's `_exp`
     (the shorter of the two is shown);
   - `sessionId` absent and `boundTo` present;
   - `accepts` includes `approverSigned`, **and** `approvers` contains this phone's
     approver DID for this community; otherwise K8b. This also catches an approver
     removed on the website; the local record is then ended as revoked. If this phone's
     record exists but its key reads as `lost`, B2l instead;
   - `boundTo` equals the digest recomputed from the returned operation, with its
     `type` exactly as returned, and the request's `challenge` (§3.5 step 8);
   - the operation's type is the `payments/community/pay` family (one constant,
     VTI-Q80, VTI-Q81), compared with any `#…` variant removed: `requests/show`
     returns the type "exactly as received" (`step_up_handoff_tasks.rs:10, :112-115`;
     `payment_tasks.rs:903`), and a type with a variant displays as `…#request`
     (`type_uri.rs:262-264` at `trust-tasks-rs-v0.47.0`; the workspace pins 0.48.0,
     `Cargo.toml:887` and `Cargo.lock:11118-11119`, whose `TypeUri` display and parse
     are the same as 0.47.0's, the only change being its serde derive). The type
     round-trips as sent: the website sends it bare (`members/payments-api.ts:13`),
     and `boundTo` is the digest over `doc.type_uri.to_string()`
     (`bound_step_up.rs:683`). The digest always uses the type as returned, never a
     normalised one.

   A failed check refuses with B2b (or B2v, K8b, B2l, K8a as above), and nothing is
   sent.
5. For display, the phone reads `payments/community/mine/0.1` as the member (label,
   brand, last four for `cardId`), and the group's name with
   `vtc/groups/show/0.1 {groupId}`, signed by the member, for the `groupId` in the
   operation's payload (`group_tasks.rs@007dd875e:1127-1156`: "an active member or an
   administrator"; an absent group and one the member cannot see are answered
   alike). A group that cannot be read shows as "Your group". This replaces the
   earlier read of `vtc/groups/list/0.2` and its assumption that the group is in
   the first 100 (`list` pages by cursor, `limit` 1 to 200,
   `group_tasks.rs:1105`). Keyring calls neither task today.
6. The community's `reason` is signed by the community inside the `approve-request`,
   but `boundTo` does not cover it, so it is not shown: everything on K5a comes from
   the operation, which the binding covers. (The community writes the group's name
   into it, "Pay up to {money} at {target} with {card} for {group}",
   `payment_tasks.rs@007dd875e:895`; the phone takes the name from
   `vtc/groups/show` instead.)
7. The seller: a web target shows its full address, host and path (so a member can
   recognise the item), with the host in bold; a seller DID
   (`did:…?surface=…&point=…`) shows its host-like label in P0 and the seller's name in
   P1 (US-24).
8. **The binding digest** is `stepUpDigest` (`vtcApprover/stepUpDigest.ts`), upstream's
   `vti-common/src/task_consent/mod.rs` `domain_digest` (line 121; pinned vectors in
   the tests at 1031–1062, e.g. `domain_digest(b"vtc/step-up/v1\0",
   "https://trusttasks.org/spec/acl/grant/0.1", {role: admin, did: did:key:z6MkA},
   Some("chal"))` is `zQmc1qnh2HJTpPzHCsPV81Dred9WPgqRKBooU7WYZdGqJEi`): SHA-256 over
   the domain bytes, a 64-bit big-endian length and the type URI, a 64-bit big-endian
   length and the RFC 8785 canonical payload, then the challenge's bytes; a
   multihash, base58btc, prefixed `z`. Its tests already reproduce the pinned vectors
   and the browser plugin's (`__tests__/vtcApproverShown.test.ts:22-47`).

`stepUp.ts` keeps today's rules for the phone's own VTA; a community's step-up goes
through `checkShownStepUp`, so neither weakens the other.

### 3.6 Answering

- **Approve** (the biometric first): `approveStepUp` (`vtcApprover/approveFlow.ts`)
  sends `auth/step-up/approve-response/0.7`, issuer and proof the member's identity
  signed by the VTA for `assertionMethod` (§3.2), recipient the community, `issuedAt`
  set, payload `{subject, challenge, decision: "approved", evidence: {kind:
  "approverSigned", statement}}`, where `statement` is `attest/0.2` with `purpose:
  "stepUp"`, the same subject and audience, the request's `challenge` and `boundTo`,
  signed by the approver key under the rules of §3.4 step 3. Sent to the community
  directly, never through the website (VTI-LNK-131). `checkAnswer` reads `recorded`
  with the same `boundTo` as approved → K6.
- **The approval lasts 5 minutes once recorded.** The community keeps the recorded
  approval for `MARK_TTL_SECS` = 300 s from the moment it records it
  (`bound_step_up.rs@007dd875e:99, :1369-1371`), and `spend_recorded` ignores an
  expired one (:481-503); pressing "I approved it — continue" later makes the website
  show a new code. K6 says so.
- **Refusals.** The bundle's codes are namespaced
  `auth/step-up/approve-response:<code>`
  (`vti-specs-core/trust-tasks/auth/step-up/approve-response/0.7.bundle.json@007dd875e`);
  the mapper matches the namespaced form. Emitted by `step_up_response_tasks.rs`:
  `challengeUnknown`, `challengeExpired`, `subjectMismatch`, `statementInvalid`,
  `approverNotBound`, `noGate`, `assertionInvalid`; declared but never emitted:
  `approverUnauthorized`, `acrUnsatisfied` (mapped anyway). They map to three
  screens: `challengeUnknown` and `challengeExpired` → B3r expired;
  `approverNotBound` and `approverUnauthorized` (a phone removed on the website
  meanwhile, or a member removed from the community) → B3r can't approve, with "Add
  this phone" (the local record is dropped);
  everything else → B3r invalid. A network failure is B3g (the community) or B3e (the
  agent); a send that may have arrived (`mayHaveGone`) shows K6's words with "If the
  website still shows the code, approve again." Any refusal ends that step-up: the
  community takes the pending step-up before it verifies the statement.
- **Decline or walking away:** nothing is sent; the step-up lapses within five
  minutes; K7 on Decline.
- **Removed from the group or the community meanwhile (US-36).** Read in the code at
  `007dd875e`, not run:
  - *From the community:* the answer is refused with
    `auth/step-up/approve-response:approverNotBound`
    (`trust_tasks/step_up_response_tasks.rs:55-62, :173-177`, `extended_code`):
    `verify_statement` re-reads the member's live approvers (`acl/approver.rs:750-767`),
    which are empty for "a DID that is no longer a current member" (:252-254, :289).
    The phone shows B3r can't approve. A later "Add this phone" by someone who is no
    longer a member is refused at `enrol/start` and lands on A4e. Removal does not
    end the stored approver records, so a member admitted again finds their old
    devices counting again (an inference from the code, VTI-Q91).
  - *From the group only:* the approve step does not check groups, so the approval is
    `recorded` and the phone shows K6. The re-sent payment is refused at pay time:
    `member_opening` checks the member's active groups before it spends the recorded
    approval and answers `payments:instrumentNotFound` (`payment_tasks.rs`,
    `member_opening`), so the approval is never spent and lapses after 300 s. The
    website shows its refusal; from P1 the status read stays B4w and ends at B4.
- **After the answer.** P0: K6 sends the member back to the website. P1:
  `payments/community/status/0.1`, signed as the member, with `{cardId, reference}`
  from the operation's payload (both required,
  `vti-specs-payments/specs/payments/community/status/0.1/payload.schema.json@007dd875e:8-11`;
  `payment_tasks.rs:1175-1199` matches the card and the member). Before the website
  re-sends the pay request there is no payment yet, and the answer is
  `payments:instrumentNotFound` (`payment_tasks.rs:49, :106-113`), the same code as a
  wrong card: after an approval it is read as "waiting" (B4w), and the phone asks
  again every 5 s for up to 5 minutes (the life of the recorded approval). The
  answer `{payment}` carries `payment.state` (`PaymentState`,
  `vti-specs-payments/specs/payments/_shared/0.1/common.schema.json@007dd875e:440-456`): `captured` → B4p "Paid."; `denied`,
  `expired`, `failed` → B4n "Not paid."; `requested`, `awaitingApproval`, `held`,
  `released`, `submitted`, `unknown` → B4w; `refunded`, `disputed` → B4p "Paid."
  (it was paid; what happened after is the website's to show); an unknown state → B4w until the 5 minutes end, then B4.
  `payments:walletUnavailable` (retryable) → B4w.

### 3.7 The P2 own-card app (D3, settled)

The owner's flow for a card at their own VTA: the VTA sends the owner's phone a
`task-consent/request` with the effect `payment.authorize`; the phone shows the
seller, amount, card and whether the seller's identity is verified; an approval is
a `task-consent/decision` with the phone's proof, and becomes a one-payment mandate
the agent then uses. Its full design (screens P-1 to P-14, effects, limits, budgets,
freezing, history, proof forms, tests) is in the companion, part 3, and its first
step is 7.7. Read again at `007dd875e` (companion 2026-12-18-bam-3 §2), the design
holds, with these changes and gaps:

- **The flow at the tip.** The phone enrols the card with `instruments/enrol`
  (`{label, railId, scope, policy, approval?, returnUrl?}`); a waiting payment brings
  a `task-consent/request` with one `payment.authorize` effect, whose detail is
  `instrumentId, reference, agent, seller, sellerName, sellerVerified, amount,
  currency, expiresAt, userVerification` (`vta-service/src/trust_tasks/payments/approval.rs:78-96`);
  the phone's `task-consent/decision/0.2`, signed for `assertionMethod`, with
  `webauthn` evidence or the device user-verification extension where the card's
  rules ask for proof (`approval.rs`, `check_proof`), becomes a closed one-payment
  mandate.
- **The Link rail is new since `f3c303394`** (`747b460c7`, `1c499f8ad`). A Link card
  enrols by linking an account: the phone opens `ownerActionUrl` and hands `state`
  and `code` back with `payments/instruments/authorize/0.1` (owner only,
  `PaymentInstrumentManage`). Every Link spend is then approved a second time in
  Link itself, "a second approval on top of the VTA's own"
  (`docs/05-design-notes/payments-link-rail.md:47-48`); the rail is "Not run against
  Link" (`vta-payments/src/link.rs:1-31`). The P2 option therefore starts with the
  simulated rail; a Link card is not claimed.
- **Gaps, registered:** the card's label and last four are only in the summary
  (VTI-Q85, `approval.rs:66-74`); an unverified seller is refused, not held, unless
  the operator allows it (VTI-Q86, `vta-payments/src/engine.rs:438-439`), so the
  "NOT verified" line shows only on such a VTA; the effect kind `payment.authorize`
  fails the task-consent schema's `kind` pattern `^[a-z][a-zA-Z0-9]*$` (VTI-Q90), so
  the phone must not validate `kind` against that pattern.

**D3, settled by Brendan on 2026-12-20.** Yes, as P2 after the community flow,
behind the same switch, on the simulated rail. For: one app for both of a person's
roles, and the design and mocks exist and hold at the tip. Against: it is larger (14
screens, companion 2026-12-18-al §3) and duplicates what an operator can do from
`pnm` today (§4 there), and a Link card asks a second approval in Link itself, so
it is not claimed. Same-tier fallback if wrong: drop 7.7; nothing in P0 or P1 changes.

### 3.8 Paying on the same phone

**The problem.** The website's "Open it in your wallet" is a plain
`https://link.trustoverip.org/t#_from=…&_id=…&_exp=…&_type=/vti/flow/step-up/0.1`
anchor (`vtc-service/admin-ui/src/lib/step-up-link.ts@007dd875e:10-14, :71-73`;
`components/StepUpHandoff.tsx:40-41`). Keyring claims neither that host nor any
`https` host but its own two (§2.2, "Links the phone claims"), and a claim needs files
served from the host, which we do not control. Today the host has no DNS record at
all (NXDOMAIN, §2.1): on both platforms, tapping the anchor opens the browser on a
"server not found" page, not Keyring. The page offers no "Copy link" control and
does not show the link as text (`StepUpHandoff.tsx:28-42`).

**The route, on iPhone and Android (P0).** Keyring already reads a pasted trigger
link on any host: `isTriggerLink` checks the fragment, not the host
(`vtiLinks.ts:170-176`), and `PasteUrl.tsx` reads the clipboard (:73) and routes it
as a scan (:95). So:

1. On the website the member presses and holds "Open it in your wallet" and chooses
   "Copy link" (Safari on iPhone; "Copy link address" in Chrome on Android) (B0).
2. In Keyring they tap **"Paste a payment link"**, a button in the Payments section of
   the community's screen and on "Approval devices", or the scanner's existing
   "Paste a URL" (B0p). Keyring reads the clipboard only on that tap, never on its
   own.
3. The link is read exactly as a scanned one (§3.5); B2 onward is unchanged.

The Payments section and K1b carry the hint "Paying on this phone? On the website,
press and hold "Open it in your wallet", choose Copy link, then tap Paste a payment
link." A clipboard holding something that is not a `step-up` link shows "That isn't
a payment link. Copy the link from the website first." (B0e). On iPhone the system
may ask to allow pasting (iOS 16 and later); refusing it leaves B0p with nothing
read.

**Chosen over the alternatives, with the reasons.**

| Option | For | Against | Verdict |
|---|---|---|---|
| **Paste (chosen)** | Works today on both platforms with code Keyring has; no upstream change; no domain to host | Three actions instead of one tap; the member must know to press and hold, so Keyring has to tell them (the hint) | P0 |
| A page we host that forwards to Keyring (our `invite/index.html` already turns a link into `tessero://invite…`, `app/universal-link-site/invite/index.html:81-97`) | One tap, once the website links there | The website builds the `link.trustoverip.org` link itself; our page is reached only if upstream links to it; that page forwards only the query, not the `#` fragment the step-up link uses | Rejected: a link that opens Keyring is refused |
| `tessero://` on the website (Keyring registers `tessero` on both platforms, and `isTriggerLink` accepts it) | One tap, no domain files | Upstream would name one wallet's scheme on a page meant for any wallet | Rejected: refused, as above |
| A forwarding page on `link.trustoverip.org` that hands off to a wallet's scheme or intent | One tap for every wallet | Not ours; the host has no DNS record today (§2.1), so there is no page to forward from | Rejected: refused, as above |
| The step-up link's host made configurable, as the sign-in link's already is (`admin_ui.sign_in_link_host`), so a community can name a host a wallet claims | One tap at a community that sets it; uses a setting upstream already has for sign-in | Not ours; a host per community and per wallet; still needs a page that keeps the `#` fragment | Rejected: refused, as above |
| The OS share sheet into Keyring | Familiar on Android | Keyring has no share target (no `ACTION_SEND` filter, no iOS share extension); a new native surface on each platform for one link | Rejected for P0 |
| Reading the clipboard when Keyring comes to the front | No button | iOS shows a paste banner each time and members did not ask to be read; surprises on both platforms | Rejected |

**Upstream ask.** VTI-Q87: a "Copy link" control beside "Open it in your wallet", or
the link shown as text. A link that opens a wallet would not help here, since it is
refused (below). Until then the member presses and holds the link to copy it.

**A payment link that opens Keyring directly is refused** (Alberto, 2026-12-21;
Brendan agrees). A `step-up` link is acted on only when it comes from Keyring's own
scanner or from a paste. One the system hands to Keyring (a `tessero://` link, an app
link, a tap in another app, the phone's camera) is refused: the phone does not call
`requests/show`, so the handle is not spent, sends nothing, and shows B0x "Payment
links don't open Tessero Keyring directly. Scan the code in Tessero Keyring, or copy
the link and tap "Paste a payment link".", "Done". **Assumption:** these words;
fallback, same tier: any wording that names both routes. With the payments switch
off, the link gets today's answer. Why: a scan or a paste is something the member
chose to do in Keyring; a handed-over link can come from any page, message or app.

Keyring accepts trigger links from the system today, so this is new code, not a
default. The check sits where the channel is known: `handleDeepLink`
(`navigators/TabStack.tsx`), before its `keyringAgentLinkKind` branch, as
`openOutsideAgentCode` does for agent codes; and `connectFromScanOrDeepLink`
(`utils/helpers.ts`) with `isDeepLink` true. `routeKeyringAgentLink` serves "a scan, a
paste and a deep link alike" and is not told which (`module/vtiLinks.ts`), so the
check cannot sit there unchanged. Whatever later claims a link for Keyring (an app
link, a scheme on the website) stays refused until this decision changes.

### 3.9 Shared with the passkey second-factor plan (keyring-wallet #1574)

Brendan's draft plan
[keyring-wallet #1574](https://github.com/berkmancenter/keyring-wallet/pull/1574)
(`wallet-sign-in-second-factor-plan`, read at `8e064f870`) has Keyring answer a
community administrator's step-up as `approverSigned` (its §3.2 there). Alberto and
Brendan decided on 2026-12-19 that it is folded into this plan's review. The two
share one design:

- **One module, `vtcApprover/`** (§2.2): the read, the checks, the digest, the key
  store, the statement, the signature as the person and the answer. It replaces the
  `module/approverStepUp.ts` that #1574 §3.2 there proposes.
- **One `step-up` flow** in `triggerLink.ts`. The operation in the returned request
  decides the screen: the payments family opens K5a; any other operation belongs to
  the administrator's screens, which this plan does not build, and until they exist
  it is answered as a code that needs a newer version of the app.
- **One rule for links:** scan or paste only (§3.8).
- **Two enrolments.** An administrator's approver is bound by an invitation
  (`auth/step-up/approver/redeem/*`); a payment approver by the member
  (`payments/community/approvers/*`). A payment approver never answers an
  administrative step-up (§1); an invited approver approves payments too (§2.1).
  The app keeps one enrolled key per community and identity
  (`ApproverKeys.enrolledAt`, `toEnrol`), so a phone that enrolled for payments
  first cannot then accept an administrator's invitation: `toEnrol` answers `exists`,
  and upstream never binds one key twice. Nothing in P0 or P1 offers an invitation,
  so nothing here is blocked. **Assumption:** whichever plan first offers one gives
  each enrolment its own key; fallback, same tier: the phone says to remove the
  payment approval first.
- **Its questions:** two are covered here. Whether the member's VTA will sign the
  answer is what 7.8 confirms, and the step-up link's host is VTI-Q87.

Not part of this plan: #1574's work on the wallet sign-in itself (naming the
audience on the phone, allowing a browser's console signing key, and the community's
passkey rules). Its other questions are renumbered if and when it is ported.

## 4. Constraints (cited)

- **Rule 5 of `payments/community/pay/0.1`:** "The answer is signed by the member's
  own identifier with the evidence of one of the member's own step-up factors or
  **payment approvers** (`payments/community/approvers/*`, which the member enrols
  themselves) — never by the sign-in key. … What the member's device shows MUST name
  the card (label and last four), the group, the target and `maxAmount`."
- **Enrol start, Authorization:** "The issuer MUST be a member of the Community,
  signing as the identifier it is a member under, **with a key of that identifier's
  own DID document**. A Community MUST NOT accept the request from a sign-in key the
  member armed or any other delegated key."
- **Revoke, Authorization:** "The issuer MUST be a member of the Community, signing
  as the identifier it is a member under. A Community MAY also accept the request
  signed by a **sign-in key the member armed**, as the member's: removing an approver
  can only stop spending, never start it."
- **CONVENTIONS rule 10 (payments 0.1):** "A member's payment approver answers their
  payments and nothing else. … It is never bound to anyone else, and once removed is
  never bound again."
- **`approve-response/0.7`, the `approverSigned` evidence:** "The statement is the
  factor; the document carrying it MUST still be proved by the subject's own DID —
  never a delegated key."
- **`step_up_response_tasks.rs`:** the proof must be "made for `assertionMethod`, by a
  key the signer lists under `assertionMethod`".
- **`PaymentApproverDid` (`common.schema.json`):** "an Ed25519 did:key".
- **Amounts (the Keyring ask, 17 Dec):** `maxAmount` is "minor units: use the
  currency's own decimal places (USD 2, JPY 0, KWD 3)"; `payment_tasks.rs`,
  `money_words`, gives 0 places for JPY, KRW, VND and 12 more, 3 for KWD, BHD, JOD,
  OMR and TND, and 2 otherwise; a currency may also be a 3–8 character asset code
  (`^[A-Z][A-Z0-9]{2,7}$`).
- **Liability** (`docs/03-vtc/payments.md`, the draft box): "Who answers for a
  shared card's spending is not settled … A legal review is pending." The 18 Dec
  status update: the console, the portal and the operator guide each put that warning
  first.

## 5. Decisions and rejected alternatives

- **Answering `didSigned` with the phone's own key** is rejected by the community:
  its `accepts` lists `approverSigned` and `webauthn` only.
- **Reusing a key the phone already uses elsewhere as the approver** is rejected
  (as `approverKey.ts` already decides it): one key would then
  appear at the VTA and at every community, linking them.
- **A hardware-resident approver key** is ruled out: the approver must be an Ed25519
  `did:key` (§3.3). The platform's hardware holds the lock around it instead.
- **D2, closed: the Android key store is native code in
  `packages/react-native-attestation`.** Decided by Brendan on 2026-12-18, with the
  key's parity moved to the pre-plan [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md). Why: it gives the
  iPhone's guarantees with code Keyring already maintains (Keystore, StrongBox,
  `BiometricPrompt`, `setInvalidatedByBiometricEnrollment`, in `AttestationModule.kt`)
  and forks no library. Rejected with it: react-native-keychain 10.0.0 as it is, whose
  Android key opens with the device PIN, for 5 seconds after any unlock, and survives
  a new fingerprint (§3.3); and a `.yarn/patches` patch of its AES-GCM storage, a
  patch of a library's crypto path to carry across upgrades (companion
  2026-12-18-bam-2 §3).
- **A0n offers routes, not a dead end** (Brendan, 2026-12-18): another phone of the
  member's own, or the VTI browser wallet on a computer, besides setting up a
  biometric (§3.3). Rejected: naming "the browser plugin" without saying it is a
  desktop extension; offering "pay from your own agent", which Keyring does not do.
- **Borrowing the persona's key to sign as the member** is not used: the phone never
  signs as the persona (`oobSignInAgent.ts:12-16`); the VTA signs every member
  document through `vault/sign-trust-task`, already built and checked in
  `identitySignature.ts`, and it signs the approval for the purpose its version names
  (§3.2). A borrowed key would also not serve an identity that separates its keys by
  role, whose attestation key stays in the VTA (`vta-key-roles/src/registry.rs`,
  `Custody::VtaOnly`).
- **A second community step-up reader in a new `payments` module** is rejected:
  `checkShownStepUp`, `stepUpDigest`, `ApproverKeys`, the statement builder and
  `signAsIdentity` already do it and are tested (§2.2); two copies would drift.
- **An administrator's invitation** is not offered on the payments screens.
  `enrolFlow.ts` enrols by invitation (`redeem/*`) for the administrators' approver;
  upstream still accepts an invited approver at payment time, and it appears in the
  request's `approvers` (not in `approvers/list`). A phone judges itself from the
  request's `approvers` list and its own records.
- **Opening Keyring from a payment link** is refused, not merely unavailable (§3.8);
  scan and paste are the routes, and the alternatives are weighed there.
- **Starting with the own-card app** is the alternative to D3's order (settled the other way); the community
  flow goes first because it is smaller and the branch's own guide asks for it.
- **A signed "denied" answer on Decline** is allowed by the specification
  (`didSigned`) and would be auditable; this plan sends nothing, as the 17 Dec
  Keyring ask says, and the step-up lapses.

## 6. UX: screens, states, copy, accessibility

### 6.1 Flow walkthroughs

Screens are the PNG strips in [`agent-payments-plan/screens/`](./agent-payments-plan/screens/), by their K or V number. K1–K8 are being revised: frames marked "revised" keep their strip's number but have new or changed words, and frames marked "not drawn" have words and no picture yet.

#### Flow A: Add this phone as an approval device

**Who:** Member, on an iPhone or an Android phone
**Entry:** the website's refusal of a first payment, which says to add a device "from your wallet app (Payments → Approval devices)" (A0); the Payments section on a community's screen, "Add this phone" (the community is known, A2 is skipped); My Agent → Payments → "Approval devices", "Use this phone at a community"; K8b "Add this phone"; or "Add this phone again" (A1l, B2l)
**Preconditions:** the switch is on; the member holds an identity at the community
**Stories:** US-2, US-7, US-9, US-10, US-11, US-17, US-18, US-20, US-25, US-26, US-30, US-31, US-32, US-33, US-34, US-35, US-37

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| A0 | V1 (strip c3; the refusal not drawn) | the website's "paying from this page needs your approval on a device of yours, and you have none enrolled at this community: enrol one from your wallet app (Payments → Approval devices), or pay from your own agent" (`payment_tasks.rs@007dd875e:879-881`) | opens Keyring, then My Agent → Payments, or the community's screen | none | A1 | 7.1, `ApprovalDevices.test.tsx` |
| A0n | not drawn | no biometric or no screen lock: "To approve payments, this device needs a screen lock and Face ID or a fingerprint set up. Set them up in Settings, then come back.", "Done"; a device that can't keep the key safely: "This device can't keep an approval key safely, so it can't approve payments. You can approve on another phone of yours: add it in Tessero Keyring there. Or, on a computer, add the VTI browser wallet on Riverside FC's website.", "Done" | taps "Done", or leaves for Settings | nothing sent; on return from Settings A1 checks again (`notAvailable` is the pre-plan's answer) | end, or A1 | 7.3, `ApprovalDevices.test.tsx` |
| A1 | K1b (strip c1, revised) | "Approval devices", "This phone can approve payments you start on a community's website. It approves only your own payments with that community's cards.", "This phone doesn't approve payments at any community yet.", "Use this phone at a community", the paste hint and "Paste a payment link" (§3.8) | taps "Use this phone at a community" | lists the communities the member is in; A0n instead when the key store answers `notAvailable` | A2 | 7.3, `ApprovalDevices.test.tsx` |
| A1l | not drawn | in the community's Payments section or on K1b: "This phone stopped approving your Riverside FC payments on 18 Dec, because the Face ID or fingerprints on it changed. Add it again.", "Add this phone again" | taps "Add this phone again" | `approvers/revoke` for the old approver ("not found" counts as removed); deletes the ended record | A3 | 7.3, `paymentEnrol.test.ts` |
| A2 | K2 (strip c1) | "Which community?", the communities, "Cancel" | taps "Riverside FC" | none; skipped when opened from a community's screen (its `communityDid` is in the route, `screens/VtiCommunity.tsx:71`), or when the member holds exactly one current membership with this agent (`listMemberships()` filtered by `isCurrentMembership` and `ofCurrentAgent`, `module/VtiCommunityStore.ts:102, :268`, as `screens/MyAgent.tsx:147` lists them) | A3 | 7.3, `ApprovalDevices.test.tsx` |
| A3 | K3a (strip c1, revised) | "Who answers for spending on a shared card isn't settled yet. Approve only payments you started.", "Add this phone as an approval device at Riverside FC?", "An approval device is a phone you choose to say yes to your payments.", "You'll approve payments you start on Riverside FC's website with this phone and {{biometric}}. Nothing is ever paid from this phone.", "Add this phone", "Cancel" | taps "Add this phone" | checks locally for an existing record; `enrol/start`, signed by the VTA as the member | A3f | 7.3, `paymentEnrol.test.ts` |
| A3f | K3b (strip c1, revised) | the system prompt for {{biometric}} (on Android also when the key is made, as the pre-plan's key store asks, so Android prompts twice and iPhone once: proven on the S20+ and the S25+, this plan's §3.3. **Assumption:** a TEE-only phone and a Pixel do the same; fallback, same tier: the pre-plan's asymmetric wrapping key removes the seal prompt, and A3f shows one prompt) | looks at or touches the phone | makes the approver key; signs the statement; `enrol/finish` | A4, or A5 when started from a scan | 7.3, `paymentEnrol.test.ts` (the key store's own tests are the pre-plan's, 7.9 moved) |
| A3a | not drawn | "Your agent no longer accepts this phone. Nothing was sent. Reconnect this phone to your agent in My Agent.", "Done" | taps "Done" | nothing sent; the agent is held (`holds.ts`) | end | 7.3, `vtcApproverIdentity.test.ts`, `vtcApproverHolds.test.ts` |
| A3e | not drawn | "Tessero Keyring couldn't reach your agent. Nothing was added. Try again." | taps "Try again" | none was sent | A3 | 7.3, `vtcApproverIdentity.test.ts` |
| A3g | not drawn | "Tessero Keyring couldn't reach Riverside FC. Nothing was added. Try again." | taps "Try again" | none was sent | A3 | 7.3, `paymentEnrol.test.ts` |
| A3h | not drawn | "Your agent didn't answer. Check your connection, then try again.", "Try again", "Done" | taps "Try again" | reopens the VTA session with `vtaAgent.tryAgainNow` (`module/vtaAgent.ts:3880`), as My Agent's "Try again" does (`screens/VtaAgentHome.tsx:826-835`, `VtaLink.TryAgainNow`); nothing was sent | A3 when the session is back, else A3h | 7.3, `vtcApproverIdentity.test.ts` |
| A4 | K4a (strip c1) | "This phone now approves your Riverside FC payments.", "Done" | taps "Done" | records the approver | end | 7.3, lab case |
| A4b | K4b (strip c1, revised) | "You have five approval devices at Riverside FC already. Remove one on Riverside FC's website, under "Your approval devices", then add this phone." (P1: "… Remove one under Approval devices, then add this phone.", opening F1) | taps "Done" | none | end | 7.3, `paymentEnrol.test.ts` |
| A4c | K4c (strip c1) | "This phone is already an approval device at Riverside FC." | taps "Done" | none; found from this phone's own record before `enrol/start` | end | 7.3, `paymentEnrol.test.ts` |
| A4e | not drawn | "Riverside FC didn't add this phone. Try again." | taps "Done" | the key is deleted | end | 7.3, `paymentEnrol.test.ts` |
| A5 | not drawn | "This phone now approves your Riverside FC payments. Go back to the website and press "I approved it — continue" to get a new code.", "Done" | taps "Done" | records the approver; the scanned code is not reused | end | 7.3, lab case |

**Alternate states:** empty A1 · error A3e, A3g, A3h, A3a, A4e, A0n · waiting A3f (the prompt, then "Adding this phone…" on the button) · expired A4e (an enrolment that lapsed) · cancel A2 or A3 "Cancel" leads back to A1 (from a community screen, back to it); cancelling the biometric prompt leaves A3 with nothing sent · permission denied: a refused biometric leaves A3 with nothing sent; a device that can't hold a key, A0n; the agent refusing this phone, A3a

*Settled (A3h):* My Agent's existing "Try again" (`vtaAgent.tryAgainNow`) is the way to reopen the session, and A3h reuses it and its words (`VtaLink.AgentDidNotAnswer`, `VtaLink.TryAgainNow`); there is no "Reconnect" button in Keyring (companion 2026-12-18-bam-3).

#### Flow B: Approve a payment started on the website

**Who:** Member, on an iPhone or an Android phone
**Entry:** the website's step-up code, scanned on the QR Code tab; or, on the same phone, the website's link copied and pasted into Keyring (B0, B0p)
**Preconditions:** the switch is on; this phone is an approval device at the community (else B2n or B2l)
**Stories:** US-3, US-4, US-5, US-6, US-7, US-8, US-11, US-12, US-14, US-19, US-20, US-21, US-22, US-23, US-24, US-25, US-26, US-30, US-31, US-32, US-34, US-36, US-37, US-38

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| B0 | V2 (strip c3) | the website's "On the phone with your wallet? Open it in your wallet. The code works until 14:05." | presses and holds the link, chooses "Copy link" | the browser copies the link | B0p | 7.4, lab case on both phones |
| B0p | not drawn (the Payments section's button; or the scanner's existing Paste a link screen) | "Paste a payment link" | taps it | reads the clipboard once; routes it as a scan (§3.8) | B2, or B0e | 7.1 and 7.4, `paymentStepUp.test.ts` |
| B0e | not drawn | "That isn't a payment link. Copy the link from the website first.", "Done" | taps "Done" | nothing sent | end | 7.4, `paymentStepUp.test.ts` |
| B0x | not drawn | "Payment links don't open Tessero Keyring directly. Scan the code in Tessero Keyring, or copy the link and tap "Paste a payment link".", "Done" | opens a `step-up` link from another app, a page or the camera | refuses before any request (§3.8) | end | 7.4, `paymentDeepLink.test.tsx` |
| B1 | V2 (strip c3) | the code | scans it on the QR Code tab | `triggerLink.ts` reads it | B2 | 7.4, `paymentStepUp.test.ts` |
| B2 | none (the scanner's busy state) | the scanner, busy | waits | §3.5 steps 2–6 | B3 | 7.4, `paymentStepUp.test.ts` |
| B2x | K8a (strip c2, revised) | "This code has expired. Go back to the website and press "I approved it — continue" to get a new code.", "Done" | taps "Done" | nothing sent | end | 7.4, `paymentStepUp.test.ts` |
| B2n | K8b (strip c2, revised) | "This phone isn't an approval device at Riverside FC yet. Add it here, or approve on the phone you added.", "Add this phone", "Done" | taps "Add this phone" or "Done" | none | A3, or end | 7.4, `vtcApproverShown.test.ts` |
| B2l | not drawn | "This phone stopped approving your Riverside FC payments on 18 Dec, because the Face ID or fingerprints on it changed. Add it again.", "Add this phone again", "Done" | taps "Add this phone again" | none sent yet | A1l's system step, then A3 | 7.4, `paymentStepUp.test.ts` |
| B2m | K8c (strip c2) | "You're not a member of this community in Keyring.", "Done" | taps "Done" | nothing sent | end | 7.4, `paymentStepUp.test.ts` |
| B2b | not drawn | "This request doesn't match the payment. Nothing was approved.", "Done" | taps "Done" | nothing sent | end | 7.4, `vtcApproverShown.test.ts` |
| B2v | not drawn | "We couldn't confirm this request is from Riverside FC. Nothing was approved.", "Done" | taps "Done" | nothing sent | end | 7.4, `vtcApproverShown.test.ts` |
| B2r | not drawn | "This code was already opened. Go back to the website and press "I approved it — continue" to get a new code.", "Done" | taps "Done" | nothing sent | end | 7.6, `paymentStepUp.test.ts` |
| B3 | K5a (strip c2, revised) | "Who answers for spending on a shared card isn't settled yet. Approve only payments you started.", "Riverside FC asks", "Approve a payment", "Up to 40.00 USD" (in the currency's own decimals), Seller "sportshop.example/kit/ball-5" (P1: the seller's name when the target is a seller DID), Card "Club card · visa ···· 4242", Group "Under-10 coaches", "The seller sets the price. Riverside FC pays only if it's no more than this.", "2 min left", "Approve", "Decline" | taps "Approve" | the biometric prompt | B3f | 7.5, `ApprovePayment.test.tsx`, `currencyDecimals.test.ts` |
| B3f | K5b (strip c2, revised) | the system prompt for {{biometric}} | looks at or touches the phone | signs the statement; the VTA signs the answer; sends it | B4, or B3r when refused | 7.5, `vtcApproverFlow.test.ts` |
| B3d | K7 (strip c2) | "Declined. Nothing will be paid.", "Done" | taps "Decline", then "Done"; or leaves the screen | nothing sent | end | 7.5, `ApprovePayment.test.tsx` |
| B3a | not drawn | "Your agent no longer accepts this phone. Nothing was approved. Reconnect this phone to your agent in My Agent.", "Done" | taps "Done" | nothing sent; the agent is held | end | 7.5, `vtcApproverIdentity.test.ts` |
| B3e | not drawn | "Tessero Keyring couldn't reach your agent. Nothing was approved. Try again." | taps "Try again" | none was sent | B3 | 7.5, `vtcApproverIdentity.test.ts` |
| B3g | not drawn | "Tessero Keyring couldn't reach Riverside FC. Nothing was approved. Try again." | taps "Try again" | none was sent | B3 | 7.5, `ApprovePayment.test.tsx` |
| B3h | not drawn | "Your agent didn't answer. Check your connection, then try again. Nothing was approved.", "Try again", "Done" | taps "Try again" or "Done" | `vtaAgent.tryAgainNow`, as A3h; nothing sent | B3 while the code is live, else K8a; or end | 7.5, `vtcApproverIdentity.test.ts` |
| B3u | not drawn | "Your agent needs an update before it can approve payments. Nothing was sent.", "Done" | taps "Done" | nothing sent | end | 7.5, `vtcApproverIdentity.test.ts` |
| B3r | not drawn | the community refused as expired: "This code has expired. Go back to the website and press "I approved it — continue" to get a new code."; as can't approve: "This phone can't approve at Riverside FC any more: it was removed there, or you are no longer a member. Nothing was paid. If you are still a member, add it again, then press "I approved it — continue" on the website.", "Add this phone"; as invalid: "Riverside FC didn't accept this approval. Nothing was paid. Go back to the website and press "I approved it — continue" to get a new code.", "Done" | taps "Done" or "Add this phone" | the answer's refusal code picks the words (§3.6); can't approve drops the local record | end, or A3 | 7.5, `ApprovePayment.test.tsx`, the refusal-codes lab case |
| B4 | K6 (strip c2, revised) | "Approved. Go back to the website and press "I approved it — continue" within 5 minutes.", "Done" | goes back to the website | the community recorded the approval for 300 s | B5 | 7.5, lab case |
| B4w | not drawn | P1: "Waiting for Riverside FC to pay…" | waits | asks `payments/community/status` with `{cardId, reference}`; `instrumentNotFound` means not yet | B4p, B4n | 7.6, `paymentStatus.test.ts` |
| B4p | not drawn | P1: "Paid.", "Done" | taps "Done" | none | end | 7.6, `paymentStatus.test.ts` |
| B4n | not drawn | P1: "Not paid. Nothing was charged.", "Done" | taps "Done" | none | end | 7.6, `paymentStatus.test.ts` |
| B5 | V3 (strip c3) | the website's "Paid." | none | the community pays once | end | 7.5, lab case |

**Alternate states:** empty: none, because the screen opens only for a read request; an empty clipboard is B0e · error B0e, B0x, B2b, B2v, B3a, B3e, B3g, B3h, B3u, B3r · waiting B2 (and B3f; B4w in P1) · expired B2x, B2r, and a code that expires while B3 is open answers as B2x; a recorded approval not used within 5 minutes makes the website show a new code (B4's words say so) · cancel B3d; cancelling the biometric prompt leaves B3 with nothing sent · permission denied: a refused biometric leaves B3 with nothing sent; a refused paste leaves B0p; a non-member B2m; the agent refusing this phone B3a; a phone whose key ended B2l

#### Flow C: Remove this phone, and a lost phone

**Who:** Member
**Entry:** the Payments section on a community's screen, or My Agent → Payments → Approval devices, "Remove" on a row; for a lost phone, the line "Lost a phone?" in the same places
**Preconditions:** for C1, this phone is an approval device at the community
**Stories:** US-13, US-30

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| C0 | not drawn (a line in the Payments section and on K1b) | "Lost a phone? Remove it on Riverside FC's website, under "Your approval devices"." (P1: "Lost a phone? See all your approval devices.", opening F1) | goes to the website | none; the website removes any device of the member's (`admin-ui/src/members/Payments.tsx@007dd875e:204-208`, "remove one here if you lose it") | end | 7.1, `ApprovalDevices.test.tsx` |
| C1 | K1a (strip c1, revised) | "Approval devices", "This phone can approve payments you start on a community's website. It approves only your own payments with that community's cards.", "Riverside FC", "This phone · added 18 Dec", "Remove" (apart from the row), the paste hint, "Paste a payment link" and "Lost a phone?" (C0) | taps "Remove" | none | C2 | 7.3, `ApprovalDevices.test.tsx` |
| C2 | K1c (strip c1) | "Remove this phone at Riverside FC?", "It will stop approving your Riverside FC payments. To approve there again, you'll add this phone as a new device.", "Remove", "Cancel" | taps "Remove" | `approvers/revoke`; deletes the key; a "not found" answer counts as removed | C3 | 7.3, `ApprovalDevices.test.tsx` |
| C3 | K1b (strip c1) | the list without Riverside FC | none | none | end | 7.3, `ApprovalDevices.test.tsx` |
| C2e | not drawn | "Riverside FC didn't remove this phone. Try again." | taps "Try again" | the key is kept | C2 | 7.3, `ApprovalDevices.test.tsx` |

**Alternate states:** empty C3 · error C2e (a community that can't be reached; not for "not found") · waiting C2 ("Removing…" on the button) · expired: none, because removal has no deadline · cancel C2 "Cancel" leads to C1 · permission denied: none, because removal asks no biometric

#### Flow D: Approve an agent's payment with my own card (P2 option)

**Who:** Owner
**Entry:** a consent request from the owner's own VTA, under Requests
**Preconditions:** the switch is on; a card at the owner's VTA; the agent may ask to pay
**Stories:** US-15, US-16

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| D1 | o3 left | "Research helper asks to pay", "12.50 USD", "To "Example Books"", "The seller's identity is verified.", "With Everyday card ending 4242", "Expires in 4 min", "Approve", "Decline" | taps "Approve" | Face ID | D2 | 7.7, the own-card lab case with a `vta-mcp` agent |
| D2 | o3 right | "Approve paying 12.50 USD to Example Books" | looks at the phone | signs the decision with proof | D3 | 7.7, the own-card lab case with a `vta-mcp` agent |
| D3 | o4 left | "Approved. Your agent can pay this now." | none | the VTA records a one-payment mandate | end | 7.7, the own-card lab case with a `vta-mcp` agent |
| D3d | o4 middle | "Declined. Nothing was paid." | none | the VTA cancels the payment | end | 7.7, the own-card lab case with a `vta-mcp` agent |

**Alternate states:** empty: none, because the card opens only for a request · error: companion part 3, P-6 · waiting: D2 · expired o4 right, "This request expired. Nothing was paid." · cancel D3d · permission denied: a refused Face ID leaves D1

#### Flow E: Turn agent payments on

**Who:** Tester
**Entry:** Settings → Developer options
**Preconditions:** none
**Stories:** US-1

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| E1 | not drawn (existing Developer options) | "Agent payments (test)", off | turns it on | saves the setting | E2 | 7.1, `agentPaymentsSwitch.test.ts` |
| E2 | o1 left (My Agent with the Payments row) | the Payments row; on a community's screen, a "Payments" section | taps either | none | A1, or A3 from a community's screen | 7.1, `agentPaymentsSwitch.test.ts` |

**Alternate states:** empty: none, because the switch always shows · error: none, because saving a setting cannot fail visibly · waiting: none · expired: none · cancel: turning it off hides the row and the section again · permission denied: a release kill keeps it off whatever the setting says

#### Flow F: See the phones that can approve at a community (P1)

**Who:** Member
**Entry:** the Payments section on a community's screen, "Approval devices"; from P1 also "Lost a phone?" (C0) and K4b
**Preconditions:** the switch is on; the member holds an identity at the community; the VTA is reachable
**Stories:** US-9, US-13, US-27, US-30

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| F1 | not drawn | "Phones that approve your Riverside FC payments", rows "This phone · added 18 Dec" and "Tessero Keyring — Pixel 8 · added 12 Dec", "Remove" on the other phone | taps "Remove" on another phone | `approvers/list` signed as the member | F2 | 7.6, `ApprovalDevices.test.tsx` |
| F2 | not drawn | "Remove "Tessero Keyring — Pixel 8" at Riverside FC?", "It will stop approving your Riverside FC payments. The phone itself isn't changed.", "Remove", "Cancel" | taps "Remove" | `approvers/revoke {approverDid}` signed as the member; a "not found" answer counts as removed | F3 | 7.6, `ApprovalDevices.test.tsx` |
| F3 | not drawn | the list without that phone | none | none | end | 7.6, `ApprovalDevices.test.tsx` |
| F2e | not drawn | "Riverside FC didn't remove it. Try again." | taps "Try again" | none | F2 | 7.6, `ApprovalDevices.test.tsx` |

**Alternate states:** empty F1 shows only this phone's row (a member with no other phone) · error F2e, and A3g's words when the list can't be read · waiting F2 ("Removing…") · expired: none, because removal has no deadline · cancel F2 "Cancel" leads to F1 · permission denied: none, because removal asks no biometric

*Why this phone may remove another:* `approvers/revoke` is signed as the member and names any live approver of the member's by DID (§2.1); an approver does not have to sign for itself. An approver an administrator invited does not appear in this list (§5).

#### Flow G: What I approved, and a waiting notice (P2, assumptions)

**Who:** Member
**Entry:** the Payments section on a community's screen, "What I approved"; or a notification
**Preconditions:** the switch is on; for G2, the community can wake the phone (VTI-Q88) and the push plan delivers it
**Stories:** US-28, US-29

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| G1 | not drawn (wording assumed) | "What I approved", rows "sportshop.example · up to 40.00 USD · 18 Dec 14:03" | reads | reads the phone's own record of approvals | end | not claimed, because it is an assumption with no source |
| G2 | not drawn (wording assumed) | "A payment at Riverside FC is waiting for your approval.", "Open" | taps "Open" | opens B2 | B2 | not claimed, because it waits on VTI-Q88 and the push plan |

**Alternate states:** empty G1 "You haven't approved any payments yet." · error: none, because both read what the phone already holds · waiting: none · expired: none · cancel: leaving G1 changes nothing · permission denied: a notification the member has turned off simply does not show

### 6.2 Screens, copy and accessibility

- **The mocks** are PNG strips drawn by the UI-UX lane: K1–K8 (strips c1, c2) in the
  Tessero theme at `9228f28ad`, and the VTC's own portal and console (c3, c4)
  rendered from `admin-ui` at `f3c303394` with its stylesheets and en-US
  formatting. The P2 option's screens are o1 to o7. They were drawn before #39 moved
  the plan kit to the Tessero theme, so they are not yet kit SVGs; step 7.1 includes
  redrawing K1–K8 with the kit. Frames marked "revised" in §6.1 keep their strip's
  number with new words: K1a (the paste hint, "Paste a payment link" and "Lost a
  phone?" as on K1b; "Remove" apart from the row), K1b (the paste hint, "Lost a
  phone?"), K1a and K1b (the intro "This phone can approve payments you start on a
  community's website. It approves only your own payments with that community's
  cards." is kept and is now part of C1's and A1's copy), K2 (real community names,
  not placeholders), K3a and K3b (the
  warning first, an approval device explained, the platform's biometric), K4b
  (where to remove one), K5a and K5b (the warning first, the currency's decimals,
  the time left from the request's expiry, the seller's full address, the platform's
  biometric; the warning's two sentences in full), K3b and K5b (the prompt titled
  "Approve with {{biometric}}"; K3b's button reads "Adding this phone…" behind it),
  K6 (within 5 minutes; P1: the status), K8a and K8b (a new code from the website;
  "or approve on the phone you added", with Done). In every redrawn frame, no dashed
  outline around Done or rows (a drawing artefact) and file names without a platform
  word. The defects were listed frame by frame from the strips (companion
  2026-12-18-bam-3 §5). Frames marked "not
  drawn": A0n, A1l, A3a, A3e, A3g, A3h, A4e, A5, B0p, B0e, B0x, B2b, B2l, B2r, B2v, B3a,
  B3e, B3g, B3h, B3r, B3u, B4w, B4p, B4n, C0, C2e, E1, F1, F2, F3, F2e, G1, G2; each
  is drawn when 7.1 runs, from the copy below, except E1 (the existing Developer
  options screen with one more row) and G1, G2 (P2, assumed wording, drawn only if
  claimed).
- **Where Payments sits.** Primary: a "Payments" section on the community's own
  screen (`VtiCommunity.tsx`), after Directory (:372), its heading the short
  uppercase label the other sections use, shown for a member (`membership ? …`)
  while the switch is on, with "Add this phone" (or this
  phone's row and "Remove" once added, or A1l when its key ended), "Paste a payment
  link", "Lost a phone?" (C0) and, from P1, "Approval devices" for Flow F. Secondary:
  My Agent → **Payments** → **Approval devices**, the list across communities (K1b),
  named as the website names it ("Payments → Approval devices",
  `payment_tasks.rs@007dd875e:879-881`; `docs/03-vtc/payments.md:138`).
  Both entries are built in 7.1 and 7.3, because an approval device belongs to a
  community while the approver key and the VTA session belong to the agent. Read
  and settled: the community screen decides membership from the phone's own store
  and renders its sections with no VTA session (§2.2), so the section can show "Add
  this phone" and this phone's row without one; only enrolling and removing need
  the session.
- **Copy** for K1–K8 and the new frames is the frames' "Sees" column in §6.1,
  verbatim. The "Done" buttons use the app's existing `Global.Done`.
- **Platform words.** The screens and words are the same on iPhone and Android. Where
  a sentence names the biometric generally it says "Face ID or a fingerprint" (or "the
  Face ID or fingerprints on it"), on both platforms. `{{biometric}}` in a frame is
  the phone's own: on iPhone "Face ID" or "Touch ID", on Android "your fingerprint" or
  "face unlock", from react-native-keychain's `getSupportedBiometryType()` (Android
  returns `Fingerprint`, `Face` or `Iris` only for a `BIOMETRIC_STRONG` one,
  `KeychainModule.kt:405-426`), and "your phone's lock" when it returns nothing it
  names. The system prompt itself is the platform's (`LocalAuthentication` on iPhone,
  `BiometricPrompt` on Android) with Keyring's title "Approve with {{biometric}}".
  The module's iPhone-only words (`copy.ts:163-169`, "Approvals only work on an
  iPhone.", "Face ID changed, …") are replaced by A0n's and A1l's.
- **Where each screen sits:** K1–K4 under My Agent or the community screen, with the
  tab bar; K5–K8 and the new frames of Flow B open over the tabs from the scanner or
  the paste, with no tab bar and a back arrow only.
- **Accessibility, a rule on every screen from P0:** each K5 detail is one label and
  one value read together; the warning box is announced as a warning; Approve and
  Decline are 44-point targets; amounts are read in words in the currency's own
  decimals ("up to forty US dollars", "up to four thousand yen"); nothing relies on
  colour alone (the warning has an icon and words); every string comes from the
  translation files (the app's convention). 7.5 checks K5's labels and targets in
  P0; 7.6 checks every screen at the largest system text size and with a screen
  reader, in each shipped language (US-30).
- **Plain words.** An approval device is "a phone you choose to say yes to your
  payments". The words "approver", "step-up" and "handle" do not appear on a screen.

## 7. Steps and acceptance criteria

### 7.0 Tiers, lanes and order

| Tier | Exit criterion | Demo or test |
|---|---|---|
| P0 | With the approver key on Android and iPhone in place (the pre-plan [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md), a dependency) and the switch on, a member on a physical iPhone **and** a member on a physical Android phone each add their phone at a lab community (from the community screen or My Agent), approve a website payment from a scan and from a pasted link, which pays once on the simulated seller; a changed biometric set ends the key on both and "Add this phone again" recovers; a device that can't hold a key says why; a lost phone is pointed to the website; and every refusal, by the phone or by the community, sends nothing more and says why | the community-pay lab case and the refusal-codes lab case, then the physical-phone case on one iPhone and one Android phone |
| P1 | P0, plus seeing whether it was paid, the community's other phones with removal, the re-scan explanation, seller names, and large text, screen reader and every shipped language | Flows A–C and F walked through on both phones, with the unit tests |
| P2 | P1, plus the owner approving their agent's payment with their own card (D3, settled) | the own-card lab case with a `vta-mcp` agent |

| Lane | Owner | Steps |
|---|---|---|
| App | Alberto | 7.1, 7.3, 7.5, 7.6 |
| Protocol and keys | Alberto, reviewed by Brendan | 7.2, 7.4, 7.8 |
| Dependency: the approver key on Android and iPhone | the pre-plan [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md) (Brendan; built and unit-tested on `feat/android-approver-key`, open as [draft PR #54](https://github.com/tessero-pbc/tessero-keyring/pull/54), not yet merged) | 7.9 (moved) |
| Mocks | UI-UX lane | 7.1 (kit redraw) |
| P2 own-card app | Alberto (**Assumption:** the App lane's owner; fallback, same tier: Brendan) | 7.7 |

```mermaid
flowchart LR
    S1["7.1 switch, entries, paste"] --> S3["7.3 enrol, remove, add again"]
    S2["7.2 vtcApprover for payments"] --> S3
    S2 --> S4["7.4 read and check a payment"]
    S3 --> S5["7.5 approve and answer"]
    S4 --> S5
    S9["Dependency: approver key on Android and iPhone<br/>(pre-plan approver-key-android-plan, draft PR 54, not yet merged)"] -.-> S5
    S5 --> S8["7.8 lab confirmation"]
    S5 --> S6["7.6 status, other phones, a11y (P1)"]
    S6 --> S7["7.7 own card (P2)"]
    linkStyle 1 stroke-width:4px
    linkStyle 3 stroke-width:4px
    linkStyle 7 stroke-width:4px
```
The critical path is 7.2 → 7.3 → 7.5 → 7.6. 7.1 and 7.2 start together; 7.4 runs beside 7.3; 7.8 is a check after 7.5, gating nothing. The approver key on Android and iPhone is upstream of us: owned by the pre-plan [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md), status "built and unit-tested, proven on two Android phones, open as [draft PR #54](https://github.com/tessero-pbc/tessero-keyring/pull/54), not yet merged"; it must have landed before the P0 exit's runs on the two physical phones, and no step of this plan waits on it before then (the module's iPhone key serves the jest suites and the iPhone run). Fallback, same tier, if it has not landed: P0 for iPhone members only, an Android phone shown A0n (this plan's §3.3), a fallback Brendan does not want. 7.9 keeps its id as `moved`.

| PR n of N | Step | Tier | Base | Can start after |
|---|---|---|---|---|
| 1 of 9 | 7.1 | P0 | feat/agent-payments-plan | none |
| 2 of 9 | 7.2 | P0 | feat/agent-payments-plan | none |
| 3 of 9 | 7.9 | P0 | moved: the pre-plan [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md), not a PR of this plan | none |
| 4 of 9 | 7.3 | P0 | PR 2 | PR 1, PR 2 |
| 5 of 9 | 7.4 | P0 | PR 2 | PR 2 |
| 6 of 9 | 7.5 | P0 | PR 5 | PR 4, PR 5 |
| 7 of 9 | 7.8 | P0 | PR 6 | PR 6 |
| 8 of 9 | 7.6 | P1 | PR 6 | PR 6 |
| 9 of 9 | 7.7 | P2 | PR 1 | PR 8 |

### 7.1 The switch, the Payments entries and the paste (P0)

**Owner:** Alberto

`agentPaymentsSwitch.ts` and its Developer options row (§3.1); My Agent → Payments →
Approval devices; a Payments section on the community screen (`VtiCommunity.tsx`,
§6.2) with "Paste a payment link" (§3.8) and "Lost a phone?" (C0); K1–K8 redrawn
with the plan kit, and the "not drawn" frames of §6.1 drawn from the plan's copy.

- Off (the default), no Payments row or section shows, no `payments/*` task is
  sent, a `step-up` code gets today's answer, and the administrators' approver stays
  off.
- The release kill turns it off whatever the setting says.
- "Paste a payment link" reads the clipboard only when tapped.
- `agentPaymentsSwitch.test.ts` covers on, off and the kill, for both entries;
  `ApprovalDevices.test.tsx` covers K1b, C0 and the hint.

### 7.2 Reuse `vtcApprover/` for payments (P0)

**Owner:** Alberto, reviewed by Brendan

No second reader, digest, key store, statement builder or identity signer: the
module's own are extended. `ATTEST_TYPE` to `attest/0.2` (`approverStatement.ts:20`)
for `enrol` and `stepUp`; `signAsIdentity` accepts the payments document types
(§3.2); `gate.ts` and `withIdentityAgent` take the caller's switch (§3.1); the
platform-neutral words of §6.2 replace `refusalIphoneOnly` and `refusalKeyLost`; the
label of this plan's §3.3. `availability.ts` and `approverKey.ts` are the pre-plan's (this plan's §3.3):
this step changes neither.

- `vtcApproverStatement.test.ts`: `enrol` and `stepUp` statements are `attest/0.2`
  with a new `id` and `issuedAt` each time, recipient and audience the community,
  issuer not the subject; they match upstream's vectors (VTI-Q82) where they exist
  and captured ones from the lab otherwise.
- `vtcApproverIdentity.test.ts`: each payments type is signed for its purpose of
  §3.2, and a proof for the wrong purpose is refused (`agentNeedsUpdate`); no VTA
  session refuses before anything is sent; `accessRevoked` holds the agent.
- `vtcApproverKey.test.ts`: on iOS the rule admits a phone with Face ID or Touch ID
  and refuses one with neither; the label is the model name, never the device name.
- With the payments switch on and the administrators' switch off, the gate lets
  payments through and nothing else.

**Fallback:** without VTI-Q82's `attest/0.2` vectors, the statements are checked against ones captured from the lab community.

### 7.3 Enrol this phone, remove it, add it again (P0)

**Owner:** Alberto

Flow A (§3.4) through `payments/community/approvers/enrol/{start,finish}` with the
request builders beside `enrolRequest.ts` and `enrolFlow.ts`'s order; the local
"already a device" check; K1b, K2–K4, A0n, A1l, A3a, A3g, A3h and A5; Flow C: K1a,
K1c, removal with "not found" counting as removed.

Also Alberto's (companion [2026-12-20-bam](./agent-payments-plan/2026-12-20-bam.md) §2): the wording in
`packages/core/src/modules/trust-tasks/vtcApprover/screens/copy.ts` that is still
iPhone-only, so an Android phone that can now hold the key is not told it cannot:
`refusalIphoneOnly` ("Approvals only work on an iPhone.", :163-164, used by
`resultOf.ts:102,116` and `vtcApproverResultOf.test.ts`), and the "Face ID" strings
("Approve asks for Face ID.", :76; "Face ID changed, so this phone's approval key
stopped working. Set up approvals again.", :169), each in English, French and
Portuguese, to become `{{biometric}}` wording or a refusal that fits either platform.
New callers await `approverKeysAvailable()`.

- Each error code in §3.4 shows its frame; A3a, A3e, A3g and A3h send nothing.
- A phone that already holds a record for the community shows A4c without sending.
- A device that the community no longer holds is removed locally and C3 shows.
- A record from an administrator's invitation gets no "Remove" on the payments
  screens and its key is never reused or deleted by them (§3.4).
- "Add this phone again" revokes the ended approver first, then enrols a new one.
- `paymentEnrol.test.ts` covers the above with a mocked community and VTA.
- On the lab community the device then appears in the website's "Your approval devices", and after removal it does not.

### 7.4 Read and check a payment step-up (P0)

**Owner:** Alberto, reviewed by Brendan

The `step-up` flow type in `triggerLink.ts`, reached by a scan or a paste (§3.8);
`requests/show` from a fresh `did:key`; `checkShownStepUp` and `stepUpDigest` as they
are; the refusal of a link the system hands over (§3.8); the payments operation constant with the `#…` variant removed for the match;
the reads for display (§3.5 step 5).

- `vtcApproverShown.test.ts` gains a payments operation: the pinned digest, a `type`
  with and without `#request`, and the community's proof verified for
  `authentication` only (a proof for `assertionMethod` is refused).
- `paymentStepUp.test.ts`: an expired link, a non-member, a dead handle, a pasted
  non-link (B0e), a phone whose key ended (B2l), and an unknown operation type each
  refuse and send nothing; the answer of `requests/show` is kept for the life of the
  screen; a second read of a spent handle shows K8a.
- The operation type is one constant (VTI-Q80, VTI-Q81).
- A `step-up` link delivered as a deep link, as `tessero://` and as `https://`,
  shows B0x, calls neither `requests/show` nor anything else, and the same link then
  scanned or pasted opens B3 (`paymentDeepLink.test.tsx`, with the scan and paste
  cases as controls; a lab case on both phones). With the switch off it gets today's
  answer.
- A link pasted on an iPhone and on an Android phone opens B3 with no scan (lab case).

**Fallback:** with no `kind` hint and no settled addresses, the reader matches the `payments/community/pay` family by one constant, read again at each stage.

### 7.5 Approve and answer (P0)

**Owner:** Alberto

K5–K7 and the answer through `approveStepUp` (§3.6), with the warning first, the
amount from minor units in the currency's own decimals (`currencyDecimals.test.ts`:
USD, JPY, KWD and an unknown asset code), the time left from the request's
`expiresAt`, B3a, B3g, B3h, B3u and B3r with the namespaced codes.

- `approvalVersionFor` returns 0.7 with `assertionMethod`, and the answer's type, the
  purpose asked for and the purpose checked all come from it
  (`vtcApproverFlow.test.ts`, `vtcApproverIdentity.test.ts`).
- The community records the answer, and the website's "I approved it — continue"
  pays once on the simulated seller (lab case), on an iPhone and on an Android phone.
- Decline, or leaving the screen, sends nothing.
- Every K5 line comes from the payment the community returned, never from the link.
- Each refusal code of `approve-response/0.7`, namespaced, shows one of the three B3r
  screens (the refusal-codes lab case: an expired step-up, a phone removed on the
  website, a corrupted statement; `ApprovePayment.test.tsx` for the two never
  emitted), and a network failure shows B3g or B3e.
- The warning is the first item on K5a; each K5 detail is one accessible label and
  value; Approve and Decline are 44-point targets (`ApprovePayment.test.tsx`).

**Fallback:** without a test community (VTI-Q83), the lab case runs on the repo's own VTC lab stack (`vtc-lab.yml`).

### 7.6 Status, the community's other phones, and accessibility (P1)

**Owner:** Alberto

B4w, B4p, B4n (US-22) with `{cardId, reference}` and the state mapping of §3.6;
B2r (US-23); the seller's name for a seller DID (US-24); Flow F (US-27), which K4b
and C0 then open; and the large-text, screen-reader and language work (US-30).

- `paymentStatus.test.ts`: `instrumentNotFound` before the website re-sends is
  "waiting"; each `PaymentState` lands on its frame; polling stops after 5 minutes.
- A second scan of a spent handle shows B2r.
- F1 lists this community's phones; removing another phone deletes it at the
  community and not here.
- `paymentsAccessibility.test.tsx` renders every K screen at the largest text size
  with a screen reader's labels, in each shipped language.

**Fallback:** with no completion notice (VTI-Q84) or no readable status, K6 sends the member back to the website, which shows the result.

### 7.7 Own card: approve an agent's payment (P2)

**Owner:** Alberto (**Assumption:** the App lane's owner, as for 7.1; fallback, same tier: Brendan)

Settled as D3 (2026-12-20). No earlier step waits on it, and it waits until P0 and P1 are done (community cards first, 2026-12-21). The reading against the Link rail and
`payments/instruments/authorize/0.1` is done (§3.7): stage 1 runs on the simulated
rail, and a Link card is not claimed. The companion's part 3, its stage 1: Payments
for the owner's own card, the `payment.authorize` request card with proof, and its
results (Flow D).

- The VTA accepts the decision's proof and the agent's repeated `payments/pay` pays.

**Fallback:** with the card's label not in the effect (VTI-Q85), the app looks the card up; the NOT-verified line is built either way (VTI-Q86); the effect's `kind` is not validated against the task-consent pattern (VTI-Q90).

### 7.8 Lab confirmation of the signing route (P0)

**Owner:** Alberto, reviewed by Brendan

Not a gate: the route is the existing code's (§3.2). On the lab stack, record that
the lab VTA signs an `approve-response/0.7` for `assertionMethod` through
`vault/sign-trust-task`, that the persona's DID document lists that key under
`assertionMethod`, and that the community's verifier accepts the answer.

- The result is in the PR: the persona's DID document, the signed answer and the verifier's reply.
- A VTA that signs only for `authentication` shows B3u, as `agentNeedsUpdate` already says.

**Fallback:** if no lab VTA is available, the lab case of 7.5 stands for it, and the record says so.

### 7.9 The approver key on Android and iPhone: moved to the pre-plan (P0)

**Owner:** the pre-plan [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md) (Brendan)

**Moved** on 2026-12-18 by Brendan's decision: the approver key's parity is its own
pre-plan and workstream, [`docs/plans/approver-key-android-plan.md`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md) on the branch
`feat/android-approver-key`, built and unit-tested and open as [draft PR #54](https://github.com/tessero-pbc/tessero-keyring/pull/54), not yet merged.
This plan assumes it has landed (§3.3): `ApproverKeys` on iPhone and Android with the
four guarantees and the same `ApproverKeyFailure` codes; the Android key store in
`packages/react-native-attestation` (D2, closed, §5); a strong biometric and a
screen lock on both platforms, tablets admitted when capable, `notAvailable`
otherwise. Its tests (`approverKeyAndroid.test.ts`, the physical-phone key cases)
are the pre-plan's; this plan's P0 exit still runs the payment flows on a physical
iPhone and a physical Android phone (§8).

**Fallback:** if the pre-plan has not landed by the P0 exit, P0 ships for iPhone
members only and an Android phone is shown A0n's "can't keep a key" words (the
module's behaviour today, `availability.ts:8-9`); Brendan does not want this
fallback, and the Android run of the P0 exit waits for the pre-plan.

## 8. Testing

- **Unit (jest, `packages/core`, under
  `src/modules/trust-tasks/__tests__/` beside the module's own):** extended:
  `vtcApproverShown.test.ts`, `vtcApproverStatement.test.ts`,
  `vtcApproverKey.test.ts`, `vtcApproverIdentity.test.ts`, `vtcApproverFlow.test.ts`,
  `vtcApproverHolds.test.ts`; new: `agentPaymentsSwitch.test.ts`,
  `paymentEnrol.test.ts`, `paymentStepUp.test.ts`, `currencyDecimals.test.ts`,
  `paymentDeepLink.test.tsx`, `paymentStatus.test.ts` (P1), `ApprovalDevices.test.tsx`, `ApprovePayment.test.tsx`,
  `paymentsAccessibility.test.tsx` (P1). Every refusal in §3.5 and every refusal
  screen in §3.6 has a negative case and a control that passes; the payments screens
  have a case with `Platform.OS` set to `ios` and to `android` (the words of §6.2,
  A0n from `notAvailable`, A1l from `lost`). The key store's own platform cases are
  the pre-plan's (7.9, moved). `cd packages/core && yarn jest src/modules/trust-tasks/__tests__`.
- **Vectors:** the digest against `task_consent/mod.rs`'s pinned vectors (all over
  `acl/grant/0.1`, lines 1043-1062) and the browser plugin's
  (`packages/core/tests/store.step-up-approver.mjs:54-89` there; already in
  `vtcApproverShown.test.ts`); a payments operation's digest and the `attest/0.2`
  statements against ones captured from the lab, since upstream has none (checked on
  both VTI branches and trust-tasks `main`; VTI-Q82).
- **Lab:** the repo's VTC lab stack (`.github/workflows/vtc-lab.yml`) built from the
  VTI `payments` branch with `payments` and the simulated rail. Today it pins
  `VTI_REF` `2c5ecbc1…` with `FEATURES: setup,website,tsp` (:34-38), which has no
  payments code; it can be dispatched with any full commit (`-f vti-ref=`, :15), so
  7.5 dispatches it at the `payments` tip and adds the `payments` feature (`vtc-service/Cargo.toml@007dd875e:60`). That run has a card opened to a
  test group, the website's pay request, and the phone's answer: one community-pay
  case for P0, and a refusal-codes case (an expired step-up, a phone removed on the
  website, a corrupted statement). Once `payments` takes VTI #3432, a community set up
  by `vtc setup` defaults to key assurance level 2. **Assumption:** the lab sets
  `key_assurance_level = 1`; fallback, same tier: a level-2 lab community, whose
  member identities are still persona DIDs (§3.2). Run by hand first, then in the workflow. 7.8's
  record is kept in its PR.
- **Physical phones, one iPhone and one Android phone** (the Android one once the
  pre-plan has landed): enrolment and approval with the phone's biometric; the paste route from the phone's own browser (Safari,
  Chrome); a passcode or PIN alone does not open the approver key; adding a Face ID
  appearance or a fingerprint ends the key and "Add this phone again" recovers; A0n
  on a phone with no biometric set up. What is proved is the platform's lock around a
  software Ed25519 key, not hardware custody of the key itself (§3.3). Simulators and
  emulators do not prove these.
- **Not claimed:** real charges, the seller side, anything the VTA does after the
  community records the approval, level-2 approvals (`approve-response/0.8`), a
  compromised VTA (§9), and, for P2, the Link rail.
- **Not tested:** that a VTA can enrol an approver of its own (§9) is read from the
  code and has no lab case. It would show a known limit, not guard a behaviour of
  ours.

## 9. Security, privacy, migration and rollout

- **What the phone approval protects against.** A stolen or misused website login:
  the portal's sign-in key cannot sign as the member, so it cannot pay without an
  approval, enrol a device or answer a step-up.
- **What it does not protect against: a compromised member's VTA** (or whoever
  controls or administers it). The VTA holds the keys the member signs with. Read in
  the code of `payments` at `f704f2489`, not run:
  1. **It can pay without the phone.** A `payments/community/pay` signed as the
     member takes no step-up; the step-up applies only to a sign-in key
     (`trust_tasks/payment_tasks.rs`, `handle_pay`, `if delegated`).
  2. **It can enrol an approver of its own.** `approvers/enrol/{start,finish}` ask
     for the member's own signature and nothing else (`own_did_member`,
     `payment_tasks.rs`): no existing approver, no administrator, no passkey. The
     enrolment statement is signed by the new approver's own `did:key`, which anyone
     can make, and `check_distinct` (`acl/approver.rs`) refuses only a key already
     tied to the member or the community.
  3. **It can then approve** with that approver, including, if it holds the
     step-up's code, a payment the website's sign-in key asked for, and it can remove the member's real phones (`revoke` is signed as the
     member).

  So against a compromised VTA the phone approval is no defence. The same holds for
  any device or agent the VTA lets sign with that identity's entry (the
  `SignTrustTask` capability); which of a member's devices and agents hold it was not
  checked. What still limits the damage is enforced away from the phone: the card's
  group limits, seller list and governor approval at the community and its VTA.
  What may show it: an unknown device under "Your approval devices", and the
  community's audit record of the enrolment (it MAY tell administrators). The label
  is chosen by whoever enrols, so it proves nothing.
- **Accepted** by Alberto on 2026-12-21 ("phone only"), Brendan agreeing. **Untested:**
  no lab run has enrolled an approver from a VTA without a phone, or paid with a
  member-signed `pay`.
- **What the phone signs:** an approval of one payment, bound to its digest, spent
  once by the community. Never a payment, never card data.
- **The approver key:** an Ed25519 software key; on iPhone in the keychain behind
  `BIOMETRY_CURRENT_SET`, on Android sealed by a Keystore key that needs a strong
  biometric on every use and ends on an enrolment change (the pre-plan
  [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md)); never in a backup; in memory for one signature
  (this plan's §3.3). Never a hardware-resident key.
- **Not this plan: sign-in's UV key on Android.** `module/uvKey.ts:14-24` claims what
  react-native-keychain 10.0.0 does not give on Android (a 5 s window open to the
  device PIN, no end on a new fingerprint). Recorded as a separate follow-up in
  companion 2026-12-18-bam-3 §4; not changed here.
- **Signing as the member:** the member's VTA signs, through `vault/sign-trust-task`;
  the phone never holds the persona's key for this flow and checks each returned
  proof (§3.2). No extra key leaves the VTA.
- **The request's origin:** the phone verifies the community's proof on the request
  (for `authentication`) and requires its own approver to be offered, so a forged
  code cannot make it show or approve anything.
- **The clipboard:** read only when the member taps "Paste a payment link"; only a
  `step-up` link is acted on (§3.8).
- **What the community learns:** the approver's DID, its label and when it was used.
  The community records "the enrolment, naming the member and the approver, and MAY
  tell its administrators that a member enrolled one" (`enrol/finish/0.1` rule 6),
  and the label shows on the website. So the label is "Tessero Keyring — {{model}}",
  the phone's model, never the device name the person set, which often carries their
  own name (§3.3). One key per community keeps communities from linking a phone.
- **Phishing:** the phone shows only what the community returned and checks the
  binding, so a link cannot make it show one payment and approve another.
- **Liability** is unsettled upstream, so K5a and K3a carry the warning first and
  everything is behind the switch.
- **Migration and rollback:** nothing is stored before the switch is on. Turning it
  off hides the screens; enrolled approvers stay at the community until removed,
  on the website or, from P1, with Flow F.

## 10. Upstream asks and blocked on whom

Recorded here and in [`../VTI_UPSTREAM_FINDINGS.md`](../VTI_UPSTREAM_FINDINGS.md), not filed.
Questions that go to the upstream payments lead are sent by Alberto himself, with
copies to Brendan (2026-12-21).

| Ask | Id | Blocks (step, tier) | Fallback meanwhile |
|---|---|---|---|
| Upstream asked whether Keyring wants a `kind` hint on the request or keys on the operation's type address: our answer, settled as D4 on 2026-12-20, is that the type address is enough; this stays recorded, not filed | VTI-Q80 | 7.4, P0 | match the family by one constant |
| The settled addresses of the `payments/*` family, published under `trust-tasks.affinidi.com` and marked provisional (`vti-specs-payments/README.md`) | VTI-Q81 | 7.4, P0 | one constant, read again at each stage |
| Wallet test vectors: the operation digest has pinned vectors (`task_consent/mod.rs`, all over `acl/grant/0.1`); still wanted are a community-pay operation with its `boundTo` and `attest/0.2` `enrol` and `stepUp` statements, of which none exist on either VTI branch or in trust-tasks `main` (checked 2026-12-18) | VTI-Q82 | 7.2, P0 | the pinned digest vectors and captured statements |
| A test community with a simulated seller that a phone can reach: upstream has offered one (the 17 Dec Keyring ask) and the 18 Dec status update describes an end-to-end test with a simulated seller; accepted as D5 on 2026-12-20 | VTI-Q83 | 7.5, P0 | the repo's VTC lab stack |
| A notice to the approving device when the payment is paid or refused; the member-readable status task answers it for a member who asks | VTI-Q84 | 7.6, P1 | K6 sends the member back to the website |
| The card's `label` and `lastFour` in the `payment.authorize` effect's detail | VTI-Q85 | 7.7, P2 | look the card up |
| The VTA guide says an unverified seller waits for the owner; the code refuses it | VTI-Q86 | 7.7, P2 | build the NOT-verified line either way |
| A "Copy link" control beside "Open it in your wallet", or the link shown as text (`link.trustoverip.org` has no DNS record today, so tapping it opens nothing) | VTI-Q87 | 7.4, P0: nothing; the member presses and holds the link to copy it | paste the link (§3.8) |
| A way for the community to tell a member's approval device that a payment waits (the hand-off is pull-only) | VTI-Q88 | G2, US-29, P2 (not claimed) | scan or paste as today |
| An administrator can remove a member's payment approver through `auth/step-up/approver/revoke` (it checks only the subject), though the payments spec says no administrator is involved: which is intended? | VTI-Q89 | 7.6, P1 (Flow F's list can change without the member) | F1 re-reads the list each time it opens |
| `payment.authorize` fails the task-consent `kind` pattern `^[a-z][a-zA-Z0-9]*$` | VTI-Q90 | 7.7, P2 | the phone does not validate `kind` against the pattern |
| A member removed from a community keeps their stored payment approvers, which count again if they are admitted again: intended? | VTI-Q91 | 7.5, P0 (US-36, words only) | B3r's words cover both a removed phone and a removed member |

VTI-Q4 (is borrowing a persona's key the expected way to sign as the member?) no
longer touches this plan: payments does not borrow, the VTA signs (§3.2), and
`vault/sign-trust-task` picks `assertionMethod` for `approve-response` and
`task-consent/decision` (`vta-sdk/src/trust_task_proof/purpose.rs@007dd875e:126-131`).

**Blocked on whom.** P0's Android run waits on the pre-plan
[`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md) (Brendan's workstream, built and open as [draft PR #54](https://github.com/tessero-pbc/tessero-keyring/pull/54), needs the merge; same-tier fallback
in 7.9); P2 waits on no decision, only on P1 being done in order (D3 is settled). No step waits on an upstream answer: each ask has a
fallback.

## 11. Review index

| Companion | What it holds |
|---|---|
| [2026-12-18-al.md](./agent-payments-plan/2026-12-18-al.md) | How this plan was researched and checked, the mocks, and the own-card design for the P2 option |
| [2026-12-18-bam.md](./agent-payments-plan/2026-12-18-bam.md) | The check of this plan against the VTI branch tip and the 17 and 18 Dec upstream documents, the reworked personas and stories and what follows from them, and what was not verified |
| [2026-12-18-bam-2.md](./agent-payments-plan/2026-12-18-bam-2.md) | The second independent review and its disposition: the plan rebased on the existing `vtcApprover` module, Android and iPhone parity, the same-phone route, and the new bad-day stories |
| [2026-12-18-bam-3.md](./agent-payments-plan/2026-12-18-bam-3.md) | The key's parity moved to the pre-plan [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md) and D2 closed; the real routes for a device that can't hold a key; every open item of the plan and its companions inventoried and settled, assumed or left open; the mocks' defects frame by frame |
| [2026-12-21-bam.md](./agent-payments-plan/2026-12-21-bam.md) | The review before merge: the compromised-VTA risk stated in full, the approval-version interface and upstream's level-2 approval, the refusal of direct payment links, what is shared with keyring-wallet #1574, and the findings left as proposals |
| [2026-12-20-bam.md](./agent-payments-plan/2026-12-20-bam.md) | The approval key proven on two Android phones (Android 13 and 17), what stays unproven, the two strings that still say iPhone only, and the settling of D3, D4 and D5 (the own-card app is P2) |
