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
member adds this phone as their approval device. A second use, Tessero as the
owner's app for a card held by their own VTA, is drawn and planned as the option
for P2, and is the question we would like Brendan's view on (D3). (§1, §3)

**Who this is for** (§1.1)

- Member: belongs to a group of a community that holds a card, pays from the community's website, and wants to be sure only they can approve what is spent in their name.
- Owner: holds a card at their own VTA and lets their AI agent pay with it, within limits they set (the P2 option).
- Stories: 12 in P0, 2 in P1, 2 in P2.

```mermaid
flowchart LR
    A["Developer options:<br/>Agent payments on"] --> B["My Agent → Payments →<br/>Approval devices"]
    B --> C["Add this phone<br/>at a community (Face ID)"]
    C --> D["On the community's website:<br/>Pay with this card"]
    D --> E["Website shows a code:<br/>scan it with Keyring"]
    E --> F["Approve a payment:<br/>card, group, seller, ceiling"]
    F -->|Approve, Face ID| G["Back on the website:<br/>I approved it — continue"]
    G --> H["The community pays once"]
    F -->|Decline| I["Nothing is paid"]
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

The mocks are PNG strips drawn by the UI-UX lane, not the plan kit's SVGs; the companion says why and how they were made, and a step regenerates them with the kit (§6.2).

**Walk through it.** Flow A: 1. the member opens My Agent → Payments → Approval devices (K1b); 2. taps "Use this phone at a community" and picks the community (K2); 3. confirms "Add this phone" with Face ID (K3a, K3b); 4. sees "This phone now approves your Riverside FC payments." (K4a). Flow B: 1. on the community's website they pay with the card and see a code (V1b, V2); 2. scan it and see the payment (K5a); 3. approve with Face ID (K5b); 4. see "Approved. Go back to the website and press "I approved it — continue"." (K6); 5. press it on the website, which pays once (V3). A decline (K7), an expired code (K8a), a phone not set up (K8b) or a non-member (K8c) each end with nothing paid. (§6.1)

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
    C-->>K: approve-request 0.5 (bound to the payment) + the payment
    Note over K: checks; shows card, group, seller, ceiling; Face ID
    K->>C: approve-response 0.7, signed as the member, approver statement
    C-->>K: recorded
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
| A request that is expired, for another community, or bound to a different payment is refused, and nothing is sent | unit tests on the step-up reader | jest, `packages/core` | not written |
| The approval is accepted by the community's own verifier | the lab case, and test vectors from upstream (VTI-Q82) | lab | not run |
| With the switch off, nothing new appears and a step-up code gets today's answer | unit test on the switch | jest | not written |

**Where it stands:** proposed. The VTI `payments` branch is a draft that Affinidi keeps off `main`, its task addresses are provisional, and no money moves (test mode or a simulated seller only). Nothing here is blocked to start P0 except D1 and D2. (§2, §10)

**Open decisions**

| Question | Recommendation | Who decides | By when, or what it blocks |
|---|---|---|---|
| D1. How does the phone sign as the member's identity at the community? | Use the persona key the phone already borrows from the VTA each session (`vtaKeys.ts`, as VTI-Q4 describes), not a new VTA signing task: it exists, and the spec accepts any key of the member's own DID document | Brendan and Alberto | 7.2, P0 |
| D2. Which key is the phone's payment approver? | A new Ed25519 key per community, behind Face ID, built like `uvKey.ts`; not the UV key itself, so communities and the VTA cannot link one key across them | Brendan and Alberto | 7.2, P0 |
| D3. Should Tessero Keyring also be a standalone Agent Pay app for a person's own card at their own VTA? | Yes, as P2 after the community flow, behind the same switch: the design and mocks are ready (companion). **Brendan's view wanted.** | Brendan | 7.7, P2 |
| D4. Ask upstream for a `kind` hint on a payment step-up (VTI-Q80)? | Yes: the task addresses are moving, and a kind survives the move | Brendan and Alberto | 7.4 (fallback exists) |
| D5. Take Affinidi's offer of a test community with a simulated seller (VTI-Q83)? | Yes, after our own lab case passes | Alberto | 7.5 lab run (fallback exists) |

**Decisions made**

| Decision | Who | When | Why |
|---|---|---|---|
| Every part of this ships behind a developer switch, off by default | Alberto | 2026-12-18 | the branch is a draft and liability for a shared card is unsettled |
| The community-card flow comes first; the own-card app is the P2 option | Alberto | 2026-12-18 | the branch's guide already names Keyring as the member's device, and the community flow is the smaller, self-contained piece |

**Not doing:** paying from the phone, holding any card data, the community's own website or console (they are the VTC's), administrators approving "waiting for a governor" payments on the phone, real money. (§1)

---

<!-- plan-part: precision -->

> **Precision part: for implementers and agents.** Complete, exact and normative:
> implement from this part. Sections are numbered, and a bare `§n` means this
> plan's section n.

## 1. Scope, non-goals and baseline

**In scope (P0, P1).** Tessero Keyring as a member's payment approval device at a
community (VTC) that holds a payment card: a developer switch; enrolling, listing and
removing this phone as a payment approver (`payments/community/approvers/*`);
reading a community's operation-bound step-up from a `step-up` trigger link, checking
it, showing the payment, and answering it with `auth/step-up/approve-response/0.7`.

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
  it with a passkey today.
- A card several administrators of the owner's own VTA govern (a community
  instrument at a VTA). On such a card a waiting payment goes to every
  administrator; a phone may receive one, and showing it is left to the P2 option.
- Real money. Every test uses Stripe test mode or the simulated rail.

**What this plan does not claim.** It does not claim the payment approver is
hardware-backed (it is not: §9), nor that the VTI `payments` branch is stable (it
changes daily and says its drafts may change without a version bump).

**Baseline.**

| What | Where | Commit |
|---|---|---|
| Tessero Keyring | `tessero-pbc/tessero-keyring`, `release/tessero` | `70b905e7e` (2026-12-18) |
| VTI with payments | `OpenVTC/verifiable-trust-infrastructure`, branch `payments` | `f3c303394` (2026-12-18), 63 ahead of `main`, no pull request |
| Mock theme | `release/tessero` | `9228f28ad` (2026-12-16) |

### 1.1 User stories

**Personas:** Member: belongs to a group of a community that holds a card, pays from the community's website, and wants only themselves able to approve what is spent in their name · Owner: holds a card at their own VTA and lets their AI agent pay with it within limits they set (P2 option)

| Story id | Persona | Story | Tier | Acceptance | Flow | Step / test |
|---|---|---|---|---|---|---|
| US-1 | Member | As a Member, I want to turn agent payments on in Developer options, so that I can try them before they are released | P0 | With the switch on, My Agent shows a Payments row; with it off, nothing new shows | E | 7.1, `agentPaymentsSwitch.test.ts` |
| US-2 | Member | As a Member, I want to add this phone as my approval device at a community, so that I can approve payments I start on its website | P0 | K4a shows "This phone now approves your Riverside FC payments." and the community lists the device | A | 7.3, `paymentApprover.test.ts`, lab case |
| US-3 | Member | As a Member, I want to approve a payment I started on the website from my phone, so that a stolen browser login cannot spend | P0 | After Approve and Face ID, the website's "I approved it — continue" pays once | B | 7.5, lab case |
| US-4 | Member | As a Member, I want to see the card, group, seller and ceiling before I approve, so that I approve what will really be paid | P0 | K5a names all four from the payment the community received | B3 | 7.5, `ApprovePayment.test.tsx` |
| US-5 | Member | As a Member, I want to decline a payment I did not expect, so that nothing is paid | P0 | K7 "Declined. Nothing will be paid." and nothing is sent | B3d | 7.5, `ApprovePayment.test.tsx` |
| US-6 | Member | As a Member, I want to be told when the code has expired, so that I start again | P0 | K8a, and nothing is sent | B2x | 7.4, `communityStepUp.test.ts` |
| US-7 | Member | As a Member scanning at a community where this phone is not set up, I want to be offered to add it, so that I can still pay | P0 | K8b with "Add this phone", which leads to K3a | B2n | 7.4, `communityStepUp.test.ts` |
| US-8 | Member | As a Member, I want a code from a community I'm not in to be refused, so that nothing is sent to a stranger | P0 | K8c, and nothing is sent | B2m | 7.4, `communityStepUp.test.ts` |
| US-9 | Member | As a Member with five devices already, I want to be told to remove one, so that I know why adding failed | P0 | K4b | A4b | 7.3, `paymentApprover.test.ts` |
| US-10 | Member | As a Member whose phone is already a device there, I want to be told so, so that I don't add it twice | P0 | K4c | A4c | 7.3, `paymentApprover.test.ts` |
| US-11 | Member | As a Member whose agent cannot be reached, I want to be told and to try again, so that a failure is not silent | P0 | A3e or B3e shows the agent was not reached, and nothing was sent | A3e, B3e | 7.3 and 7.5, `paymentApprover.test.ts` |
| US-12 | Member | As a Member, I want a request bound to a different payment than the one shown to be refused, so that what I approve is what is paid | P0 | The phone refuses and sends nothing when the recomputed binding does not match | B2b | 7.4, `communityStepUp.test.ts` |
| US-13 | Member | As a Member who lost a phone, I want to remove a device, so that it can no longer approve | P1 | K1c confirms, then the device is gone from K1a | C | 7.6, `ApprovalDevices.test.tsx` |
| US-14 | Member | As a Member paying on the phone itself, I want "Open it in your wallet" to open Keyring at the approval, so that I need no second device to scan | P1 | The link opens K5a with no scan | B0 | 7.6, `communityStepUp.test.ts` |
| US-15 | Owner | As an Owner, I want to approve my agent's payment with my own card with Face ID, so that nothing is paid that I did not expect | P2 | D3 "Approved. Your agent can pay this now." after Face ID | D | 7.7, not claimed, because P2 waits on D3 |
| US-16 | Owner | As an Owner, I want to set limits and budgets and freeze my card, so that my agent spends only within them | P2 | Companion part 3, P-7 to P-12 | D | not claimed, because P2 waits on D3 and its steps are in the companion |

A second device for the same member is a state the community handles (up to five
devices, each approving on its own), so it needs no story of its own beyond US-9.
A payment that waits for a governor is the console's, not the phone's: the phone's
part ends at K6 either way.

## 2. Current state

### 2.1 Upstream (VTI `payments` at `f3c303394`)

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
  a wallet reads the request with `auth/step-up/requests/show/0.1`.
- **Payment approvers.** Members enrol and remove their own devices with
  `payments/community/approvers/{enrol/start,enrol/finish,list,revoke}/0.1`, signed
  with their own DID; at most five; a removed approver is never bound again
  (`vti-specs-payments/specs/payments/community/approvers/`).
- **Where the tasks live.** The `payments/*` family is drafted under the
  provisional authority `trust-tasks.affinidi.com` and lands in an Affinidi Trust
  Task repository, not the official registry
  (`docs/05-design-notes/payments-plan.md`).

### 2.2 Tessero Keyring (at `70b905e7e`)

Paths are under `packages/core/src/modules/trust-tasks/module/`.

| What | Where | What it does today | What this plan needs |
|---|---|---|---|
| Step-up reader | `stepUp.ts`, `stepUpRequestOf` | Accepts a step-up from the phone's own VTA, within a session, answered `didSigned` | Refuses a community's request three ways: `notFromTheAgent` (line 172), `boundStepUp` (169), `evidenceUnsupported` (179) |
| Step-up answer | `stepUp.ts`, `approveResponsePayload` | Builds 0.2/0.5/0.6/0.7 answers with `evidence: {kind: "didSigned"}` | An `approverSigned` answer with a statement |
| Trigger links | `triggerLink.ts` | Reads sign-in and claim links offline; endpoints from the sender's DID document | A `step-up` flow type |
| Persona keys | `vtaKeys.ts`, `VtiIdentityStore.ts` | A community identity is a `did:webvh` the VTA minted; the phone borrows its key each session over `keys/export-secret/0.1`, into memory only | Signing the enrolment and the answer as the member (D1) |
| UV key | `uvKey.ts` | An Ed25519 key behind `BIOMETRY_CURRENT_SET`, not hardware-backed | The pattern for the approver key (D2) |
| Developer switches | e.g. `confirmItsYouFlag.ts`, `roomNameWritingSwitch.ts` | A saved developer setting applied at start-up, and a release kill | The Agent payments switch (§3.1) |
| Payments | none | Nothing calls a `payments/*` task | Everything in §3 |

## 3. Design

### 3.1 The switch

`agentPaymentsSwitch.ts`, built like `confirmItsYouFlag.ts`: off by default; turned on
from Settings → Developer options → "Agent payments (test)"; a release kill
(`AGENT_PAYMENTS_REMOTE_OFF`) that wins over the setting. Off: My Agent shows no
Payments row, no `payments/*` task is sent, and the scanner answers a `step-up` code
as it answers any unknown flow today ("This code needs a newer version of the app.").

### 3.2 Signing as the member (conditional on D1)

Every document the phone sends the community in this flow (enrol start, enrol
finish, list, revoke, and the approve-response) is issued by the member's identity
at that community and proved by a key of that identity's DID document. With D1 as
recommended, that key is the persona key the phone borrows from its VTA for the
session (`vtaKeys.ts`). With no VTA session the persona is unavailable: the step
stops and shows A3e or B3e, and nothing is sent.

### 3.3 The approver key (conditional on D2)

With D2 as recommended: one Ed25519 key per community, generated on the phone,
stored behind `BIOMETRY_CURRENT_SET` like `uvKey.ts`, its `did:key` the approver's
DID. It is never a key of the member's DID document (the community refuses that,
`approverNotDistinct`) and never the UV key. Its label is "Keyring — {{device name}}".
A changed biometric set destroys it; the phone then shows K8b and offers to add the
phone again.

### 3.4 Enrolling this phone

1. `payments/community/approvers/enrol/start/0.1`, payload `{}`, signed as the
   member (§3.2); the answer opens a short-lived, single-use enrolment and carries
   its id and a challenge.
2. The approver key signs `auth/step-up/approver/attest/0.2` with
   `{purpose: "enrol", subject: <member DID>, audience: <community DID>,
   challenge, boundTo: <enrollmentId>}`, recipient the community, Face ID first.
3. `payments/community/approvers/enrol/finish/0.1` with
   `{enrollmentId, approverDid, label, statement}`, signed as the member. The answer
   is the bound approver `{approverDid, label, enrolledAt}`; the phone records the
   community DID, the approver DID and the key's id.
4. Errors map to K4b (`tooManyApprovers`), K4c (`approverAlreadyBound`), and A4e for
   `enrollmentNotFound`, `statementInvalid` and `approverNotDistinct`.

List and remove use `approvers/list/0.1` and `approvers/revoke/0.1 {approverDid}`;
removing this phone also deletes its approver key.

### 3.5 Reading and checking a payment step-up

1. The scanner (or, in P1, the link) gives a trigger link whose `_type` is
   `/vti/flow/step-up/0.1`. `triggerLink.ts` reads it; `_exp` past → K8a.
2. `_from` must be a community where the member holds an identity
   (`VtiIdentityStore`); otherwise K8c, and nothing is sent.
3. The phone resolves `_from`, and sends `auth/step-up/requests/show/0.1` with the
   handle `_id`, signed by a fresh `did:key` made for this read. Every dead handle
   answers the same `notFound` → K8a.
4. The answer carries the community-signed `auth/step-up/approve-request/0.5` and
   the operation exactly as the community received it. The phone checks: issuer is
   `_from`; `recipient` and `subject` are the member's identity there; not expired;
   `sessionId` absent and `boundTo` present; `accepts` includes `approverSigned`;
   `boundTo` equals the digest recomputed from the returned operation and the
   request's `challenge` (VTI-Q82); the operation's type is the
   `payments/community/pay` family (one constant, VTI-Q80, VTI-Q81). A failed check
   refuses with B2b, and nothing is sent.
5. No live approver for this community on this phone → K8b.
6. For display, the phone reads `payments/community/mine/0.1` as the member (label,
   brand, last four for `cardId`) and the group's name; unknown → the ids.

`stepUp.ts` keeps today's rules for the phone's own VTA; the community reader is a
second entry point with the checks above, so neither weakens the other.

### 3.6 Answering

- **Approve** (Face ID first): `auth/step-up/approve-response/0.7`, issuer and proof
  the member's identity (§3.2), recipient the community, payload
  `{subject, challenge, decision: "approved", evidence: {kind: "approverSigned",
  statement}}`, where `statement` is `attest/0.2` with `purpose: "stepUp"`, the same
  subject and audience, the request's `challenge` and `boundTo`, signed by the
  approver key. Sent to the community directly, never through the website
  (VTI-LNK-131). The answer `recorded` → K6.
- **Decline:** nothing is sent; the step-up lapses within five minutes; K7.
- The phone never learns whether the payment was then paid (VTI-Q84); K6 sends the
  member back to the website, which shows it.

### 3.7 The P2 option (conditional on D3)

The owner's flow for a card at their own VTA: the VTA sends the owner's phone a
`task-consent/request` with the effect `payment.authorize`; the phone shows the
seller, amount, card and whether the seller's identity is verified; an approval is
a `task-consent/decision` with the phone's proof, and becomes a one-payment mandate
the agent then uses. Its full design (screens P-1 to P-14, effects, limits, budgets,
freezing, history, proof forms, tests) is in the companion, part 3, and its first
step is 7.7.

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
- **CONVENTIONS rule 10 (payments 0.1):** "A member's payment approver answers their
  payments and nothing else. … It is never bound to anyone else, and once removed is
  never bound again."
- **`approve-response/0.7`, the `approverSigned` evidence:** "The statement is the
  factor; the document carrying it MUST still be proved by the subject's own DID —
  never a delegated key."
- **Liability** (`docs/03-vtc/payments.md`, the draft box): "Who answers for a
  shared card's spending is not settled … A legal review is pending."

## 5. Decisions and rejected alternatives

- **Answering `didSigned` with the phone's own key** is rejected by the community:
  its `accepts` lists `approverSigned` and `webauthn` only.
- **Reusing the UV key as the approver** is rejected (D2): one key would then appear
  at the VTA and at every community, linking them.
- **A new VTA task that signs for the phone** is not needed while the borrowed
  persona key exists (D1); it would keep the key in the VTA, and is the alternative
  if Brendan prefers no key leaves it.
- **An administrator's invitation** was the enrolment route before
  `approvers/enrol` existed; the branch replaced it, so this plan does not build it.
- **Starting with the own-card app** is the alternative to D3's order; the community
  flow goes first because it is smaller and the branch's own guide asks for it.

## 6. UX: screens, states, copy, accessibility

### 6.1 Flow walkthroughs

Screens are the PNG strips in [`agent-payments-plan/screens/`](./agent-payments-plan/screens/), by their K or V number.

#### Flow A: Add this phone as an approval device

**Who:** Member
**Entry:** My Agent → Payments → Approval devices, "Use this phone at a community"; or K8b "Add this phone"
**Preconditions:** the switch is on; the member holds an identity at the community; the VTA is reachable
**Stories:** US-2, US-9, US-10, US-11

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| A1 | K1b (strip c1) | "Approval devices", "This phone doesn't approve payments at any community yet.", "Use this phone at a community" | taps "Use this phone at a community" | lists the communities the member is in | A2 | 7.3, `ApprovalDevices.test.tsx` |
| A2 | K2 (strip c1) | "Which community?", the communities, "Cancel" | taps "Riverside FC" | none | A3 | 7.3, `ApprovalDevices.test.tsx` |
| A3 | K3a (strip c1) | "Add this phone as an approval device at Riverside FC?", "You'll approve payments you start on Riverside FC's website with this phone. Nothing is ever paid from this phone.", "Add this phone", "Cancel" | taps "Add this phone" | borrows the persona key; `enrol/start` | A3f | 7.3, `paymentApprover.test.ts` |
| A3f | K3b (strip c1) | the Face ID prompt | looks at the phone | generates the approver key; signs the statement; `enrol/finish` | A4 | 7.3, `paymentApprover.test.ts` |
| A3e | not drawn | "Tessero Keyring couldn't reach your agent. Nothing was added. Try again." | taps "Try again" | none was sent | A3 | 7.3, `paymentApprover.test.ts` |
| A4 | K4a (strip c1) | "This phone now approves your Riverside FC payments.", "Done" | taps "Done" | records the approver | end | 7.3, lab case |
| A4b | K4b (strip c1) | "You have five approval devices at Riverside FC already. Remove one first." | taps "Done" | none | end | 7.3, `paymentApprover.test.ts` |
| A4c | K4c (strip c1) | "This phone is already an approval device at Riverside FC." | taps "Done" | none | end | 7.3, `paymentApprover.test.ts` |
| A4e | not drawn | "Riverside FC didn't add this phone. Try again." | taps "Done" | the key is deleted | end | 7.3, `paymentApprover.test.ts` |

**Alternate states:** empty A1 · error A3e, A4e · waiting A3f (the prompt, then "Adding this phone…" on the button) · expired A4e (an enrolment that lapsed) · cancel A2 or A3 "Cancel" leads back to A1 · permission denied: a refused Face ID leaves A3 with nothing sent

#### Flow B: Approve a payment started on the website

**Who:** Member
**Entry:** the website's step-up code, scanned on the QR Code tab; in P1, the "Open it in your wallet" link on the same phone
**Preconditions:** the switch is on; this phone is an approval device at the community (else B2n)
**Stories:** US-3, US-4, US-5, US-6, US-7, US-8, US-11, US-12, US-14

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| B0 | V2 (strip c3) | the website's "Scan this code with your wallet app. …", "Open it in your wallet" | taps the link on the same phone (P1) | opens Keyring at B2 | B2 | 7.6, `communityStepUp.test.ts` |
| B1 | V2 (strip c3) | the code | scans it on the QR Code tab | `triggerLink.ts` reads it | B2 | 7.4, `communityStepUp.test.ts` |
| B2 | none (the scanner's busy state) | the scanner, busy | waits | §3.5 steps 2–6 | B3 | 7.4, `communityStepUp.test.ts` |
| B2x | K8a (strip c2) | "This code has expired. Start the payment again on the website.", "Done" | taps "Done" | nothing sent | end | 7.4, `communityStepUp.test.ts` |
| B2n | K8b (strip c2) | "This phone isn't an approval device at Riverside FC yet.", "Add this phone" | taps "Add this phone" | none | A3 | 7.4, `communityStepUp.test.ts` |
| B2m | K8c (strip c2) | "You're not a member of this community in Keyring.", "Done" | taps "Done" | nothing sent | end | 7.4, `communityStepUp.test.ts` |
| B2b | not drawn | "This request doesn't match the payment. Nothing was approved." | taps "Done" | nothing sent | end | 7.4, `communityStepUp.test.ts` |
| B3 | K5a (strip c2) | "Riverside FC asks", "Approve a payment", "Up to 40.00 USD", Seller "sportshop.example", Card "Club card · visa ···· 4242", Group "Under-10 coaches", "The seller sets the price. Riverside FC pays only if it's no more than this.", "Who answers for spending on a shared card isn't settled yet.", "Code works until 14:05", "Approve", "Decline" | taps "Approve" | Face ID | B3f | 7.5, `ApprovePayment.test.tsx` |
| B3f | K5b (strip c2) | the Face ID prompt | looks at the phone | signs the statement and the answer; sends it | B4 | 7.5, `ApprovePayment.test.tsx` |
| B3d | K7 (strip c2) | "Declined. Nothing will be paid.", "Done" | taps "Decline", then "Done" | nothing sent | end | 7.5, `ApprovePayment.test.tsx` |
| B3e | not drawn | "Tessero Keyring couldn't reach your agent. Nothing was approved. Try again." | taps "Try again" | none was sent | B3 | 7.5, `ApprovePayment.test.tsx` |
| B4 | K6 (strip c2) | "Approved. Go back to the website and press "I approved it — continue".", "Done" | goes back to the website | the community recorded the approval | B5 | 7.5, lab case |
| B5 | V3 (strip c3) | the website's "Paid." | none | the community pays once | end | 7.5, lab case |

**Alternate states:** empty: none, because the screen opens only for a read request · error B2b, B3e · waiting B2 (and B3f) · expired B2x, and a code that expires while B3 is open answers as B2x · cancel B3d · permission denied: a refused Face ID leaves B3 with nothing sent; a non-member B2m

#### Flow C: Remove this phone

**Who:** Member
**Entry:** My Agent → Payments → Approval devices, "Remove" on a row
**Preconditions:** this phone is an approval device at the community
**Stories:** US-13

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| C1 | K1a (strip c1) | "Riverside FC", "This phone · added 18 Dec", "Remove" | taps "Remove" | none | C2 | 7.6, `ApprovalDevices.test.tsx` |
| C2 | K1c (strip c1) | "Remove this phone at Riverside FC?", "It will stop approving your Riverside FC payments. To approve there again, you'll add this phone as a new device.", "Remove", "Cancel" | taps "Remove" | `approvers/revoke`; deletes the key | C3 | 7.6, `ApprovalDevices.test.tsx` |
| C3 | K1b (strip c1) | the list without Riverside FC | none | none | end | 7.6, `ApprovalDevices.test.tsx` |
| C2e | not drawn | "Riverside FC didn't remove this phone. Try again." | taps "Try again" | the key is kept | C2 | 7.6, `ApprovalDevices.test.tsx` |

**Alternate states:** empty C3 · error C2e · waiting C2 ("Removing…" on the button) · expired: none, because removal has no deadline · cancel C2 "Cancel" leads to C1 · permission denied: none, because removal asks no Face ID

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

**Who:** Member
**Entry:** Settings → Developer options
**Preconditions:** none
**Stories:** US-1

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| E1 | not drawn (existing Developer options) | "Agent payments (test)", off | turns it on | saves the setting | E2 | 7.1, `agentPaymentsSwitch.test.ts` |
| E2 | o1 left (My Agent with the Payments row) | the Payments row | taps it | none | A1 | 7.1, `agentPaymentsSwitch.test.ts` |

**Alternate states:** empty: none, because the switch always shows · error: none, because saving a setting cannot fail visibly · waiting: none · expired: none · cancel: turning it off hides the row again · permission denied: a release kill keeps it off whatever the setting says

### 6.2 Screens, copy and accessibility

- **The mocks** are PNG strips drawn by the UI-UX lane: K1–K8 (strips c1, c2) in the
  Tessero theme at `9228f28ad`, and the VTC's own portal and console (c3, c4)
  rendered from `admin-ui` at `f3c303394` with its stylesheets and en-US
  formatting. The P2 option's screens are o1 to o7. They were drawn before #39 moved
  the plan kit to the Tessero theme, so they are not yet kit SVGs; step 7.1 includes
  redrawing K1–K8 with the kit.
- **Copy** for K1–K8 is the frames' "Sees" column in §6.1, verbatim. Frames marked
  "not drawn" carry copy defined here and not yet drawn. The "Done" buttons use the
  app's existing `Global.Done`.
- **Where it sits:** K1–K4 under My Agent, with the tab bar; K5–K8 open over the
  tabs from the scanner, with no tab bar and a back arrow only.
- **Accessibility:** each K5 detail is one label and one value read together; the
  warning box is announced as a warning; Approve and Decline are 44-point targets;
  amounts are read in words ("up to forty US dollars"); nothing relies on colour
  alone (the warning has an icon and words).

## 7. Steps and acceptance criteria

### 7.0 Tiers, lanes and order

| Tier | Exit criterion | Demo or test |
|---|---|---|
| P0 | With the switch on, a member adds this phone at a lab community and approves a website payment, which pays once on the simulated seller; every refusal sends nothing | the community-pay lab case, then one run on a physical phone |
| P1 | P0, plus listing and removing devices, every problem state with its words, and the same-phone link | Flows A–C walked through on a phone, with the unit tests |
| P2 | P1, plus the owner approving their agent's payment with their own card (D3) | the own-card lab case with a `vta-mcp` agent |

| Lane | Owner | Steps |
|---|---|---|
| App | Alberto | 7.1, 7.3, 7.5, 7.6 |
| Protocol and keys | Alberto, reviewed by Brendan | 7.2, 7.4 |
| Mocks | UI-UX lane | 7.1 (kit redraw) |
| P2 option | not named until D3 | 7.7 |

```mermaid
flowchart LR
    S1["7.1 switch"] --> S3["7.3 enrol"]
    S2["7.2 signing and approver key"] --> S3
    S2 --> S4["7.4 read and check"]
    S3 --> S5["7.5 approve and answer"]
    S4 --> S5
    S5 --> S6["7.6 devices and problem states (P1)"]
    S1 --> S7["7.7 own card (P2, D3)"]
    linkStyle 1 stroke-width:4px
    linkStyle 3 stroke-width:4px
    linkStyle 5 stroke-width:4px
```
The critical path is 7.2 → 7.3 → 7.5 → 7.6. 7.1 and 7.2 can start together; 7.4 runs beside 7.3.

| PR n of N | Step | Tier | Base | Can start after |
|---|---|---|---|---|
| 1 of 7 | 7.1 | P0 | feat/agent-payments-plan | none |
| 2 of 7 | 7.2 | P0 | feat/agent-payments-plan | none |
| 3 of 7 | 7.3 | P0 | PR 2 | PR 1, PR 2 |
| 4 of 7 | 7.4 | P0 | PR 2 | PR 2 |
| 5 of 7 | 7.5 | P0 | PR 4 | PR 3, PR 4 |
| 6 of 7 | 7.6 | P1 | PR 5 | PR 5 |
| 7 of 7 | 7.7 | P2 | feat/agent-payments-plan | PR 1 |

### 7.1 The switch and the Payments entry (P0)

**Owner:** Alberto

`agentPaymentsSwitch.ts` and its Developer options row (§3.1); a Payments row on My
Agent that opens Approval devices; K1–K8 redrawn with the plan kit.

- Off (the default), no Payments row shows, no `payments/*` task is sent, and a
  `step-up` code gets today's answer.
- The release kill turns it off whatever the setting says.
- `agentPaymentsSwitch.test.ts` covers on, off and the kill.

### 7.2 Signing as the member, and the approver key (P0)

**Owner:** Alberto, reviewed by Brendan

Conditional on D1 and D2. A signer that issues and proves a document as the member's
identity at a given community with the borrowed persona key (VTI-Q4), and the
per-community approver key (§3.3) with its statement builder for `attest/0.2`.

- A document signed this way verifies against the persona's DID document; one with
  no VTA session is refused before anything is sent.
- The approver key is never a key of the persona's DID document, and differs per
  community.
- Statements for `enrol` and `stepUp` match upstream's vectors (VTI-Q82).

**Fallback:** without VTI-Q82's vectors, the statements are checked against ones captured from the lab community.

### 7.3 Enrol this phone (P0)

**Owner:** Alberto

Flow A (§3.4): enrol start and finish, the record of the approver, and K1b, K2–K4.

- Each error code in §3.4 shows its frame; A3e sends nothing.
- On the lab community the device then appears in the portal's "Your approval devices".

### 7.4 Read and check a payment step-up (P0)

**Owner:** Alberto, reviewed by Brendan

The `step-up` flow type in `triggerLink.ts`, `requests/show`, and every check in §3.5,
as a reader separate from `stepUpRequestOf`.

- `communityStepUp.test.ts`: an expired link, another community, a non-member, a
  wrong recipient, a missing `approverSigned`, a `boundTo` that does not match, and
  an unknown operation type each refuse and send nothing.
- The digest matches the browser plugin's for the same operation (VTI-Q82).
- The operation type is one constant (VTI-Q80, VTI-Q81).

**Fallback:** with no `kind` hint and no settled addresses, the reader matches the `payments/community/pay` family by one constant, read again at each stage.

### 7.5 Approve and answer (P0)

**Owner:** Alberto

K5–K7 and the answer (§3.6).

- The community records the answer, and the website's "I approved it — continue"
  pays once on the simulated seller (lab case).
- Decline sends nothing.
- Every K5 line comes from the payment the community returned, never from the link.

**Fallback:** without Affinidi's test community (VTI-Q83), the lab case runs on the repo's own VTC lab stack (`vtc-lab.yml`).

### 7.6 Approval devices, problem states and the same-phone link (P1)

**Owner:** Alberto

K1a, K1c (Flow C), the frames marked "not drawn" in §6.1, and the "Open it in your
wallet" link (B0).

- Removing a device deletes its key and the community no longer lists it.
- Tapping the link on the same phone opens B2 with no scan.

**Fallback:** with no completion notice (VTI-Q84), K6 sends the member back to the website, which shows the result.

### 7.7 Own card: approve an agent's payment (P2)

**Owner:** not named until D3

Conditional on D3. The companion's part 3, its stage 1: Payments for the owner's own
card, the `payment.authorize` request card with proof, and its results (Flow D).

- The VTA accepts the decision's proof and the agent's repeated `payments/pay` pays.

**Fallback:** with the card's label not in the effect (VTI-Q85), the app looks the card up; the NOT-verified line is built either way (VTI-Q86).

## 8. Testing

- **Unit (jest, `packages/core`):** `agentPaymentsSwitch.test.ts`,
  `paymentApprover.test.ts`, `communityStepUp.test.ts`, `ApprovalDevices.test.tsx`,
  `ApprovePayment.test.tsx`, under `src/modules/payments/__tests__/` (new module).
  Every refusal in §3.5 has a negative case and a control that passes.
  `cd packages/core && yarn jest src/modules/payments`.
- **Vectors:** the operation digest against the browser plugin's
  `vtcStepUpBoundTo` and `vti_common`'s vectors; the statements against upstream's
  (VTI-Q82) or captured ones.
- **Lab:** the repo's VTC lab stack (`.github/workflows/vtc-lab.yml`) built from the
  VTI `payments` branch with `payments` and the simulated rail, a card opened to a
  test group, the portal's pay request, and the phone's answer: one community-pay
  case for P0. Run by hand first, then in the workflow.
- **Physical phone:** Face ID, the key behind `BIOMETRY_CURRENT_SET`, and a changed
  biometric set destroying the key (K8b afterwards). Simulators do not prove these.
- **Not claimed:** real charges, the seller side, and anything the VTA does after
  the community records the approval.

## 9. Security, privacy, migration and rollout

- **What the phone signs:** an approval of one payment, bound to its digest, spent
  once by the community. Never a payment, never card data.
- **The approver key is not hardware-backed.** `attest/0.2` is proved with
  `eddsa-jcs-2022`, an Ed25519 suite the phones' secure hardware does not hold; like
  the UV key, it lives in the keychain behind Face ID.
- **The borrowed persona key** is already fetched into memory each session for
  sign-in and vetting (D1); this plan adds uses, not a new copy.
- **What the community learns:** the approver's DID and label and when it was used.
  One key per community keeps communities from linking a phone (D2).
- **Phishing:** the phone shows only what the community returned and checks the
  binding, so a link cannot make it show one payment and approve another.
- **Liability** is unsettled upstream, so K5 carries the warning and everything is
  behind the switch.
- **Migration and rollback:** nothing is stored before the switch is on. Turning it
  off hides the screens; enrolled approvers stay at the community until removed.

## 10. Upstream asks and blocked on whom

Recorded here and in [`../VTI_UPSTREAM_FINDINGS.md`](../VTI_UPSTREAM_FINDINGS.md), not filed.

| Ask | Id | Blocks (step, tier) | Fallback meanwhile |
|---|---|---|---|
| Is borrowing a persona's key the expected way to sign as the member (asked for vetting; this adds payments)? | VTI-Q4 | 7.2, P0 | borrow, as the reference client does |
| A `kind` hint on an operation-bound step-up, so a wallet need not match a provisional type address | VTI-Q80 | 7.4, P0 | match the family by one constant |
| The settled addresses of the `payments/*` family after its move to an Affinidi Trust Task repository | VTI-Q81 | 7.4, P0 | one constant, read again at each stage |
| Wallet test vectors: a community-pay operation and its `boundTo`, and `attest/0.2` `enrol` and `stepUp` statements | VTI-Q82 | 7.2 and 7.4, P0 | the plugin's digest and captured statements |
| A test community with a simulated seller that a phone can reach | VTI-Q83 | 7.5, P0 | the repo's VTC lab stack |
| A notice to the approving device when the payment is paid or refused | VTI-Q84 | 7.6, P1 | K6 sends the member back to the website |
| The card's `label` and `lastFour` in the `payment.authorize` effect's detail | VTI-Q85 | 7.7, P2 | look the card up |
| The VTA guide says an unverified seller waits for the owner; the code refuses it | VTI-Q86 | 7.7, P2 | build the NOT-verified line either way |

**Blocked on whom.** P0 waits on D1 and D2 (Brendan and Alberto); P2 waits on D3
(Brendan). No step waits on an upstream answer: each ask has a fallback.

## 11. Review index

| Companion | What it holds |
|---|---|
| [2026-12-18-al.md](./agent-payments-plan/2026-12-18-al.md) | How this plan was researched and checked, the mocks, and the own-card design for the P2 option |
