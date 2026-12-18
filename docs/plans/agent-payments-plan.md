# Agent payments — approving community-card payments first, behind a developer switch

**Status:** Proposed. For Brendan's review: community cards first, behind a developer switch, and a question on Tessero as a standalone Agent Pay app (D3).
<!-- plan-format: tiers -->
<!-- plan-ui: yes -->
**Scope:** Tessero Keyring as a member's approval device for community-card payments on the VTI `payments` branch, behind a developer switch; then, if agreed, Tessero as the owner's app for a card held by their own VTA.
**Companions:** [`agent-payments-plan/`](./agent-payments-plan/) — review index in §11
**Parent / related:** [`agent-connect-plan.md`](./agent-connect-plan.md) (a person's own AI agent), [`push-notifications-plan.md`](./push-notifications-plan.md)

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
Tessero Keyring, behind a developer switch, together with the screen where a
member adds this phone as their approval device. (An approval device is a phone a
member has told their community to trust to say yes to their payments; nothing is
ever paid from it.) A second use, Tessero as the owner's app for a card held by
their own VTA, is drawn and planned as the option for P2, and is the question we
would like Brendan's view on (D3). (§1, §3)

**Who this is for** (§1.1)

- Member: an adult in a group at a community that holds a card; pays on the community's website and approves on their phone. They may have only a phone, belong to several communities, lose a phone, or meet a code they did not expect.
- Owner: holds a card at their own VTA and lets their AI agent pay with it, within limits they set (the P2 option; not claimed until D3).
- Tester: turns on the developer switch and runs the flow against a test community, with no real money.
- Not for: a community's governors. Their approvals do not come to this phone. Large text, a screen reader and the member's own language are a rule on every screen, not a persona.
- Stories: 30; 21 in P0, 5 in P1, 4 in P2.

```mermaid
flowchart LR
    A["Developer options:<br/>Agent payments on"] --> B["Community screen → Payments<br/>(or My Agent → Payments)"]
    B --> C["Add this phone<br/>at a community (Face ID)"]
    C --> D["On the community's website:<br/>Pay with this card"]
    D --> E["Website shows a code:<br/>scan it, or open it on this phone"]
    E --> F["Approve a payment:<br/>warning, card, group, seller, ceiling"]
    F -->|Approve, Face ID| G["Back on the website:<br/>I approved it — continue"]
    G --> H["The community pays once"]
    F -->|Decline| I["Nothing is paid"]
    F -->|The community refuses it| J["A plain message:<br/>nothing was paid"]
```
The member's journey in P0: switch on, add this phone once, then approve each payment the website asks about. The website, not the phone, finishes the payment. (§6.1)

![Keyring screens K1–K4: Approval devices; the empty list; the Remove this phone at Riverside FC confirm sheet; Which community?; Add this phone as an approval device at Riverside FC; the same with the Face ID prompt; This phone now approves your Riverside FC payments; five devices already; already a device](./agent-payments-plan/screens/c1-keyring-approval-devices.png)

Adding this phone as a payment approval device (K1–K4), in the Tessero theme. (§6.2)

![Keyring screens K5–K8: Approve a payment, up to 40.00 USD at sportshop.example with Club card visa 4242 for Under-10 coaches; the same with Face ID; Approved, go back to the website; Declined, nothing will be paid; code expired; phone not set up, with Add this phone; not a member of this community in Keyring](./agent-payments-plan/screens/c2-keyring-approve-a-payment.png)

Approving a payment from a scanned code (K5–K8). (§6.2)

![The community's member portal V1–V3: Cards your groups may spend with Pay with this card and Your approval devices; the pay form; the approve-on-your-phone panel with a QR code and I approved it, continue; Paid](./agent-payments-plan/screens/c3-portal.png)

The community's own website as the VTC's `admin-ui` code draws it today (V1–V3): the member's side. These are not Tessero screens; they show where the phone comes in. (§2.1)

![The community's operator console V4–V5: the Club card page with its limits, the Under-10 coaches group and its sellers, a payment waiting for a governor; and the Open to a group form](./agent-payments-plan/screens/c4-console.png)

The community's administrator console (V4–V5), also the VTC's code: how a card is opened to a group with its own limits and sellers, and where a payment outside them waits. (§2.1)

The mocks are PNG strips drawn by the UI-UX lane, not the plan kit's SVGs; the companion says why and how they were made, and a step regenerates them with the kit (§6.2). **K1–K8 are being revised** to match the stories: the warning moves to the top of the approval, the amount follows the currency's own decimals, the community name comes first when adding a phone, and the "start the payment again" screen is new. The frames marked "not drawn" in §6.1 (A3g, A3h, A5, B2v, B2r, B3g, B3r, B4w, B4p, B4n, F1–F2, G1–G2) have their words but no picture yet; the strips above still show the earlier versions. (§6.1, §6.2)

**Walk through it.** Flow A: 1. the member opens their community's screen and its Payments section (or My Agent → Payments → Approval devices, K1b); 2. taps "Add this phone" (from My Agent they first pick the community, K2, unless they are in only one); 3. confirms with Face ID (K3a, K3b); 4. sees "This phone now approves your Riverside FC payments." (K4a). Flow B: 1. on the community's website they pay with the card and see a code (V1b, V2); 2. scan it, or tap "Open it in your wallet" on the same phone, and see the payment with the shared-card warning first (K5a); 3. approve with Face ID (K5b); 4. see "Approved. Go back to the website and press "I approved it — continue"." (K6); 5. press it on the website, which pays once (V3). A decline (K7), an expired code (K8a), a phone not set up (K8b), a non-member (K8c), a request that can't be confirmed as the community's, a community that can't be reached, or a community that refuses the approval each end with nothing paid. A member can also remove a lost phone (Flow C). (§6.1)

The phone never holds a card number, never pays and never signs a payment: it signs an approval of one exact payment, which the community spends once. The community decides who may spend, and its VTA decides how much and where. (§3, §9)

<details><summary>How it works underneath</summary>

```mermaid
sequenceDiagram
    participant B as Member's browser
    participant K as Tessero Keyring
    participant C as Community (VTC)
    participant W as Community's VTA
    participant S as Seller
    B->>C: payments/community/pay, with maxAmount
    C-->>B: refused: step-up request + hand-off handle
    B-->>K: the member scans the step-up code
    K->>C: auth/step-up/requests/show (handle), from a fresh did:key
    C-->>K: approve-request 0.5 (bound to the payment, signed by the community) + the payment
    Note over K: verifies the community's proof; checks this phone is offered; shows warning, card, group, seller, ceiling; Face ID
    K->>C: approve-response 0.7, signed as the member, approver statement
    C-->>K: recorded, or a refusal code
    B->>C: the same pay request again
    C->>W: payments/pay under the group's mandate
    W->>S: quote, then pay with a one-time token
    W-->>C: paid
    C-->>B: paid
```
One payment from the website. Keyring's part is the scan to "recorded"; only the community's VTA and the seller handle the payment token. (§3.4–§3.6)

</details>

**How we'll know it works**

| Claim | Proved by | Runs where | Status |
|---|---|---|---|
| A member enrols this phone and approves a website payment, which pays once | the community-pay lab case | the repo's VTC lab stack, then a physical phone | not run |
| A request that is expired, not signed by the community, for another community, not offering this phone, or bound to a different payment is refused, and nothing is sent | unit tests on the step-up reader and the community-proof check | jest, `packages/core` | not written |
| The approval is accepted by the community's own verifier, signed with the right kind of key | the key spike, the lab case, and test vectors from upstream (VTI-Q82) | lab | not run |
| Amounts show in the currency's own decimals (JPY 0, USD 2, KWD 3) | unit test on the amount formatter | jest | not written |
| Every refusal the community can give shows its own words and sends nothing more | a lab case for the refusal codes, and unit tests | lab, jest | not written |
| With the switch off, nothing new appears and a step-up code gets today's answer | unit test on the switch | jest | not written |

**Where it stands:** proposed. The VTI `payments` branch is a draft that Affinidi keeps off `main`, its task addresses are provisional, and no money moves (test mode or a simulated seller only). The plan was written against upstream commit `f3c303394` and re-checked at the branch tip `007dd875e` on the same day; the approval protocol P0 uses is unchanged between them (companion 2026-12-18-bam). P0 starts with a short spike that settles which key signs the approval (D1); D2 is the other decision P0 waits on. (§1, §2, §10)

**Open decisions**

| Question | Recommendation | Who decides | By when, or what it blocks |
|---|---|---|---|
| D1. Which key signs as the member's identity at the community? The approval must be signed with a different kind of key than every other message (`assertionMethod` against `authentication`), and a VTA that splits those keeps the first inside the VTA | Run the spike first (7.8). If the one key the phone already borrows from the VTA each session (`vtaKeys.ts`) is listed for both, borrow it; if not, have the VTA sign the approval, which keeps P0 in its tier | Brendan and Alberto | 7.8, then 7.2, P0 |
| D2. Which key is the phone's payment approver? | A new key per community, used for nothing else, so communities and the VTA cannot link one key across them. It must be a software Ed25519 key, because the community's rules rule out a hardware-resident one | Brendan and Alberto | 7.2, P0 |
| D3. Should Tessero Keyring also be a standalone Agent Pay app for a person's own card at their own VTA? | Yes, as P2 after the community flow, behind the same switch: the design and mocks are ready (companion). The Owner persona is not claimed until this is agreed. **Brendan's view wanted.** | Brendan | 7.7, P2 |
| D4. Answer upstream's question on a `kind` hint on a payment step-up (VTI-Q80) | Say that keying on the operation's type address is enough for P0, as upstream's own baseline; a hint is welcome later, not needed | Brendan and Alberto | 7.5 (fallback is the baseline) |
| D5. Accept upstream's offer of a test community with a simulated seller (VTI-Q83) | Yes, accept it now; our own lab case still runs first | Alberto | 7.6 lab run (fallback exists) |

**Decisions made**

| Decision | Who | When | Why |
|---|---|---|---|
| Every part of this ships behind a developer switch, off by default | Alberto | 2026-12-18 | the branch is a draft and liability for a shared card is unsettled |
| The community-card flow comes first; the own-card app is the P2 option | Alberto | 2026-12-18 | the branch's guide already names Keyring as the member's device, and the community flow is the smaller, self-contained piece |
| The personas are Member, Owner and Tester; a community governor is not a persona, and accessibility is a rule | Brendan | 2026-12-18 | governors' approvals never reach this phone; the Tester is who turns the switch on |
| The Owner persona stays in the plan but is not claimed until D3 is agreed | Brendan | 2026-12-18 | the own-card app is only an option |
| Seeing whether a payment was paid (US-22) is P1; a history, a waiting notice and large text, screen reader and translation (US-28 to US-30) stay as stated assumptions in P2, P2 and P1 | Brendan | 2026-12-18 | no source asks for them yet; each has a same-tier fallback (§1.1) |

**Not doing:** paying from the phone, holding any card data, the community's own website or console (they are the VTC's), administrators approving "waiting for a governor" payments on the phone, real money. (§1)

---

<!-- plan-part: precision -->

> **Precision part: for implementers and agents.** Complete, exact and normative:
> implement from this part. Sections are numbered, and a bare `§n` means this
> plan's section n.

## 1. Scope, non-goals and baseline

**In scope (P0, P1).** Tessero Keyring as a member's payment approval device at a
community (VTC) that holds a payment card: a developer switch; enrolling, listing and
removing payment approvers (`payments/community/approvers/*`); reading a community's
operation-bound step-up from a `step-up` trigger link (a scan, or the same-phone
link), checking it, showing the payment, and answering it with
`auth/step-up/approve-response/0.7`; and, in P1, reading where the payment then
stands (`payments/community/status/0.1`).

**The P2 option, pending D3.** Tessero Keyring as the owner's app for a card held by
the owner's own VTA: approving an agent's payment (`payment.authorize`), limits,
budgets, freezing and history. Its design and mocks exist from the same research
(companion, part 3); this plan schedules only its first step, and only if Brendan
agrees.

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
  works upstream (§5) but Keyring holds none; K8b is decided from the request's own
  list of offered approvers (§3.5).
- A card several administrators of the owner's own VTA govern (a community
  instrument at a VTA). On such a card a waiting payment goes to every
  administrator; a phone may receive one, and showing it is left to the P2 option.
- Real money. Every test uses Stripe test mode or the simulated rail.
- Minors. Keyring is an 18+ app, so there is no minor persona.

**What this plan does not claim.** It does not claim that the approver key is held in
phone hardware (the community's rules rule that out, §3.3), nor that the VTI
`payments` branch is stable (it changes daily and says its drafts may change without
a version bump). It does not claim anything about the Stripe Link rail or
`payments/instruments/authorize/0.1`, which the P2 option has not been re-read
against (§3.7).

**Baseline.**

| What | Where | Commit |
|---|---|---|
| Tessero Keyring | `tessero-pbc/tessero-keyring`, `release/tessero` | `70b905e7e` (2026-12-18) |
| VTI with payments, the plan written at | `OpenVTC/verifiable-trust-infrastructure`, branch `payments` | `f3c303394` (2026-12-18), 63 commits ahead of `main` by GitHub's compare, no pull request |
| VTI with payments, re-checked at | the same branch | `007dd875e` (2026-12-18): 62 commits after `f3c303394`; 68 ahead and 2 behind `main` by GitHub's compare, recomputed 2026-12-18 |
| Mock theme | `release/tessero` | `9228f28ad` (2026-12-16) |

Between the two upstream commits the specifications and code this plan's P0 uses
(`payments/community/approvers/*`, `pay`, `mine`, `payment_approvers.rs`,
`bound_step_up.rs`, the hand-off) are unchanged in behaviour; what changed is listed
in the companion 2026-12-18-bam (§1 there) and touches this plan only at the P2
option and at the key rules of §3.2. A clone's own `origin/main` can be stale: the
counts above are GitHub's, not a local `git rev-list`.

### 1.1 User stories

**Personas:** Member: an adult in a group at a community that holds a card; pays on the community's website and approves on their phone; may have only a phone, several communities, a lost phone or a code they did not expect (Keyring is an 18+ app) · Owner: holds a card at their own VTA and lets their AI agent pay with it within limits they set (P2 option, not claimed until D3) · Tester: turns on the developer switch and runs the flow with a test community and no real money. **Not for:** a community's governors, whose approvals never reach this phone (an approver here "never answers an administrative act"). **Rule on every screen, not a persona:** large text, a screen reader and the member's own language (§6.2).

**Basis.** Each story is grounded in a source or is an assumption: US-1 to US-14 and US-17 to US-27 rest on the plan, the 17 Dec Keyring ask, the 18 Dec status update or the upstream tip (the companion 2026-12-18-bam lists the basis for each); US-28, US-29 and US-30 are assumptions, each with a same-tier fallback in its row.

| Story id | Persona | Story | Tier | Acceptance | Flow | Step / test |
|---|---|---|---|---|---|---|
| US-1 | Tester | As a Tester, I want to turn agent payments on in Developer options, so that I can try them before they are released | P0 | With the switch on, My Agent shows a Payments row and a community screen shows a Payments section; with it off, nothing new shows | E | 7.1, `agentPaymentsSwitch.test.ts` |
| US-2 | Member | As a Member, I want to add this phone as my approval device at a community without asking an administrator, so that I can pay from its website the same day | P0 | K4a shows "This phone now approves your Riverside FC payments." and the community lists the device | A | 7.3, `paymentApprover.test.ts`, lab case |
| US-3 | Member | As a Member, I want to approve on my phone a payment I started on the website, so that a stolen browser login cannot spend | P0 | After Approve and Face ID, the website's "I approved it — continue" pays once | B | 7.5, lab case |
| US-4 | Member | As a Member, I want to see the community, card, group, seller and the most I will pay, in the currency's own decimals (JPY none, USD two, KWD three), so that I approve what will really be paid | P0 | K5a names all five, and the amount has the currency's own number of decimals, from the payment the community received | B3 | 7.5, `ApprovePayment.test.tsx`, `currencyDecimals.test.ts` |
| US-5 | Member | As a Member, I want to decline a payment I did not start, or simply walk away, so that I know nothing is paid | P0 | K7 "Declined. Nothing will be paid." on Decline, and leaving the screen sends nothing | B3d | 7.5, `ApprovePayment.test.tsx` |
| US-6 | Member | As a Member, I want to see how long the request has left and be told when it has expired, so that I start again in time | P0 | K5a shows the time left from the request's own expiry; K8a, and nothing sent, when it has run out (also while K5a is open) | B2x, B3 | 7.4 and 7.5, `communityStepUp.test.ts`, `ApprovePayment.test.tsx` |
| US-7 | Member | As a Member scanning where this phone is not set up, I want to be taken through setup and told to start the payment again, so that I can still pay | P0 | K8b with "Add this phone" leads through K3a to A5 "Now start the payment again on Riverside FC's website." | B2n, A5 | 7.3 and 7.4, `communityStepUp.test.ts`, `paymentApprover.test.ts` |
| US-8 | Member | As a Member, I want a code from a community I am not in to be refused, so that nothing is sent to a stranger | P0 | K8c, and nothing is sent | B2m | 7.4, `communityStepUp.test.ts` |
| US-9 | Member | As a Member with five devices already, I want to be told to remove one, so that I know why adding failed | P0 | K4b | A4b | 7.3, `paymentApprover.test.ts` |
| US-10 | Member | As a Member whose phone is already a device there, I want to be told so before anything is asked, so that I do not add it twice | P0 | K4c, found on the phone before enrolment starts | A4c | 7.3, `paymentApprover.test.ts` |
| US-11 | Member | As a Member whose agent cannot be reached, I want to be told and to try again, so that a failure is not silent | P0 | A3e or B3e shows that the agent was not reached, and nothing was sent | A3e, B3e | 7.3 and 7.5, `paymentApprover.test.ts` |
| US-12 | Member | As a Member, I want a request bound to a different payment than the one shown to be refused, so that what I approve is what is paid | P0 | The phone refuses and sends nothing when the recomputed binding does not match | B2b | 7.4, `communityStepUp.test.ts` |
| US-13 | Member | As a Member who lost a phone, I want to remove a device, so that it can no longer approve | P0 | K1c confirms, then the device is gone from K1a; a device the community no longer knows counts as removed | C | 7.3, `ApprovalDevices.test.tsx` |
| US-14 | Member | As a Member paying on the phone itself, I want "Open it in your wallet" to open Keyring at the approval, so that I need no second device to scan | P0 | The link opens K5a with no scan | B0 | 7.4, `communityStepUp.test.ts` |
| US-15 | Owner | As an Owner, I want to approve my agent's payment with my own card with Face ID, so that nothing is paid that I did not expect | P2 | D3 "Approved. Your agent can pay this now." after Face ID | D | 7.7, not claimed, because P2 waits on D3 |
| US-16 | Owner | As an Owner, I want to set limits and budgets and freeze my card, so that my agent spends only within them | P2 | Companion part 3, P-7 to P-12 | D | not claimed, because P2 waits on D3 and its steps are in the companion |
| US-17 | Member | As a Member adding a phone, I want to see which community I am adding it for, so that I approve for the right one | P0 | K2 is skipped when I am in one community or start from that community's screen, and K3a names the community | A2, A3 | 7.3, `ApprovalDevices.test.tsx` |
| US-18 | Member | As a Member adding a phone, I want to be told in plain words what an approval device can and cannot do, so that I know nothing is paid from my phone | P0 | K3a says what an approval device is and that nothing is ever paid from this phone | A3 | 7.3, `ApprovalDevices.test.tsx` |
| US-19 | Member | As a Member, I want to know the request really comes from my community, so that a fake code cannot fool me | P0 | A request whose community proof does not verify shows B2v and sends nothing | B2v | 7.4, `communityProof.test.ts` |
| US-20 | Member | As a Member, I want to see the shared-card liability warning first, in words I can act on, so that I know the risk before I approve | P0 | The warning is the first item on K5a and is also on K3a | B3, A3 | 7.5, `ApprovePayment.test.tsx` |
| US-21 | Member | As a Member whose approval the community refuses (expired, this phone no longer set up, invalid), I want to be told which and what to do, so that I am not left guessing | P0 | B3r shows its own words for each refusal and says nothing was paid | B3r | 7.5, `ApprovePayment.test.tsx`, the refusal-codes lab case |
| US-22 | Member | As a Member after approving, I want to see whether it was paid, so that I need not go and check | P1 | K6 changes to "Paid." or "Not paid." from the community's status; in P0 the instruction to go back to the website stands | B4w, B4p, B4n | 7.6, `ApprovePayment.test.tsx` |
| US-23 | Member | As a Member who scans again after the app was closed, I want to be told why the code no longer works, so that I start the payment again | P1 | B2r "This code was already opened. Start the payment again on the website." | B2r | 7.6, `communityStepUp.test.ts` |
| US-24 | Member | As a Member paying a seller that is a DID rather than a web address, I want to see the seller's identity, so that I know who is paid | P1 | K5a shows the seller's name when the target is a seller DID, and its host otherwise | B3 | 7.6, `ApprovePayment.test.tsx` |
| US-25 | Member | As a Member whose community cannot be reached, I want to be told it is the community and not my agent, so that I try the right thing | P0 | A3g or B3g names the community, and nothing was sent | A3g, B3g | 7.3 and 7.5, `paymentApprover.test.ts`, `ApprovePayment.test.tsx` |
| US-26 | Member | As a Member with no session at my VTA, I want to be told to reconnect, so that I know why nothing happens | P0 | A3h or the matching step of B says to reconnect, and nothing was sent | A3h | 7.3, `paymentApprover.test.ts` |
| US-27 | Member | As a Member, I want to see which phones can approve at a community and remove one that is not this phone, so that I know where my approvals can come from | P1 | F1 lists this community's phones and F2 removes another one | F | 7.6, `ApprovalDevices.test.tsx` |
| US-28 | Member | As a Member, I want to see what I approved and when, so that I can spot something I did not do | P2 | G1 lists each approval with community, seller, ceiling and time. **Assumption:** no source asks for it; fallback: the community's own website lists payments | G1 | not claimed, because it is an assumption with no source and no step |
| US-29 | Member | As a Member, I want to be told when a payment is waiting, without scanning, so that I need not watch the website | P2 | G2 shows a notice "A payment at Riverside FC is waiting for your approval." **Assumption:** depends on the push plan; fallback: scan or open the link as today | G2 | not claimed, because it waits on the push plan and has no source |
| US-30 | Member | As a Member, I want to use large text, a screen reader and my own language, so that I can approve without help | P1 | At the largest system text size and with a screen reader, every K screen reads and works, and its words come from the translation files. **Assumption:** no source in the plan asks for translation; fallback: English only in P0 | A, B, C, F | 7.6, `paymentsAccessibility.test.tsx` |

A second device for the same member is a state the community handles (up to five
devices, each approving on its own), so US-9 and US-27 are its stories. A payment
that waits for a governor is the console's, not the phone's: the phone's part ends
at K6 either way, or, from P1, at the status shown in B4p or B4n.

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
  asks by the payment's `reference`.
- **An invited approver.** "A step-up approver or passkey an administrator invited
  you to enrol approves your payments too" (`docs/03-vtc/payments.md`).
- **Where the tasks live.** The specifications "are published under an authority
  of their own (`https://trust-tasks.affinidi.com`, provisional)"
  (`vti-specs-payments/README.md`).

### 2.2 Tessero Keyring (at `70b905e7e`)

Paths are under `packages/core/src/modules/trust-tasks/` unless they start with
`packages/`.

| What | Where | What it does today | What this plan needs |
|---|---|---|---|
| Step-up reader | `module/stepUp.ts`, `stepUpRequestOf` | Accepts a step-up from the phone's own VTA, within a session, answered `didSigned` | Refuses a community's request three ways: `notFromTheAgent` (line 172), `boundStepUp` (169), `evidenceUnsupported` (179) |
| Step-up answer | `module/stepUp.ts`, `approveResponsePayload` | Builds 0.2/0.5/0.6/0.7 answers with `evidence: {kind: "didSigned"}` | An `approverSigned` answer with a statement |
| Proof purpose | `module/proofPurpose.ts`, `purposeForDocumentType`, `ATTESTATION_SLUGS` | `auth/step-up/approve-response` is signed for `assertionMethod`, every other document for `authentication` | Reused as it is for every document this plan sends (§3.2) |
| Trigger links | `module/triggerLink.ts` | Reads sign-in and claim links offline; endpoints from the sender's DID document | A `step-up` flow type |
| Persona keys | `module/vtaKeys.ts`, `module/VtiIdentityStore.ts` | A community identity is a `did:webvh` the VTA minted; one signing key per persona (`vtaKeyIds: {signing, keyAgreement}`); the phone borrows it each session over `keys/export-secret/0.1`, into memory only | Signing the enrolment and the answer as the member (D1) |
| Community screen | `screens/VtiCommunity.tsx` (route `Screens.VtiCommunity`, in `navigators/VtaStack.tsx`); reached by `openCommunityFrom` in `screens/CommunityCardDetails.tsx`; under Settings → "My VTA" when agent connect is on (`myVtaRoute`, `module/vtiLinks.ts`) | A member's screen for one community, with Polls, Badges, Rooms and Directory sections each shown `membership ? <…Section/>`, and Leave | A Payments section beside them (§6.2) |
| My Agent | `screens/MyAgent.tsx`, `navigators/MyAgentStack.tsx` | The agent's own screen | A Payments row: the list of this phone's approval devices across communities |
| Developer switches | `module/confirmItsYouFlag.ts`; `packages/core/src/modules/rooms/roomNameWritingSwitch.ts` | A saved developer setting applied at start-up, and a release kill | The Agent payments switch (§3.1) |
| Payments | none | Nothing calls a `payments/*` task | Everything in §3 |

## 3. Design

### 3.1 The switch

`agentPaymentsSwitch.ts`, built like `confirmItsYouFlag.ts`: off by default; turned on
from Settings → Developer options → "Agent payments (test)"; a release kill
(`AGENT_PAYMENTS_REMOTE_OFF`) that wins over the setting. Off: My Agent shows no
Payments row, a community screen shows no Payments section, no `payments/*` task is
sent, and the scanner answers a `step-up` code as it answers any unknown flow today
("This code needs a newer version of the app.").

### 3.2 Signing as the member (conditional on D1)

Every document the phone sends the community in this flow is issued by the member's
identity at that community and proved by a key of that identity's DID document, with
the proof purpose the document's type calls for, taken from `purposeForDocumentType`
(`proofPurpose.ts`) and never chosen by hand:

| Document | Proof purpose | Why |
|---|---|---|
| `approvers/enrol/start`, `enrol/finish`, `list`, `revoke`; `requests/show` (signed by a fresh `did:key`); `payments/community/status`; `vtc/groups/list/0.2` | `authentication` | the spec examples carry `"proofPurpose": "authentication"` |
| `auth/step-up/approve-response/0.7` | `assertionMethod` | it is in vta-sdk's `ATTESTATION_SLUGS` (`vta-sdk/src/trust_task_proof/purpose.rs`); `vtc-service/src/trust_tasks/step_up_response_tasks.rs`: "made for `assertionMethod`, by a key the signer lists under `assertionMethod`" |
| The approver statement (`attest/0.2`) | `authentication`, by the approver's own `did:key` | `acl/approver.rs`, `verify_statement` |

**The fact the borrowed-key route rests on.** At key assurance level 2 a VTA lists
two roles for a persona: `attestation`, listed under `assertionMethod`, custody
`VtaOnly`, and `operational`, listed under `authentication` (`vta-key-roles/src/registry.rs`;
`docs/02-vta/data-rooms.md`). Keyring holds one signing key per persona. So the
phone can sign every document with the borrowed key only when the persona's DID
document lists that key under both relationships (what a level-1 persona does); at
level 2 the key for the approval may not be exportable at all. Which one Keyring's
VTA-minted personas have today is settled by the spike (7.8), not assumed.

With D1 as recommended after the spike: if the borrowed key is listed for both,
the phone signs everything with it (`vtaKeys.ts`); otherwise the phone signs the
other documents with the borrowed key and asks the VTA to sign the approval-response
(a VTA signing task, for example the `keys/sign-document` task the key-role registry
names; `vta-service/tests/it/vault_sign_trust_task_purpose.rs` exercises a VTA
signing a Trust Task for a purpose). With no VTA session the persona is unavailable:
the step stops and shows A3h, and nothing is sent.

### 3.3 The approver key (conditional on D2)

With D2 as recommended: one key per community, generated on the phone, its
`did:key` the approver's DID, used for nothing else. It is never a key of the
member's DID document (the community refuses that, `approverNotDistinct`). Its
label is "Keyring — {{device name}}", cut to 64 characters (`PaymentApproverLabel`).

**It is an Ed25519 `did:key`.** The community accepts nothing else
(`common.schema.json`, `PaymentApproverDid`; `verify_statement`: "issuer is not an
Ed25519 did:key"). Secure Enclave and StrongBox keys are P-256, so a hardware-resident
approver key is ruled out by the specification, not by a lab run. The key is therefore
a software key, held in the app's encrypted storage and released to the signer only
after a Face ID check on each use.

**Assumption:** "after Face ID on each use" is enforced by Keyring itself (a prompt
before the storage read), not by the operating system binding the key to the
biometric. **Why:** a non-extractable P-256 key cannot be the approver key, and
Ed25519 is not offered by the platform key stores. **Fallback, same tier:** the same
storage with the app's own lock as the gate, and the real-phone test (§8) states what
it then proves.

### 3.4 Enrolling this phone

1. **Locally first.** If this phone already holds a live approver record for this
   community, show A4c at once; nothing is sent. A fresh key per enrolment means the
   community will never answer `approverAlreadyBound` for it, so this answer cannot
   come from the server (upstream defines it as "bound already, here, to anyone, or
   was bound and removed" for a DID).
2. `payments/community/approvers/enrol/start/0.1`, payload `{}`, signed as the
   member (§3.2); the answer opens a short-lived, single-use enrolment and carries
   its id and a challenge.
3. The approver key signs `auth/step-up/approver/attest/0.2` with
   `{purpose: "enrol", subject: <member DID>, audience: <community DID>,
   challenge, boundTo: <enrollmentId>}`, recipient the community, Face ID first. The
   statement document meets the checks the community makes (`acl/approver.rs`,
   `verify_statement`; attest 0.2's policy):
   - the issuer is the approver's Ed25519 `did:key`, and not the subject;
   - the proof is made for `authentication` and is over the statement as sent;
   - `recipient` and `payload.audience` are both the community's DID;
   - `issuedAt` is present and falls inside the enrolment's lifetime (the community
     allows 60 seconds of clock skew either side, `acl/approver.rs`);
   - the statement's `id` is new: a statement is spent once.
4. `payments/community/approvers/enrol/finish/0.1` with
   `{enrollmentId, approverDid, label, statement}`, signed as the member. The answer
   is the bound approver `{approverDid, label, enrolledAt}`; the phone records the
   community DID, the approver DID and the key's id.
5. Errors map to K4b (`tooManyApprovers`), A3g (the community could not be reached),
   A3e (the VTA could not be reached), A3h (no VTA session), and A4e for
   `enrollmentNotFound`, `statementInvalid`, `approverNotDistinct` and
   `approverAlreadyBound` should it ever come. When this enrolment was started from
   a scan (K8b), the end is A5, not "Done": the hand-off handle was spent by the
   read (§3.5), so the payment has to be started again.

List uses `approvers/list/0.1` (up to five). Remove uses `approvers/revoke/0.1
{approverDid}`; a `payments:approverNotFound` answer means the community no longer
holds the approver, which counts as removed: the phone then drops its own record and
key and shows C3, so "Try again" cannot loop. Removing this phone also deletes its
approver key.

### 3.5 Reading and checking a payment step-up

1. The scanner (or the same-phone link) gives a trigger link whose `_type` is
   `/vti/flow/step-up/0.1`. `triggerLink.ts` reads it; `_exp` past → K8a.
2. `_from` must be a community where the member holds an identity
   (`VtiIdentityStore`); otherwise K8c, and nothing is sent.
3. The phone resolves `_from`, and sends `auth/step-up/requests/show/0.1` with the
   handle `_id`, signed by a fresh `did:key` made for this read. Every dead handle
   answers the same `notFound` → K8a. **A handle answers once:** the read spends it,
   so the phone keeps the answer in memory for the life of the screen. If the app is
   closed after the read, a second scan finds the handle dead and shows B2r (P1;
   P0 shows K8a), and the member starts the payment again on the website.
4. The answer carries the community-signed `auth/step-up/approve-request/0.5` and
   the operation exactly as the community received it. The phone checks:
   - **the community's proof:** the document's proof verifies against the community's
     DID document, and its issuer is `_from`; otherwise B2v;
   - `recipient` and `subject` are the member's identity there;
   - not expired, by the request's own `expiresAt`, which wins over the link's `_exp`
     (the shorter of the two is shown);
   - `sessionId` absent and `boundTo` present;
   - `accepts` includes `approverSigned`, **and** `approvers` (present exactly when
     `accepts` lists `approverSigned`) contains this phone's approver DID for this
     community; otherwise K8b. This also catches an approver removed on the
     portal; the local record is then dropped;
   - `boundTo` equals the digest recomputed from the returned operation and the
     request's `challenge` (§3.5 step 8);
   - the operation's type is the `payments/community/pay` family (one constant,
     VTI-Q80, VTI-Q81).

   A failed check refuses with B2b (or B2v, K8b, K8a as above), and nothing is sent.
5. For display, the phone reads `payments/community/mine/0.1` as the member (label,
   brand, last four for `cardId`), and the group's name from `vtc/groups/list/0.2`
   (signed by the member, as the portal does; the list is capped at 100 groups,
   `groups-api.ts`: `limit: 100`). `MemberCard` carries `groupId` only. A group not
   in the list shows as "Your group". **Assumption:** the member's group is among
   the first 100; fallback, same tier: "Your group" always.
6. The community's `reason` wording, if any, is not shown: everything on K5a comes
   from the operation, and the community's own wording is unverified.
7. A target that is a seller DID (`did:…?surface=…&point=…`) shows its host-like
   label in P0 and the seller's name in P1 (US-24).

8. **The binding digest.** `vti-common/src/task_consent/mod.rs`, `domain_digest`
(lines 115–137; pinned vectors at 1039–1062, e.g. `domain_digest(b"vtc/step-up/v1\0",
"https://trusttasks.org/spec/acl/grant/0.1", {role: admin, did: did:key:z6MkA},
Some("chal"))` is `zQmc1qnh2HJTpPzHCsPV81Dred9WPgqRKBooU7WYZdGqJEi`): SHA-256 over
the domain bytes `vtc/step-up/v1\0`, a 64-bit big-endian length and the operation's
type URI (exactly the `type` that `requests/show` returns), a 64-bit big-endian
length and the RFC 8785 canonical form of the payload, then the challenge's bytes as
salt; the result is a multihash (`0x12 0x20` and the hash), base58btc, prefixed `z`.
The pinned vectors are the first test of the implementation.

`stepUp.ts` keeps today's rules for the phone's own VTA; the community reader is a
second entry point with the checks above, so neither weakens the other.

### 3.6 Answering

- **Approve** (Face ID first): `auth/step-up/approve-response/0.7`, issuer and proof
  the member's identity (§3.2, for `assertionMethod`), recipient the community,
  `issuedAt` set, payload `{subject, challenge, decision: "approved", evidence:
  {kind: "approverSigned", statement}}`, where `statement` is `attest/0.2` with
  `purpose: "stepUp"`, the same subject and audience, the request's `challenge` and
  `boundTo`, signed by the approver key under the rules of §3.4 step 3 (a new `id`,
  `issuedAt` inside the request's lifetime). Sent to the community directly, never
  through the website (VTI-LNK-131). The answer `recorded` → K6.
- **Refusals.** The community can answer with one of `challengeUnknown`,
  `challengeExpired`, `subjectMismatch`, `approverUnauthorized`, `statementInvalid`,
  `approverNotBound`, `noGate`, `assertionInvalid`, `acrUnsatisfied`
  (`approve-response/0.7`). They map to three screens: `challengeUnknown` and
  `challengeExpired` → B3r expired; `approverNotBound` (and `approverUnauthorized`,
  for a phone removed elsewhere) → B3r not set up, with "Add this phone" (the local
  record is dropped); everything else → B3r invalid. A network failure is B3g (the
  community) or B3e (the agent).
- **Decline or walking away:** nothing is sent; the step-up lapses within five
  minutes; K7 on Decline.
- **After the answer.** P0: K6 sends the member back to the website, which shows the
  result. P1: the phone reads `payments/community/status/0.1`, signed as the member,
  by the `reference` in the operation's payload; before the portal re-sends the pay
  request it finds nothing, so it shows "Waiting for Riverside FC to pay…" (B4w) and
  asks again for a short time, then "Paid." (B4p) or "Not paid." (B4n).

### 3.7 The P2 option (conditional on D3)

The owner's flow for a card at their own VTA: the VTA sends the owner's phone a
`task-consent/request` with the effect `payment.authorize`; the phone shows the
seller, amount, card and whether the seller's identity is verified; an approval is
a `task-consent/decision` with the phone's proof, and becomes a one-payment mandate
the agent then uses. Its full design (screens P-1 to P-14, effects, limits, budgets,
freezing, history, proof forms, tests) is in the companion, part 3, and its first
step is 7.7. The branch tip adds a Stripe Link rail and
`payments/instruments/authorize/0.1`, in which the owner's application hands the
return state and code to the VTA, and an approval for a Link card happens in Link,
not in Keyring. The design in the companion has not been re-read against them, so
step 7.7 starts with that reading (§7.7).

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
  (D2): one key would then appear at the VTA and at every community, linking them.
- **A hardware-resident approver key** is ruled out: the approver must be an Ed25519
  `did:key` (§3.3).
- **A new VTA task that signs for the phone** is not the first choice while a
  borrowed persona key can sign every document (D1); it is the fallback for the
  approval itself when the spike finds that key is not listed for `assertionMethod`.
- **An administrator's invitation** is not built by this plan. It was the enrolment
  route before `approvers/enrol` existed; upstream still accepts it, so an invited
  approver of a member counts at payment time and appears in the request's
  `approvers` (not in `approvers/list`). Keyring holds none, so a phone judges
  itself from the request's `approvers` list and its own records.
- **Starting with the own-card app** is the alternative to D3's order; the community
  flow goes first because it is smaller and the branch's own guide asks for it.
- **A signed "denied" answer on Decline** is allowed by the specification
  (`didSigned`) and would be auditable; this plan sends nothing, as the 17 Dec
  Keyring ask says, and the step-up lapses.

## 6. UX: screens, states, copy, accessibility

### 6.1 Flow walkthroughs

Screens are the PNG strips in [`agent-payments-plan/screens/`](./agent-payments-plan/screens/), by their K or V number. K1–K8 are being revised: frames marked "revised" keep their strip's number but have new or changed words, and frames marked "not drawn" have words and no picture yet.

#### Flow A: Add this phone as an approval device

**Who:** Member
**Entry:** the Payments section on a community's screen, "Add this phone" (the community is known, A2 is skipped); My Agent → Payments → Approval devices, "Use this phone at a community"; or K8b "Add this phone"
**Preconditions:** the switch is on; the member holds an identity at the community
**Stories:** US-2, US-7, US-9, US-10, US-11, US-17, US-18, US-20, US-25, US-26, US-30

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| A1 | K1b (strip c1) | "Approval devices", "This phone doesn't approve payments at any community yet.", "Use this phone at a community" | taps "Use this phone at a community" | lists the communities the member is in | A2 | 7.3, `ApprovalDevices.test.tsx` |
| A2 | K2 (strip c1) | "Which community?", the communities, "Cancel" | taps "Riverside FC" | none; skipped when the member is in one community or came from that community's screen | A3 | 7.3, `ApprovalDevices.test.tsx` |
| A3 | K3a (strip c1, revised) | "Who answers for spending on a shared card isn't settled yet. Approve only payments you started.", "Add this phone as an approval device at Riverside FC?", "An approval device is a phone you choose to say yes to your payments.", "You'll approve payments you start on Riverside FC's website with this phone. Nothing is ever paid from this phone.", "Add this phone", "Cancel" | taps "Add this phone" | checks locally for an existing record; borrows the persona key; `enrol/start` | A3f | 7.3, `paymentApprover.test.ts` |
| A3f | K3b (strip c1) | the Face ID prompt | looks at the phone | generates the approver key; signs the statement; `enrol/finish` | A4, or A5 when started from a scan | 7.3, `paymentApprover.test.ts` |
| A3e | not drawn | "Tessero Keyring couldn't reach your agent. Nothing was added. Try again." | taps "Try again" | none was sent | A3 | 7.3, `paymentApprover.test.ts` |
| A3g | not drawn | "Tessero Keyring couldn't reach Riverside FC. Nothing was added. Try again." | taps "Try again" | none was sent | A3 | 7.3, `paymentApprover.test.ts` |
| A3h | not drawn | "Tessero Keyring isn't connected to your agent right now. Reconnect, then try again." | taps "Done" | nothing was sent | end | 7.3, `paymentApprover.test.ts` |
| A4 | K4a (strip c1) | "This phone now approves your Riverside FC payments.", "Done" | taps "Done" | records the approver | end | 7.3, lab case |
| A4b | K4b (strip c1) | "You have five approval devices at Riverside FC already. Remove one first." | taps "Done" | none | end | 7.3, `paymentApprover.test.ts` |
| A4c | K4c (strip c1) | "This phone is already an approval device at Riverside FC." | taps "Done" | none; found from this phone's own record before `enrol/start` | end | 7.3, `paymentApprover.test.ts` |
| A4e | not drawn | "Riverside FC didn't add this phone. Try again." | taps "Done" | the key is deleted | end | 7.3, `paymentApprover.test.ts` |
| A5 | not drawn | "This phone now approves your Riverside FC payments. Now start the payment again on Riverside FC's website.", "Done" | taps "Done" | records the approver; the scanned code is not reused | end | 7.3, lab case |

**Alternate states:** empty A1 · error A3e, A3g, A3h, A4e · waiting A3f (the prompt, then "Adding this phone…" on the button) · expired A4e (an enrolment that lapsed) · cancel A2 or A3 "Cancel" leads back to A1 (from a community screen, back to it) · permission denied: a refused Face ID leaves A3 with nothing sent

*Assumption (A3h):* the "Reconnect" path reuses My Agent's existing way to reopen the VTA session; this plan does not add one. **Fallback, same tier:** the words only, with "Done", as drawn above.

#### Flow B: Approve a payment started on the website

**Who:** Member
**Entry:** the website's step-up code, scanned on the QR Code tab; or the "Open it in your wallet" link on the same phone (B0)
**Preconditions:** the switch is on; this phone is an approval device at the community (else B2n)
**Stories:** US-3, US-4, US-5, US-6, US-7, US-8, US-11, US-12, US-14, US-19, US-20, US-21, US-22, US-23, US-24, US-25, US-30

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| B0 | V2 (strip c3) | the website's "Scan this code with your wallet app. …", "Open it in your wallet" | taps the link on the same phone | opens Keyring at B2 | B2 | 7.4, `communityStepUp.test.ts` |
| B1 | V2 (strip c3) | the code | scans it on the QR Code tab | `triggerLink.ts` reads it | B2 | 7.4, `communityStepUp.test.ts` |
| B2 | none (the scanner's busy state) | the scanner, busy | waits | §3.5 steps 2–6 | B3 | 7.4, `communityStepUp.test.ts` |
| B2x | K8a (strip c2) | "This code has expired. Start the payment again on the website.", "Done" | taps "Done" | nothing sent | end | 7.4, `communityStepUp.test.ts` |
| B2n | K8b (strip c2) | "This phone isn't an approval device at Riverside FC yet.", "Add this phone" | taps "Add this phone" | none | A3 | 7.4, `communityStepUp.test.ts` |
| B2m | K8c (strip c2) | "You're not a member of this community in Keyring.", "Done" | taps "Done" | nothing sent | end | 7.4, `communityStepUp.test.ts` |
| B2b | not drawn | "This request doesn't match the payment. Nothing was approved.", "Done" | taps "Done" | nothing sent | end | 7.4, `communityStepUp.test.ts` |
| B2v | not drawn | "We couldn't confirm this request is from Riverside FC. Nothing was approved.", "Done" | taps "Done" | nothing sent | end | 7.4, `communityProof.test.ts` |
| B2r | not drawn | "This code was already opened. Start the payment again on the website.", "Done" | taps "Done" | nothing sent | end | 7.6, `communityStepUp.test.ts` |
| B3 | K5a (strip c2, revised) | "Who answers for spending on a shared card isn't settled yet. Approve only payments you started.", "Riverside FC asks", "Approve a payment", "Up to 40.00 USD" (in the currency's own decimals), Seller "sportshop.example" (P1: the seller's name when the target is a seller DID), Card "Club card · visa ···· 4242", Group "Under-10 coaches", "The seller sets the price. Riverside FC pays only if it's no more than this.", "2 min left", "Approve", "Decline" | taps "Approve" | Face ID | B3f | 7.5, `ApprovePayment.test.tsx`, `currencyDecimals.test.ts` |
| B3f | K5b (strip c2) | the Face ID prompt | looks at the phone | signs the statement and the answer; sends it | B4, or B3r when refused | 7.5, `ApprovePayment.test.tsx` |
| B3d | K7 (strip c2) | "Declined. Nothing will be paid.", "Done" | taps "Decline", then "Done"; or leaves the screen | nothing sent | end | 7.5, `ApprovePayment.test.tsx` |
| B3e | not drawn | "Tessero Keyring couldn't reach your agent. Nothing was approved. Try again." | taps "Try again" | none was sent | B3 | 7.5, `ApprovePayment.test.tsx` |
| B3g | not drawn | "Tessero Keyring couldn't reach Riverside FC. Nothing was approved. Try again." | taps "Try again" | none was sent | B3 | 7.5, `ApprovePayment.test.tsx` |
| B3r | not drawn | the community refused as expired: "This code has expired. Start the payment again on the website."; as not set up: "This phone isn't set up at Riverside FC any more. Add it again, then start the payment again.", "Add this phone"; as invalid: "Something went wrong. Nothing was paid. Start the payment again on the website.", "Done" | taps "Done" or "Add this phone" | the answer's refusal code picks the words (§3.6); not set up drops the local record | end, or A3 | 7.5, `ApprovePayment.test.tsx`, the refusal-codes lab case |
| B4 | K6 (strip c2) | "Approved. Go back to the website and press "I approved it — continue".", "Done" | goes back to the website | the community recorded the approval | B5 | 7.5, lab case |
| B4w | not drawn | P1: "Waiting for Riverside FC to pay…" | waits | asks `payments/community/status` | B4p, B4n | 7.6, `ApprovePayment.test.tsx` |
| B4p | not drawn | P1: "Paid.", "Done" | taps "Done" | none | end | 7.6, `ApprovePayment.test.tsx` |
| B4n | not drawn | P1: "Not paid. Nothing was charged.", "Done" | taps "Done" | none | end | 7.6, `ApprovePayment.test.tsx` |
| B5 | V3 (strip c3) | the website's "Paid." | none | the community pays once | end | 7.5, lab case |

**Alternate states:** empty: none, because the screen opens only for a read request · error B2b, B2v, B3e, B3g, B3r · waiting B2 (and B3f; B4w in P1) · expired B2x, B2r, and a code that expires while B3 is open answers as B2x · cancel B3d · permission denied: a refused Face ID leaves B3 with nothing sent; a non-member B2m

*Assumption (B4n, B4p):* the status answer says whether the payment is waiting, paid or refused; its exact fields and the wording above are settled when 7.6 starts, by reading `payments/community/status/0.1`. **Fallback, same tier:** B4 as drawn; the website shows the result.

#### Flow C: Remove this phone

**Who:** Member
**Entry:** the Payments section on a community's screen, or My Agent → Payments → Approval devices, "Remove" on a row
**Preconditions:** this phone is an approval device at the community
**Stories:** US-13, US-30

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| C1 | K1a (strip c1) | "Riverside FC", "This phone · added 18 Dec", "Remove" | taps "Remove" | none | C2 | 7.3, `ApprovalDevices.test.tsx` |
| C2 | K1c (strip c1) | "Remove this phone at Riverside FC?", "It will stop approving your Riverside FC payments. To approve there again, you'll add this phone as a new device.", "Remove", "Cancel" | taps "Remove" | `approvers/revoke`; deletes the key; a "not found" answer counts as removed | C3 | 7.3, `ApprovalDevices.test.tsx` |
| C3 | K1b (strip c1) | the list without Riverside FC | none | none | end | 7.3, `ApprovalDevices.test.tsx` |
| C2e | not drawn | "Riverside FC didn't remove this phone. Try again." | taps "Try again" | the key is kept | C2 | 7.3, `ApprovalDevices.test.tsx` |

**Alternate states:** empty C3 · error C2e (a community that can't be reached; not for "not found") · waiting C2 ("Removing…" on the button) · expired: none, because removal has no deadline · cancel C2 "Cancel" leads to C1 · permission denied: none, because removal asks no Face ID

#### Flow D: Approve an agent's payment with my own card (P2 option)

**Who:** Owner
**Entry:** a consent request from the owner's own VTA, under Requests
**Preconditions:** D3 agreed; a card at the owner's VTA; the agent may ask to pay
**Stories:** US-15, US-16

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| D1 | o3 left | "Research helper asks to pay", "12.50 USD", "To "Example Books"", "The seller's identity is verified.", "With Everyday card ending 4242", "Expires in 4 min", "Approve", "Decline" | taps "Approve" | Face ID | D2 | 7.7, not claimed, because P2 waits on D3 |
| D2 | o3 right | "Approve paying 12.50 USD to Example Books" | looks at the phone | signs the decision with proof | D3 | 7.7, not claimed, because P2 waits on D3 |
| D3 | o4 left | "Approved. Your agent can pay this now." | none | the VTA records a one-payment mandate | end | 7.7, not claimed, because P2 waits on D3 |
| D3d | o4 middle | "Declined. Nothing was paid." | none | the VTA cancels the payment | end | 7.7, not claimed, because P2 waits on D3 |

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
**Entry:** the Payments section on a community's screen, "Approval devices"
**Preconditions:** the switch is on; the member holds an identity at the community; the VTA is reachable
**Stories:** US-27, US-30

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| F1 | not drawn | "Phones that approve your Riverside FC payments", rows "This phone · added 18 Dec" and "Keyring — Pixel 8 · added 12 Dec", "Remove" on the other phone | taps "Remove" on another phone | `approvers/list` signed as the member | F2 | 7.6, `ApprovalDevices.test.tsx` |
| F2 | not drawn | "Remove "Keyring — Pixel 8" at Riverside FC?", "It will stop approving your Riverside FC payments. The phone itself isn't changed.", "Remove", "Cancel" | taps "Remove" | `approvers/revoke {approverDid}` signed as the member; a "not found" answer counts as removed | F3 | 7.6, `ApprovalDevices.test.tsx` |
| F3 | not drawn | the list without that phone | none | none | end | 7.6, `ApprovalDevices.test.tsx` |
| F2e | not drawn | "Riverside FC didn't remove it. Try again." | taps "Try again" | none | F2 | 7.6, `ApprovalDevices.test.tsx` |

**Alternate states:** empty F1 shows only this phone's row (a member with no other phone) · error F2e, and A3g's words when the list can't be read · waiting F2 ("Removing…") · expired: none, because removal has no deadline · cancel F2 "Cancel" leads to F1 · permission denied: none, because removal asks no Face ID

*Why this phone may remove another:* `approvers/revoke` is signed as the member and names any live approver of the member's by DID (§2.1); an approver does not have to sign for itself. An approver an administrator invited does not appear in this list (§5).

#### Flow G: What I approved, and a waiting notice (P2, assumptions)

**Who:** Member
**Entry:** the Payments section on a community's screen, "What I approved"; or a notification
**Preconditions:** the switch is on; for G2, the push plan delivers it
**Stories:** US-28, US-29

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| G1 | not drawn (wording assumed) | "What I approved", rows "sportshop.example · up to 40.00 USD · 18 Dec 14:03" | reads | reads the phone's own record of approvals | end | not claimed, because it is an assumption with no source |
| G2 | not drawn (wording assumed) | "A payment at Riverside FC is waiting for your approval.", "Open" | taps "Open" | opens B2 | B2 | not claimed, because it waits on the push plan |

**Alternate states:** empty G1 "You haven't approved any payments yet." · error: none, because both read what the phone already holds · waiting: none · expired: none · cancel: leaving G1 changes nothing · permission denied: a notification the member has turned off simply does not show

### 6.2 Screens, copy and accessibility

- **The mocks** are PNG strips drawn by the UI-UX lane: K1–K8 (strips c1, c2) in the
  Tessero theme at `9228f28ad`, and the VTC's own portal and console (c3, c4)
  rendered from `admin-ui` at `f3c303394` with its stylesheets and en-US
  formatting. The P2 option's screens are o1 to o7. They were drawn before #39 moved
  the plan kit to the Tessero theme, so they are not yet kit SVGs; step 7.1 includes
  redrawing K1–K8 with the kit. K1–K8 are being revised for the stories: K3a and
  K5a (the warning first, an approval device explained, the currency's decimals,
  the time left from the request's expiry), K2 (skipped when the community is
  known), K6 (instruction first; P1: the status), and new frames drawn when 7.1 runs
  (A3g, A3h, A5, B2v, B2r, B3g, B3r, B4w, B4p, B4n, F1–F3).
- **Where Payments sits.** Primary: a "Payments" section on the community's own
  screen (`VtiCommunity.tsx`), beside Polls, Badges, Rooms and Directory, shown for a
  member (`membership ? …`) while the switch is on, with "Add this phone" (or this
  phone's row and "Remove" once added) and "Approval devices" for Flow F. Secondary:
  My Agent → Payments, the list across communities (K1b). **Assumption:** both
  entries are built in 7.1 and 7.3, because an approval device belongs to a community
  while the approver key and the VTA session belong to the agent. **Fallback, same
  tier:** My Agent → Payments only, with K2 always shown.
- **Copy** for K1–K8 and the new frames is the frames' "Sees" column in §6.1,
  verbatim. Frames marked "not drawn" carry copy defined here and not yet drawn. The
  "Done" buttons use the app's existing `Global.Done`.
- **Where each screen sits:** K1–K4 under My Agent or the community screen, with the
  tab bar; K5–K8 and the new frames of Flow B open over the tabs from the scanner or
  the link, with no tab bar and a back arrow only.
- **Accessibility, a rule on every screen:** each K5 detail is one label and one
  value read together; the warning box is announced as a warning; Approve and Decline
  are 44-point targets; amounts are read in words in the currency's own decimals ("up
  to forty US dollars", "up to four thousand yen"); nothing relies on colour alone
  (the warning has an icon and words); every screen works at the largest system text
  size and with a screen reader; every string comes from the translation files, with
  English the only language shipped in P0 (US-30).
- **Plain words.** An approval device is "a phone you choose to say yes to your
  payments". The words "approver", "step-up" and "handle" do not appear on a screen.

## 7. Steps and acceptance criteria

### 7.0 Tiers, lanes and order

| Tier | Exit criterion | Demo or test |
|---|---|---|
| P0 | With the switch on, a member adds this phone at a lab community (from the community screen or My Agent), approves a website payment from a scan or the same-phone link, which pays once on the simulated seller; removes a lost phone; and every refusal, by the phone or by the community, sends nothing more and says why | the community-pay lab case and the refusal-codes lab case, then one run on a physical phone |
| P1 | P0, plus seeing whether it was paid, the community's other phones with removal, the re-scan explanation, seller names, and large text, screen reader and translation | Flows A–C and F walked through on a phone, with the unit tests |
| P2 | P1, plus the owner approving their agent's payment with their own card (D3) | the own-card lab case with a `vta-mcp` agent |

| Lane | Owner | Steps |
|---|---|---|
| App | Alberto | 7.1, 7.3, 7.5, 7.6 |
| Protocol and keys | Alberto, reviewed by Brendan | 7.8, 7.2, 7.4 |
| Mocks | UI-UX lane | 7.1 (kit redraw) |
| P2 option | not named until D3 | 7.7 |

```mermaid
flowchart LR
    S8["7.8 key spike"] --> S2["7.2 signing and approver key"]
    S1["7.1 switch and entries"] --> S3["7.3 enrol and remove"]
    S2 --> S3
    S2 --> S4["7.4 read, check, same-phone link"]
    S3 --> S5["7.5 approve and answer"]
    S4 --> S5
    S5 --> S6["7.6 status, other phones, a11y (P1)"]
    S1 --> S7["7.7 own card (P2, D3)"]
    linkStyle 0 stroke-width:4px
    linkStyle 2 stroke-width:4px
    linkStyle 4 stroke-width:4px
    linkStyle 6 stroke-width:4px
```
The critical path is 7.8 → 7.2 → 7.3 → 7.5 → 7.6. 7.8 and 7.1 can start together; 7.4 runs beside 7.3.

| PR n of N | Step | Tier | Base | Can start after |
|---|---|---|---|---|
| 1 of 8 | 7.8 | P0 | feat/agent-payments-plan | none |
| 2 of 8 | 7.1 | P0 | feat/agent-payments-plan | none |
| 3 of 8 | 7.2 | P0 | PR 1 | PR 1 |
| 4 of 8 | 7.3 | P0 | PR 3 | PR 2, PR 3 |
| 5 of 8 | 7.4 | P0 | PR 3 | PR 3 |
| 6 of 8 | 7.5 | P0 | PR 5 | PR 4, PR 5 |
| 7 of 8 | 7.6 | P1 | PR 6 | PR 6 |
| 8 of 8 | 7.7 | P2 | feat/agent-payments-plan | PR 2 |

### 7.1 The switch and the Payments entries (P0)

**Owner:** Alberto

`agentPaymentsSwitch.ts` and its Developer options row (§3.1); a Payments row on My
Agent that opens Approval devices; a Payments section on the community screen
(`VtiCommunity.tsx`, §6.2); K1–K8 redrawn with the plan kit, and the "not drawn"
frames of §6.1 drawn from the plan's copy.

- Off (the default), no Payments row or section shows, no `payments/*` task is
  sent, and a `step-up` code gets today's answer.
- The release kill turns it off whatever the setting says.
- `agentPaymentsSwitch.test.ts` covers on, off and the kill, for both entries.

### 7.2 Signing as the member, and the approver key (P0)

**Owner:** Alberto, reviewed by Brendan

Conditional on D1 and D2, and on the result of 7.8. A signer that issues and proves a
document as the member's identity at a given community, with the proof purpose from
`purposeForDocumentType` (§3.2), using the borrowed persona key (VTI-Q4) or, where 7.8
found the approval's key is not listed for `assertionMethod`, the VTA's signature for
the approval; and the per-community approver key (§3.3) with its statement builder
for `attest/0.2` (§3.4 step 3).

- A document signed this way verifies against the persona's DID document for its
  proof purpose; one with no VTA session is refused before anything is sent.
- The approver key is an Ed25519 `did:key`, never a key of the persona's DID
  document, differs per community, and is released only after a Face ID check.
- The statement builder produces a new `id` and an `issuedAt` each time, with
  recipient and audience the community's DID and issuer not the subject
  (`signAsMember.test.ts`, `approverStatement.test.ts`).
- Statements for `enrol` and `stepUp` match upstream's vectors (VTI-Q82) where they
  exist, and captured ones from the lab otherwise.

**Fallback:** without VTI-Q82's `attest/0.2` vectors, the statements are checked against ones captured from the lab community.

### 7.3 Enrol this phone, and remove it (P0)

**Owner:** Alberto

Flow A (§3.4): the local "already a device" check, enrol start and finish, the record
of the approver, K1b, K2–K4, A3g, A3h and A5; and Flow C: K1a, K1c, removal with
"not found" counting as removed.

- Each error code in §3.4 shows its frame; A3e, A3g and A3h send nothing.
- A phone that already holds a record for the community shows A4c without sending.
- A device that the community no longer holds is removed locally and C3 shows.
- On the lab community the device then appears in the portal's "Your approval devices", and after removal it does not.

### 7.4 Read and check a payment step-up, and the same-phone link (P0)

**Owner:** Alberto, reviewed by Brendan

The `step-up` flow type in `triggerLink.ts` (a scan and the "Open it in your wallet"
link, B0), `requests/show`, and every check in §3.5, as a reader separate from
`stepUpRequestOf`; the digest of §3.5 step 8.

- `communityStepUp.test.ts`: an expired link, a request past its own `expiresAt`,
  another community, a non-member, a wrong recipient, a missing `approverSigned`, this
  phone's approver absent from `approvers`, a `boundTo` that does not match, and an
  unknown operation type each refuse and send nothing.
- `communityProof.test.ts`: a request whose proof does not verify against the
  community's DID document, and one issued by someone other than `_from`, each show B2v.
- The digest reproduces the pinned vectors of `task_consent/mod.rs` and matches the
  browser plugin's for the same operation (VTI-Q82).
- The operation type is one constant (VTI-Q80, VTI-Q81).
- The result of `requests/show` is kept for the life of the screen; a second read of a spent handle shows K8a.
- Tapping the link on the same phone opens B2 with no scan.

**Fallback:** with no `kind` hint and no settled addresses, the reader matches the `payments/community/pay` family by one constant, read again at each stage.

### 7.5 Approve and answer (P0)

**Owner:** Alberto

K5–K7 and the answer (§3.6), with the warning first, the amount from minor units in
the currency's own decimals (`currencyDecimals.test.ts`: USD, JPY, KWD and an unknown
asset code), the time left from the request's `expiresAt`, B3g and B3r.

- The community records the answer, and the website's "I approved it — continue"
  pays once on the simulated seller (lab case).
- Decline, or leaving the screen, sends nothing.
- Every K5 line comes from the payment the community returned, never from the link.
- Each refusal code of `approve-response/0.7` shows one of the three B3r screens
  (the refusal-codes lab case: an expired step-up, a phone removed on the portal, and
  a corrupted statement), and a network failure shows B3g or B3e.
- The warning is the first item on K5a (`ApprovePayment.test.tsx`).

**Fallback:** without a test community (VTI-Q83), the lab case runs on the repo's own VTC lab stack (`vtc-lab.yml`).

### 7.6 Status, the community's other phones, and accessibility (P1)

**Owner:** Alberto

B4w, B4p, B4n (US-22); B2r (US-23); the seller's name for a seller DID (US-24); Flow F
(US-27); and the large-text, screen-reader and translation work and test (US-30).

- After an approval the phone shows "Paid." or "Not paid." from
  `payments/community/status`, and with no answer yet, "Waiting for Riverside FC to pay…".
- A second scan of a spent handle shows B2r.
- F1 lists this community's phones; removing another phone deletes it at the
  community and not here.
- `paymentsAccessibility.test.tsx` renders every K screen at the largest text size
  with a screen reader's labels.

**Fallback:** with no completion notice (VTI-Q84) or no readable status, K6 sends the member back to the website, which shows the result.

### 7.7 Own card: approve an agent's payment (P2)

**Owner:** not named until D3

Conditional on D3. First, read the companion's design against the branch tip's Link
rail and `payments/instruments/authorize/0.1` (§3.7) and record what changes. Then
the companion's part 3, its stage 1: Payments for the owner's own card, the
`payment.authorize` request card with proof, and its results (Flow D).

- The VTA accepts the decision's proof and the agent's repeated `payments/pay` pays.

**Fallback:** with the card's label not in the effect (VTI-Q85), the app looks the card up; the NOT-verified line is built either way (VTI-Q86).

### 7.8 Key spike: which keys sign what (P0)

**Owner:** Alberto, reviewed by Brendan

The first P0 step. On a lab VTA, mint a persona the way Keyring does and read its DID
document. Record which verification relationships list the persona's signing key
(`assertionMethod`, `authentication`, both or neither), whether `keys/export-secret`
hands the phone a key that is listed for `assertionMethod`, and which key assurance
level the lab VTA runs. Then sign an `approve-response/0.7` for a lab community with
the borrowed key and see whether the community's verifier accepts it.

- The result is in the PR: the persona's DID document, the two answers, and the verifier's reply.
- D1 is then stated as a fact in §3.2 and its fallback is chosen: the borrowed key signs everything, or the VTA signs the approval.
- If neither route can sign the approval, P0 cannot start; this is raised with Brendan before 7.2.

**Fallback:** if no lab VTA is available, read the key-role registration code (`vta-key-roles/src/registry.rs`) and the persona-minting code, and begin 7.2 on the VTA-signs route, which is correct at either key level.

## 8. Testing

- **Unit (jest, `packages/core`):** `agentPaymentsSwitch.test.ts`,
  `signAsMember.test.ts`, `approverStatement.test.ts`, `paymentApprover.test.ts`,
  `communityStepUp.test.ts`, `communityProof.test.ts`, `currencyDecimals.test.ts`,
  `ApprovalDevices.test.tsx`, `ApprovePayment.test.tsx`,
  `paymentsAccessibility.test.tsx`, under `src/modules/payments/__tests__/` (new
  module). Every refusal in §3.5 and every refusal screen in §3.6 has a negative case
  and a control that passes. `cd packages/core && yarn jest src/modules/payments`.
- **Vectors:** the operation digest against `task_consent/mod.rs`'s pinned vectors
  and the browser plugin's `vtcStepUpBoundTo`; the statements against upstream's
  (VTI-Q82, if published) or captured ones.
- **Lab:** the repo's VTC lab stack (`.github/workflows/vtc-lab.yml`) built from the
  VTI `payments` branch with `payments` and the simulated rail, a card opened to a
  test group, the portal's pay request, and the phone's answer: one community-pay
  case for P0, and a refusal-codes case (an expired step-up, a phone removed on the
  portal, a corrupted statement). Run by hand first, then in the workflow. The key
  spike (7.8) is run by hand and its result kept in its PR.
- **Physical phone:** Face ID on the approval and the enrolment, and that the approver
  key is released only after Face ID, which is what is proved: the key is a software
  Ed25519 key, so the test does not prove hardware custody (§3.3). Simulators do not
  prove these.
- **Not claimed:** real charges, the seller side, anything the VTA does after the
  community records the approval, and, for P2, the Link rail.

## 9. Security, privacy, migration and rollout

- **What the phone signs:** an approval of one payment, bound to its digest, spent
  once by the community. Never a payment, never card data.
- **The approver key:** an Ed25519 software key, held in the app's encrypted storage
  and released after Face ID on each use (§3.3); never a hardware-resident key.
- **The borrowed persona key** is already fetched into memory each session for
  sign-in and vetting (D1); this plan adds uses, not a new copy. If 7.8 finds it is
  not listed for the approval, the VTA signs the approval and no extra key leaves it.
- **The request's origin:** the phone verifies the community's proof on the request
  and requires its own approver to be offered, so a forged code cannot make it
  show or approve anything.
- **What the community learns:** the approver's DID and label and when it was used.
  One key per community keeps communities from linking a phone (D2).
- **Phishing:** the phone shows only what the community returned and checks the
  binding, so a link cannot make it show one payment and approve another.
- **Liability** is unsettled upstream, so K5a and K3a carry the warning first and
  everything is behind the switch.
- **Migration and rollback:** nothing is stored before the switch is on. Turning it
  off hides the screens; enrolled approvers stay at the community until removed
  (from another phone, with Flow F, if this one is gone).

## 10. Upstream asks and blocked on whom

Recorded here and in [`../VTI_UPSTREAM_FINDINGS.md`](../VTI_UPSTREAM_FINDINGS.md), not filed.

| Ask | Id | Blocks (step, tier) | Fallback meanwhile |
|---|---|---|---|
| Is borrowing a persona's key the expected way to sign as the member (asked for vetting; this adds payments, where the approval needs `assertionMethod`)? | VTI-Q4 | 7.8 and 7.2, P0 | borrow where the persona lists the key for both; otherwise the VTA signs the approval |
| Upstream asked whether Keyring wants a `kind` hint on the request or keys on the operation's type address: our answer is that the type address is enough (D4) | VTI-Q80 | 7.4, P0 | match the family by one constant |
| The settled addresses of the `payments/*` family, published under `trust-tasks.affinidi.com` and marked provisional (`vti-specs-payments/README.md`) | VTI-Q81 | 7.4, P0 | one constant, read again at each stage |
| Wallet test vectors: the operation digest has pinned vectors (`task_consent/mod.rs`); still wanted are a community-pay operation with its `boundTo` and `attest/0.2` `enrol` and `stepUp` statements | VTI-Q82 | 7.2 and 7.4, P0 | the pinned digest vectors and captured statements |
| A test community with a simulated seller that a phone can reach: upstream has offered one (the 17 Dec Keyring ask) and the 18 Dec status update describes an end-to-end test with a simulated seller (D5) | VTI-Q83 | 7.5, P0 | the repo's VTC lab stack |
| A notice to the approving device when the payment is paid or refused; the member-readable status task answers it for a member who asks | VTI-Q84 | 7.6, P1 | K6 sends the member back to the website |
| The card's `label` and `lastFour` in the `payment.authorize` effect's detail | VTI-Q85 | 7.7, P2 | look the card up |
| The VTA guide says an unverified seller waits for the owner; the code refuses it | VTI-Q86 | 7.7, P2 | build the NOT-verified line either way |

**Blocked on whom.** P0 waits on D1 (settled by the spike, 7.8) and D2 (Brendan and
Alberto); P2 waits on D3 (Brendan). No step waits on an upstream answer: each ask has
a fallback.

## 11. Review index

| Companion | What it holds |
|---|---|
| [2026-12-18-al.md](./agent-payments-plan/2026-12-18-al.md) | How this plan was researched and checked, the mocks, and the own-card design for the P2 option |
| [2026-12-18-bam.md](./agent-payments-plan/2026-12-18-bam.md) | The check of this plan against the VTI branch tip and the 17 and 18 Dec upstream documents, the reworked personas and stories and what follows from them, and what was not verified |
