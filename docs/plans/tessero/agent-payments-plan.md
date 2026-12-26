# Agent payments — approving community-card payments first, behind a developer switch

**Status:** Proposed. Community cards first, on iPhone and Android, behind a developer switch, on top of the approver key that the pre-plan [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md) brings to Android; then Tessero as the owner's Agent Pay app for a card at their own VTA (D3, settled 2026-12-20). Built in one run to completion, with one release gate at the end. Every open decision was settled on 2026-12-22 (D29). Upstream's approver changes of that day are written in, marked "upstream payments branch", and are built once upstream `main` has them.
<!-- plan-format: steps -->
<!-- plan-ui: yes -->
**Scope:** Tessero Keyring as a member's approval device for community-card payments on the VTI `payments` branch, behind a developer switch; then (D3, settled) Tessero as the owner's app for a card held by their own VTA.
**Companions:** [`agent-payments-plan/`](./agent-payments-plan/) — review index in §11
**Parent / related:** [`agent-connect-plan.md`](../agent-connect-plan.md) (a person's own AI agent), [`push-notifications-plan.md`](../push-notifications-plan.md); depends on the pre-plan [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md) (open as [draft PR #54](https://github.com/tessero-pbc/tessero-keyring/pull/54), branch `feat/android-approver-key`, built and unit-tested and proven on two phones, not yet merged)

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
owner's app for a card held by their own VTA, is built after the community flow,
behind the same switch, on the simulated rail; Brendan settled that on 2026-12-20 (D3).
Nothing in the community flow waits on it. Everything is built in one run, with no
intermediate releases: each flow's screens and logic are built together, people try
each flow as it becomes usable without holding up the build, and one release gate
at the end needs real phones. (§1, §2.2, §3.3, §3.7)

**Who this is for** (§1.1)

- Member: an adult in a group at a community that holds a card; pays on the community's website and approves on their phone, an iPhone or an Android phone. They may have only a phone, belong to several communities, lose a phone, change their Face ID or fingerprints, or meet a code they did not expect.
- Owner: holds a card at their own VTA and lets their AI agent pay with it, within limits they set (claimed since D3, 2026-12-20; starts on the simulated rail).
- Tester: turns on the developer switch and runs the flow against a test community, with no real money.
- Not for: a community's governors. Their approvals do not come to this phone. Large text, a screen reader and the member's own language are a rule on every screen, not a persona.
- Stories: 41 in this plan, and 2 kept as stretch under "Not in this plan" (US-28, US-29). US-39 to US-43, and the changes to US-2, US-7 and US-13, come from upstream's approver changes (upstream payments branch, not released).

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
The member's journey to a first payment, the same on iPhone and Android: switch on, add this phone once, then approve each payment the website asks about. The website, not the phone, finishes the payment. (§6.1)

![Keyring screens K1–K4: Approval devices; the empty list; the Remove this phone at Riverside FC confirm sheet; Which community?; Add this phone as an approval device at Riverside FC; the same with the Face ID prompt; This phone now approves your Riverside FC payments; five devices already; already a device](./agent-payments-plan/screens/c1-keyring-approval-devices.png)

Adding this phone as a payment approval device (K1–K4), in the Tessero theme, drawn on an iPhone. (§6.2)

![Keyring screens K5–K8: Approve a payment, up to 40.00 USD at sportshop.example with Club card visa 4242 for Under-10 coaches; the same with Face ID; Approved, go back to the website; Declined, nothing will be paid; code expired; phone not set up, with Add this phone; not a member of this community in Keyring](./agent-payments-plan/screens/c2-keyring-approve-a-payment.png)

Approving a payment from a scanned code (K5–K8). (§6.2)

![The community's member portal V1–V3: Cards your groups may spend with Pay with this card and Your approval devices; the pay form; the approve-on-your-phone panel with a QR code and I approved it, continue; Paid](./agent-payments-plan/screens/c3-portal.png)

The community's own website as the VTC's `admin-ui` code draws it today (V1–V3): the member's side. These are not Tessero screens; they show where the phone comes in. (§2.1)

![The community's operator console V4–V5: the Club card page with its limits, the Under-10 coaches group and its sellers, a payment waiting for a governor; and the Open to a group form](./agent-payments-plan/screens/c4-console.png)

The community's administrator console (V4–V5), also the VTC's code: how a card is opened to a group with its own limits and sellers, and where a payment outside them waits. (§2.1)

The strips above are the first PNG mocks and show the earlier words, on an iPhone only. Every frame of §6.1 is now also drawn with the plan kit in the Tessero theme, in the decided words: the sheets below, with each drawing linked from its frame in §6.1. The screens are the same on Android, with the phone's own biometric named in the prompt; a few frames show both. (§6.1, §6.2)

![01 a3s approve new device; 02 a3w scan with other phone; 03 a3c wait 72 hours; 04 n1 phone added you didnt add; 05 k0 key change warning; 06 b3s approve a payment; 07 a0n no lock; 08 a0n cant keep key; 09 a1l stopped approving; 10 a3a agent no longer accepts; 11 a3e cant reach agent; 12 a3g cant reach community; 13 a3h agent didnt answer; 14 a4e not added; 15 a5 added from a scan; 16 b0p paste a payment link; 17 b0e not a payment link; 18 b0x link from another app; 19 b2l stopped approving; 20 b2b doesnt match; 21 b2v cant confirm; 22 b2r already opened; 23 b3a agent no longer accepts; 24 b3e cant reach agent; 25 b3g cant reach community; 26 b3h agent didnt answer; 27 b3u agent needs update; 28 b3r expired; 29 b3r cant approve; 30 b3r invalid; 31 b4w waiting to pay; 32 b4p paid; 33 b4n not paid; 34 c0 lost a phone; 35 c2e didnt remove; 36 e1 developer switch; 37 f1 phones that approve; 38 f2 remove other phone; 39 f3 list after remove; 40 f2e didnt remove; 41 g1 what i approved; 42 g2 waiting notice](./agent-payments-plan/mockups/sheet.png)

The main frames, 01 to 42. (§6.1)

Sources: [`01-a3s-approve-new-device.svg`](./agent-payments-plan/mockups/01-a3s-approve-new-device.svg), [`02-a3w-scan-with-other-phone.svg`](./agent-payments-plan/mockups/02-a3w-scan-with-other-phone.svg), [`03-a3c-wait-72-hours.svg`](./agent-payments-plan/mockups/03-a3c-wait-72-hours.svg), [`04-n1-phone-added-you-didnt-add.svg`](./agent-payments-plan/mockups/04-n1-phone-added-you-didnt-add.svg), [`05-k0-key-change-warning.svg`](./agent-payments-plan/mockups/05-k0-key-change-warning.svg), [`06-b3s-approve-a-payment.svg`](./agent-payments-plan/mockups/06-b3s-approve-a-payment.svg), [`07-a0n-no-lock.svg`](./agent-payments-plan/mockups/07-a0n-no-lock.svg), [`08-a0n-cant-keep-key.svg`](./agent-payments-plan/mockups/08-a0n-cant-keep-key.svg), [`09-a1l-stopped-approving.svg`](./agent-payments-plan/mockups/09-a1l-stopped-approving.svg), [`10-a3a-agent-no-longer-accepts.svg`](./agent-payments-plan/mockups/10-a3a-agent-no-longer-accepts.svg), [`11-a3e-cant-reach-agent.svg`](./agent-payments-plan/mockups/11-a3e-cant-reach-agent.svg), [`12-a3g-cant-reach-community.svg`](./agent-payments-plan/mockups/12-a3g-cant-reach-community.svg), [`13-a3h-agent-didnt-answer.svg`](./agent-payments-plan/mockups/13-a3h-agent-didnt-answer.svg), [`14-a4e-not-added.svg`](./agent-payments-plan/mockups/14-a4e-not-added.svg), [`15-a5-added-from-a-scan.svg`](./agent-payments-plan/mockups/15-a5-added-from-a-scan.svg), [`16-b0p-paste-a-payment-link.svg`](./agent-payments-plan/mockups/16-b0p-paste-a-payment-link.svg), [`17-b0e-not-a-payment-link.svg`](./agent-payments-plan/mockups/17-b0e-not-a-payment-link.svg), [`18-b0x-link-from-another-app.svg`](./agent-payments-plan/mockups/18-b0x-link-from-another-app.svg), [`19-b2l-stopped-approving.svg`](./agent-payments-plan/mockups/19-b2l-stopped-approving.svg), [`20-b2b-doesnt-match.svg`](./agent-payments-plan/mockups/20-b2b-doesnt-match.svg), [`21-b2v-cant-confirm.svg`](./agent-payments-plan/mockups/21-b2v-cant-confirm.svg), [`22-b2r-already-opened.svg`](./agent-payments-plan/mockups/22-b2r-already-opened.svg), [`23-b3a-agent-no-longer-accepts.svg`](./agent-payments-plan/mockups/23-b3a-agent-no-longer-accepts.svg), [`24-b3e-cant-reach-agent.svg`](./agent-payments-plan/mockups/24-b3e-cant-reach-agent.svg), [`25-b3g-cant-reach-community.svg`](./agent-payments-plan/mockups/25-b3g-cant-reach-community.svg), [`26-b3h-agent-didnt-answer.svg`](./agent-payments-plan/mockups/26-b3h-agent-didnt-answer.svg), [`27-b3u-agent-needs-update.svg`](./agent-payments-plan/mockups/27-b3u-agent-needs-update.svg), [`28-b3r-expired.svg`](./agent-payments-plan/mockups/28-b3r-expired.svg), [`29-b3r-cant-approve.svg`](./agent-payments-plan/mockups/29-b3r-cant-approve.svg), [`30-b3r-invalid.svg`](./agent-payments-plan/mockups/30-b3r-invalid.svg), [`31-b4w-waiting-to-pay.svg`](./agent-payments-plan/mockups/31-b4w-waiting-to-pay.svg), [`32-b4p-paid.svg`](./agent-payments-plan/mockups/32-b4p-paid.svg), [`33-b4n-not-paid.svg`](./agent-payments-plan/mockups/33-b4n-not-paid.svg), [`34-c0-lost-a-phone.svg`](./agent-payments-plan/mockups/34-c0-lost-a-phone.svg), [`35-c2e-didnt-remove.svg`](./agent-payments-plan/mockups/35-c2e-didnt-remove.svg), [`36-e1-developer-switch.svg`](./agent-payments-plan/mockups/36-e1-developer-switch.svg), [`37-f1-phones-that-approve.svg`](./agent-payments-plan/mockups/37-f1-phones-that-approve.svg), [`38-f2-remove-other-phone.svg`](./agent-payments-plan/mockups/38-f2-remove-other-phone.svg), [`39-f3-list-after-remove.svg`](./agent-payments-plan/mockups/39-f3-list-after-remove.svg), [`40-f2e-didnt-remove.svg`](./agent-payments-plan/mockups/40-f2e-didnt-remove.svg), [`41-g1-what-i-approved.svg`](./agent-payments-plan/mockups/41-g1-what-i-approved.svg), [`42-g2-waiting-notice.svg`](./agent-payments-plan/mockups/42-g2-waiting-notice.svg).

![01 e1 switch killed; 02 e1o turn off; 03 e2 my agent payments; 04 d payments page; 05 a1 c1 approval devices; 06 a1 community payments section; 07 a1n no communities; 08 a2 which community; 09 a3 add this phone; 10 a3f adding face id; 11 a3f android two prompts; 12 a0n no community; 13 a0n open settings; 14 a1l add again wait; 15 a1l community section; 16 a4b five devices; 17 a3o phone offline; 18 a3q waiting row; 19 a3q scan new phone; 20 a3w n still not approved; 21 a3w x start again; 22 a3c in payments section; 23 a3c keys changed; 24 n1 last other phone; 25 n2 phone removed; 26 n3 this phone removed; 27 n3 other reasons; 28 n4 keys changed; 29 b0p allow paste; 30 b0x e enrolment link; 31 b2 reading; 32 b2 reading a pasted link; 33 b2 cant reach community; 34 b2o phone offline; 35 b2n not set up; 36 b2c card unreadable; 37 b2g group unreadable; 38 b3 approve a payment; 39 b3 under a minute; 40 b3 other currencies; 41 b3 seller did; 42 b3 largest text; 43 b3f approve face id; 44 b3f android fingerprint; 45 b3f no named biometric; 46 b3n biometric unavailable; 47 b3r0 requests row; 48 c1m when the phone is asked; 49 b4 approved; 50 a1u key unusable in this version; 51 b4m may have gone; 52 b4w x no answer; 53 b4g waiting for governor; 54 c2 last device warning; 55 c2 removing; 56 c2h agent didnt answer; 57 f1 loading; 58 f1 cant read; 59 f1 rows; 60 g1 empty; 61 d1 seller not verified; 62 d1e cant reach agent; 63 d1x request expired; 64 d1r approval refused; 65 d budgets for agents; 66 d remove card; 67 b2s signing unsupported in this version; 68 a4c already a device; 69 b2m not a member; 70 b3d declined; 71 a4 phone added](./agent-payments-plan/stories/mockups/sheet.png)

The further states and revised frames, 01 to 71; the community's website frames are in [`web/`](./agent-payments-plan/web/). (§6.1, §6.2)

Sources: [`01-e1-switch-killed.svg`](./agent-payments-plan/stories/mockups/01-e1-switch-killed.svg), [`02-e1o-turn-off.svg`](./agent-payments-plan/stories/mockups/02-e1o-turn-off.svg), [`03-e2-my-agent-payments.svg`](./agent-payments-plan/stories/mockups/03-e2-my-agent-payments.svg), [`04-d-payments-page.svg`](./agent-payments-plan/stories/mockups/04-d-payments-page.svg), [`05-a1-c1-approval-devices.svg`](./agent-payments-plan/stories/mockups/05-a1-c1-approval-devices.svg), [`06-a1-community-payments-section.svg`](./agent-payments-plan/stories/mockups/06-a1-community-payments-section.svg), [`07-a1n-no-communities.svg`](./agent-payments-plan/stories/mockups/07-a1n-no-communities.svg), [`08-a2-which-community.svg`](./agent-payments-plan/stories/mockups/08-a2-which-community.svg), [`09-a3-add-this-phone.svg`](./agent-payments-plan/stories/mockups/09-a3-add-this-phone.svg), [`10-a3f-adding-face-id.svg`](./agent-payments-plan/stories/mockups/10-a3f-adding-face-id.svg), [`11-a3f-android-two-prompts.svg`](./agent-payments-plan/stories/mockups/11-a3f-android-two-prompts.svg), [`12-a0n-no-community.svg`](./agent-payments-plan/stories/mockups/12-a0n-no-community.svg), [`13-a0n-open-settings.svg`](./agent-payments-plan/stories/mockups/13-a0n-open-settings.svg), [`14-a1l-add-again-wait.svg`](./agent-payments-plan/stories/mockups/14-a1l-add-again-wait.svg), [`15-a1l-community-section.svg`](./agent-payments-plan/stories/mockups/15-a1l-community-section.svg), [`16-a4b-five-devices.svg`](./agent-payments-plan/stories/mockups/16-a4b-five-devices.svg), [`17-a3o-phone-offline.svg`](./agent-payments-plan/stories/mockups/17-a3o-phone-offline.svg), [`18-a3q-waiting-row.svg`](./agent-payments-plan/stories/mockups/18-a3q-waiting-row.svg), [`19-a3q-scan-new-phone.svg`](./agent-payments-plan/stories/mockups/19-a3q-scan-new-phone.svg), [`20-a3w-n-still-not-approved.svg`](./agent-payments-plan/stories/mockups/20-a3w-n-still-not-approved.svg), [`21-a3w-x-start-again.svg`](./agent-payments-plan/stories/mockups/21-a3w-x-start-again.svg), [`22-a3c-in-payments-section.svg`](./agent-payments-plan/stories/mockups/22-a3c-in-payments-section.svg), [`23-a3c-keys-changed.svg`](./agent-payments-plan/stories/mockups/23-a3c-keys-changed.svg), [`24-n1-last-other-phone.svg`](./agent-payments-plan/stories/mockups/24-n1-last-other-phone.svg), [`25-n2-phone-removed.svg`](./agent-payments-plan/stories/mockups/25-n2-phone-removed.svg), [`26-n3-this-phone-removed.svg`](./agent-payments-plan/stories/mockups/26-n3-this-phone-removed.svg), [`27-n3-other-reasons.svg`](./agent-payments-plan/stories/mockups/27-n3-other-reasons.svg), [`28-n4-keys-changed.svg`](./agent-payments-plan/stories/mockups/28-n4-keys-changed.svg), [`29-b0p-allow-paste.svg`](./agent-payments-plan/stories/mockups/29-b0p-allow-paste.svg), [`30-b0x-e-enrolment-link.svg`](./agent-payments-plan/stories/mockups/30-b0x-e-enrolment-link.svg), [`31-b2-reading.svg`](./agent-payments-plan/stories/mockups/31-b2-reading.svg), [`32-b2-reading-a-pasted-link.svg`](./agent-payments-plan/stories/mockups/32-b2-reading-a-pasted-link.svg), [`33-b2-cant-reach-community.svg`](./agent-payments-plan/stories/mockups/33-b2-cant-reach-community.svg), [`34-b2o-phone-offline.svg`](./agent-payments-plan/stories/mockups/34-b2o-phone-offline.svg), [`35-b2n-not-set-up.svg`](./agent-payments-plan/stories/mockups/35-b2n-not-set-up.svg), [`36-b2c-card-unreadable.svg`](./agent-payments-plan/stories/mockups/36-b2c-card-unreadable.svg), [`37-b2g-group-unreadable.svg`](./agent-payments-plan/stories/mockups/37-b2g-group-unreadable.svg), [`38-b3-approve-a-payment.svg`](./agent-payments-plan/stories/mockups/38-b3-approve-a-payment.svg), [`39-b3-under-a-minute.svg`](./agent-payments-plan/stories/mockups/39-b3-under-a-minute.svg), [`40-b3-other-currencies.svg`](./agent-payments-plan/stories/mockups/40-b3-other-currencies.svg), [`41-b3-seller-did.svg`](./agent-payments-plan/stories/mockups/41-b3-seller-did.svg), [`42-b3-largest-text.svg`](./agent-payments-plan/stories/mockups/42-b3-largest-text.svg), [`43-b3f-approve-face-id.svg`](./agent-payments-plan/stories/mockups/43-b3f-approve-face-id.svg), [`44-b3f-android-fingerprint.svg`](./agent-payments-plan/stories/mockups/44-b3f-android-fingerprint.svg), [`45-b3f-no-named-biometric.svg`](./agent-payments-plan/stories/mockups/45-b3f-no-named-biometric.svg), [`46-b3n-biometric-unavailable.svg`](./agent-payments-plan/stories/mockups/46-b3n-biometric-unavailable.svg), [`47-b3r0-requests-row.svg`](./agent-payments-plan/stories/mockups/47-b3r0-requests-row.svg), [`48-c1m-when-the-phone-is-asked.svg`](./agent-payments-plan/stories/mockups/48-c1m-when-the-phone-is-asked.svg), [`49-b4-approved.svg`](./agent-payments-plan/stories/mockups/49-b4-approved.svg), [`50-a1u-key-unusable-in-this-version.svg`](./agent-payments-plan/stories/mockups/50-a1u-key-unusable-in-this-version.svg), [`51-b4m-may-have-gone.svg`](./agent-payments-plan/stories/mockups/51-b4m-may-have-gone.svg), [`52-b4w-x-no-answer.svg`](./agent-payments-plan/stories/mockups/52-b4w-x-no-answer.svg), [`53-b4g-waiting-for-governor.svg`](./agent-payments-plan/stories/mockups/53-b4g-waiting-for-governor.svg), [`54-c2-last-device-warning.svg`](./agent-payments-plan/stories/mockups/54-c2-last-device-warning.svg), [`55-c2-removing.svg`](./agent-payments-plan/stories/mockups/55-c2-removing.svg), [`56-c2h-agent-didnt-answer.svg`](./agent-payments-plan/stories/mockups/56-c2h-agent-didnt-answer.svg), [`57-f1-loading.svg`](./agent-payments-plan/stories/mockups/57-f1-loading.svg), [`58-f1-cant-read.svg`](./agent-payments-plan/stories/mockups/58-f1-cant-read.svg), [`59-f1-rows.svg`](./agent-payments-plan/stories/mockups/59-f1-rows.svg), [`60-g1-empty.svg`](./agent-payments-plan/stories/mockups/60-g1-empty.svg), [`61-d1-seller-not-verified.svg`](./agent-payments-plan/stories/mockups/61-d1-seller-not-verified.svg), [`62-d1e-cant-reach-agent.svg`](./agent-payments-plan/stories/mockups/62-d1e-cant-reach-agent.svg), [`63-d1x-request-expired.svg`](./agent-payments-plan/stories/mockups/63-d1x-request-expired.svg), [`64-d1r-approval-refused.svg`](./agent-payments-plan/stories/mockups/64-d1r-approval-refused.svg), [`65-d-budgets-for-agents.svg`](./agent-payments-plan/stories/mockups/65-d-budgets-for-agents.svg), [`66-d-remove-card.svg`](./agent-payments-plan/stories/mockups/66-d-remove-card.svg), [`67-b2s-signing-unsupported-in-this-version.svg`](./agent-payments-plan/stories/mockups/67-b2s-signing-unsupported-in-this-version.svg), [`68-a4c-already-a-device.svg`](./agent-payments-plan/stories/mockups/68-a4c-already-a-device.svg), [`69-b2m-not-a-member.svg`](./agent-payments-plan/stories/mockups/69-b2m-not-a-member.svg), [`70-b3d-declined.svg`](./agent-payments-plan/stories/mockups/70-b3d-declined.svg), [`71-a4-phone-added.svg`](./agent-payments-plan/stories/mockups/71-a4-phone-added.svg).

**Walk through it.** Flow A: 1. most members start when the website refuses a first payment and says to add a device "from your wallet app (Payments → Approval devices)" (A0); 2. they open the community's screen and its Payments section, or My Agent → Payments → Approval devices (K1b); 3. tap "Add this phone" (from My Agent they first pick the community, K2, unless they are in only one); 4. confirm with Face ID or a fingerprint (K3a, K3b); 5. see "This phone now approves your Riverside FC payments." (K4a). Flow B: 1. on the website they pay with the card and see a code (V1b, V2); 2. scan it, or, paying on the phone itself, press and hold "Open it in your wallet", copy the link and tap "Paste a payment link" in Keyring (B0, B0p); 3. see the payment with the shared-card warning first (K5a); 4. approve with Face ID or a fingerprint (K5b); 5. see "Approved. Go back to the website and press "I approved it — continue" within 5 minutes." (K6); 6. press it, and the community pays once (V3). A decline (K7), an expired code (K8a), a phone not set up (K8b), a non-member (K8c), a request that can't be confirmed as the community's, an unreachable community or agent, an agent that no longer accepts this phone, or a community that refuses the approval each end with nothing paid, and say how to get a new code. A phone that can't hold an approval key says why and offers another phone of the member's, or the VTI browser wallet on a computer (A0n); a phone whose Face ID or fingerprints changed says it stopped approving and adds itself again in one step (A1l); a lost phone is removed in the app from "Lost a phone? See all your approval devices." (Flow F), or on the community's website (Flow C). Flow D (an Owner): 1. the owner's agent asks to pay at a seller and the owner's own VTA sends a request; 2. the phone shows the seller, amount and card (D1); 3. approve with Face ID or a fingerprint (D2); 4. see "Approved. Your agent can pay this now." (D3), or decline and see "Declined. Nothing was paid." (D3d). It runs on the simulated rail; a Link card is not claimed. (§6.1)

**Upstream's approver changes** (upstream payments branch, not released; built once upstream `main` has them). Flow H: 1. a member adding a second phone sees "Approve this phone on your other phone" with a code (A3w); 2. on the phone that already approves they scan it and approve the new phone with Face ID or a fingerprint (A3s); 3. back on the new phone they tap "I approved it — continue" and see A4. After the last phone is removed, a new one can be added only 72 hours later, and the phone says when (A3c). A phone reads the community's notices and warns of a change the member didn't make (N1 to N3). Keyring warns before any of its own actions that rewrite the identity's keys, since that removes every approval device (K0). Where a card or group asks for it, a payment the member's agent sends is approved from Keyring's Requests list on one neutral screen (B3s). (§2.1, §3.10, §6.1)

The phone never holds a card number, never pays and never signs a payment: it signs an approval of one exact payment, which the community spends once. The member's own agent (VTA) signs the answer as the member; the phone's approval key, kept behind its biometric on both platforms, signs only the approval statement. The community decides who may spend, and its VTA decides how much and where. (§3, §9)

**What the phone approval does not protect against.** It stops a stolen website login from spending. It is no defence against the member's own VTA, or whoever controls or administers it: the VTA can pay as the member with no approval, unless the card or group asks for the member's phone, and it can remove the member's approval devices. On upstream's payments branch (not yet released), adding a device after the first also needs one the member already has to approve it, and every change is told to the member's devices. Accepted by Alberto and Brendan on 2026-12-21. (§9)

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
| An owner approves their agent's payment with their own card, and the agent's repeated payment then pays, on the simulated rail | the own-card lab case with a `vta-mcp` agent | the repo's lab stack | not run |
| A second phone is added only when one the member already has approves it; after the last is removed, the phone says when one can be added again (upstream payments branch) | `paymentEnrolHeld.test.ts`, then the lab case at a community built from upstream `main` once it has the change | jest, lab | not written |
| A change to the member's approval devices that the member didn't make is shown on their phone (upstream payments branch) | `approverNotices.test.ts`, then the lab case | jest, lab | not written |
| A payment the member's agent sends, to a card that asks for the phone, is approved from Requests with the same checks as a scanned one (upstream payments branch) | `agentPaymentRequest.test.tsx`, then the lab case with a `vta-mcp` agent | jest, lab | not written |

**Where it stands:** proposed, with no decision open. On 2026-12-22 Alberto accepted every open decision as recommended (D29): the wording and state answers to the story-by-story review, eleven UI decisions and eight behaviour rules, now in this plan's §6 and the steps; upstream's approver changes, written in now and built once upstream `main` has them; and the questions they raise, recorded in this plan's §10 with a fallback each, with asking upstream left to him. On 2026-12-20 Brendan settled D3 (the own-card app is built after the community flow, behind the same switch, on the simulated rail), D4 (the type address is enough, no `kind` hint) and D5 (accept upstream's test community). The VTI `payments` branch is a draft that Affinidi keeps off `main`, its task addresses are provisional, and no money moves (test mode or a simulated seller only). The plan was written against upstream commit `f3c303394` and re-checked at `007dd875e`, at `f704f2489` (2026-12-21) and at `9ad891f89` (2026-12-22). That last tip carries upstream `main`'s second approval version and the approver changes; the approval protocol the community flow uses for a member's persona identity is unchanged (companions 2026-12-18-bam, 2026-12-18-bam-3 and 2026-12-22-al-2). Keyring's existing approver module settles which key signs what. The release gate's run on an Android phone waits on the pre-plan [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md), built and proven on two Samsung Android phones (Android 13 and 17), open as [draft PR #54](https://github.com/tessero-pbc/tessero-keyring/pull/54) but not yet merged; if it has not landed, the release is iPhone-only, a fallback Brendan does not want. The website's link host, `link.trustoverip.org`, has no DNS record, so tapping the link opens nothing on either platform; and Keyring refuses a payment link that opens it directly anyway, so scanning the code or pasting the link are the routes (VTI-Q87 asks for a Copy link control). The plan is built for the approval upstream accepts from the member identities Keyring has today. Upstream has since added a second approval version, for identities that separate keys by role; `payments` serves it since 2026-12-22, and Keyring adds it when such an identity is claimed (this plan's §3.2). (this plan's §1, §2.1, §3.8, §7.0 and §10)

**Open decisions**

| Question | Recommendation | Who decides | By when, or what it blocks |
|---|---|---|---|
| D1. Which key signs as the member's identity at the community? | **Settled by the existing code**, no decision needed: the member's VTA signs every member document through `vault/sign-trust-task` and the phone checks the proof (`identitySignature.ts`); the approval is signed for `assertionMethod`. 7.8 only confirms it on the lab | none (kept for its id) | nothing |

No decision is open: D1 and D2 are closed, D3, D4 and D5 were settled on 2026-12-20, and the rest on 2026-12-22 (D29; next table).

**Decisions made**

| Decision | Who | When | Why |
|---|---|---|---|
| Every part of this ships behind a developer switch, off by default | Alberto | 2026-12-18 | the branch is a draft and liability for a shared card is unsettled |
| The community-card flow comes first; the own-card app is built after it | Alberto | 2026-12-18 | the branch's guide already names Keyring as the member's device, and the community flow is the smaller, self-contained piece |
| The personas are Member, Owner and Tester; a community governor is not a persona, and accessibility is a rule | Brendan | 2026-12-18 | governors' approvals never reach this phone; the Tester is who turns the switch on |
| D3. Tessero Keyring is also the Owner's Agent Pay app for a card at their own VTA: built after the community flow, behind the same developer switch, starting on the simulated rail. The Owner persona is claimed (US-15, US-16, Flow D, step 7.7). A Link card is not claimed: it needs a second approval in Link itself | Brendan | 2026-12-20 | one app for both of a person's roles, and the design and mocks exist and hold at the tip. The cost is a larger app (14 screens) that duplicates what an operator can do from `pnm`. Fallback if wrong: 7.7 is dropped with nothing else changed (no community-flow step depends on it), the Owner persona returns to "not claimed", and an owner approves from `pnm` |
| D4. Upstream's question on a `kind` hint on a payment step-up (VTI-Q80): the operation's type address is enough; no hint is asked for. VTI-Q80 stays recorded, not filed | Brendan; Alberto confirmed | 2026-12-20; confirmed 2026-12-21 | it is upstream's own baseline for the community flow, and a hint can be asked for later. Fallback if wrong: ask for the hint then; 7.4 matches the family by one constant either way |
| D5. Accept upstream's offer of a test community with a simulated seller (VTI-Q83) | Brendan; Alberto confirmed | 2026-12-20; confirmed 2026-12-21 | free to take, and it exercises the seller side we do not own. Our own lab case still runs first. Fallback if wrong or unavailable: the repo's VTC lab stack, as 7.5 already plans |
| Seeing whether a payment was paid (US-22) is built; a history and a waiting notice (US-28, US-29) stay as stated assumptions, unscheduled; large text, a screen reader and every shipped language (US-30) are built, with the rule applying to every screen as it is made | Brendan | 2026-12-18 | no source asks for the history or the notice; each has a fallback (§1) |
| Android and iPhone parity: every Member story works the same on both | Brendan | 2026-12-18 | "Need Android and iPhone parity." |
| The approval key's parity is a pre-plan of its own, [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md), built and unit-tested, open as [draft PR #54](https://github.com/tessero-pbc/tessero-keyring/pull/54) and proven on two Android phones (2026-12-20), not yet merged; this plan assumes it has landed, and keeps step 7.9 only as "moved" | Brendan | 2026-12-18 | the key is a workstream of its own, done now |
| Community cards first; the own-card app (step 7.7) waits until the community flow's steps are done | Alberto, Brendan agreeing | 2026-12-21 | the community flow is what is being built now |
| The trust boundary is accepted: the member's VTA can pay without the phone, and can add or remove approval devices. The phone approval stops a stolen website login, not a compromised VTA (§9) | Alberto ("yes acceptable, phone only"), Brendan agreeing on condition that §9 states it fully | 2026-12-21 | the member's VTA already holds the keys the member signs with |
| The first phase is built for level-1 members: the approval version and its proof purpose sit behind one interface (§3.2) | Alberto, Brendan agreeing | 2026-12-21 | upstream `main` now has a second approval version that `payments` does not serve and Keyring cannot yet have signed |
| A payment link that opens Keyring directly is refused; a step-up is approved only from a scan or a paste (§3.8) | Alberto, Brendan agreeing on condition that the refusal and its test are written in | 2026-12-21 | a link handed over by the system can come from any page, message or app |
| Alberto sends the questions to the upstream payments lead; Brendan gets copies (§10). **Amended the same day:** Brendan's own question to upstream covers them, and Alberto sends no separate set | Alberto, Brendan agreeing; amended by Alberto | 2026-12-21; amended 2026-12-21 | one voice upstream |
| The plan drives straight to completion of everything requested, with no intermediate releases or stages; one release gate at the end, the only place real phones are required | Brendan | 2026-12-22 | finish efficiently; the accepted tradeoff is no guaranteed releasable point before the end |
| Screens and business logic are built roughly in parallel, flow by flow, with a simple stand-in where practical and not onerous, so a person can try what is built so far | Brendan | 2026-12-22 | experience the work as it is built, without spending time on stand-ins |
| D29 A3. Upstream's approver changes (`payments` at `a4b80e1e8`, `ead2eaf7e` and `9ad891f89`; the browser wallet at `f001531`) are written in now, marked "upstream payments branch": US-39 to US-43, the changes to US-2, US-7 and US-13, Flow H, §3.10 and step 7.12. Building them waits for upstream `main` | Alberto | 2026-12-22 | the phone's enrolment changes with them, and the plan stays the one source |
| D29 A4. The questions upstream's changes raise are recorded as open questions with a fallback each (§10); whether and when to ask upstream stays Alberto's call | Alberto | 2026-12-22 | one voice upstream |
| D29 B1. A payment the member's agent sends is approved only from Keyring's Requests list, reached over the agent's own signed-in connection and never from a notification or a link, on one neutral sheet (B3s, "started by you or your agent"), whose warning reads "Approve only payments you or your agent should be making."; scan or paste stays the route for a payment started on the website | Alberto | 2026-12-22 | the phone cannot tell whether the member or their agent sent a payment signed with the member's identity (§3.10) |
| D29 B2. One "What I approved" list across communities, each row naming its community; opened from a community's screen it shows that community's only (G1, stretch: Appendix) | Alberto | 2026-12-22 | a member looking for something they did not do should not have to know where to look |
| D29 B3. One Payments page under My Agent: "Approval devices", and "Your cards" added with the own-card app | Alberto | 2026-12-22 | one place for both of a person's roles |
| D29 B4. One "Freeze this card" control, the VTA's freeze; "Pause" is dropped (own card) | Alberto | 2026-12-22 | two controls with no stated difference confuse |
| D29 B5. A new own card starts at 20 a payment, 50 a day, 150 a week and 300 a month (USD), and the owner can change each (own card) | Alberto | 2026-12-22 | the values the own-card mocks show |
| D29 B6. Any connected agent can be given a budget; none has one by default (own card) | Alberto | 2026-12-22 | nothing spends until the owner says so |
| D29 B7. Removing a card asks first and names its waiting payments; removing it declines them and ends its budgets (own card) | Alberto | 2026-12-22 | nothing is left waiting on a card that is gone |
| D29 B8. When a change the member didn't make shows (A3c, N1, N2), the phone says "Ask Riverside FC's administrators to freeze the card" and offers "Remove this phone"; a member-side freeze is asked upstream (VTI-Q96) | Alberto | 2026-12-22 | a member's own pages have no freeze today; only the console does |
| D29 B9. A member removed from the group only still gets K6, which says "Riverside FC pays if your group still allows it."; the status read (7.6) corrects it | Alberto | 2026-12-22 | the phone cannot know of a group removal before the website re-sends the payment |
| D29 B10. Keyring warns (K0) before any of its own actions that rewrite the identity's keys; a change made at the VTA shows A3c afterwards; which actions those are is asked upstream (VTI-Q95) | Alberto | 2026-12-22 | a key change removes every approval device and starts the 72 hours |
| D29 B11. Agents draft the French and Portuguese with the English, and a person reviews them before release | Alberto | 2026-12-22 | every string is in each shipped language (US-30) |
| D29, the eight behaviour rules of §6.2 ("Behaviour rules"), and the remaining wording and state answers of the story-by-story review, accepted as written; they are in §6.1's frames | Alberto | 2026-12-22 | accepted as recommended |
| D2, closed: Android holds the approval key in native code in `packages/react-native-attestation`; a strong biometric and a screen lock on both platforms; tablets admitted when capable | Brendan | 2026-12-18 | The Android approver key work (#54) exists for parity with iPhone. |
| A device that can't hold a key offers routes, not a dead end: another phone of the member's, or the VTI browser wallet on a computer | Brendan | 2026-12-18 | both are real at the tip (§3.3) |

**Not doing:** paying from the phone, holding any card data, the community's own website or console (they are the VTC's), administrators approving "waiting for a governor" payments on the phone, real money, opening Keyring from a payment link: such a link is refused, and a payment is approved only from a scan or a paste, or, for one the member's agent sends, from Requests (D29 B1); a "Pause" control on a card (D29 B4); a card freeze by the member (asked upstream, VTI-Q96). (§1, §3.8, §3.10)

---

<!-- plan-part: precision -->

> **Precision part: for implementers and agents.** Complete, exact and normative:
> implement from this part. Sections are numbered, and a bare `§n` means this
> plan's section n.

## 1. Scope, non-goals and baseline

**In scope: the community flow.** Tessero Keyring as a member's payment approval device at a
community (VTC) that holds a payment card: a developer switch; enrolling, listing and
removing payment approvers (`payments/community/approvers/*`), on iPhone and Android
alike; reading a community's
operation-bound step-up from a `step-up` trigger link (a scan, or the link pasted on
the same phone), checking it, showing the payment, and answering it with
`auth/step-up/approve-response/0.7`; and reading where the payment then
stands (`payments/community/status/0.1`). From upstream's approver changes (upstream
payments branch, not released; built once upstream `main` has them, §3.10): a later
phone held until one the member already has approves it, the 72-hour wait after the
last one goes, the approver notices, a warning before Keyring rewrites the
identity's keys, and approving from Requests a payment the member's agent sends to a
card that asks for the phone.

**In scope: the own-card app (D3, settled 2026-12-20).** Tessero Keyring as the owner's app for a card held by
the owner's own VTA: approving an agent's payment (`payment.authorize`), limits,
budgets, freezing and history. Its design and mocks exist from the same research
(companion, part 3); this plan builds it in step 7.7, after the community flow, behind
the same developer switch, on the simulated rail. No community-flow step depends on it.

**Not in scope.**

- Paying from the phone. A member may pay from their own agent with
  `payments/community/pay` signed by their DID, which needs no step-up unless the card
  or the group asks for one (`memberStepUp`, upstream payments branch, §2.1); Keyring
  does not send such a payment, and approves one only from Requests (US-43, §3.10).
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
  administrator; a phone may receive one, and showing it is left to the own-card app.
- Real money. Every test uses Stripe test mode or the simulated rail.
- Minors. Keyring is an 18+ app, so there is no minor persona.

**What this plan does not claim.** It does not claim that the approver key is held in
phone hardware (the community's rules rule that out, §3.3; the platform's hardware
holds only the lock around it, on iPhone and Android alike), nor that the phone
approval protects against a compromised VTA (§9), nor that a payment link opens
Keyring (it is refused, §3.8), nor that the VTI
`payments` branch is stable (it changes daily and says its drafts may change without
a version bump). It does not claim the Stripe Link rail, which upstream marks "Not
run against Link" (`vta-payments/src/link.rs@007dd875e:1-31`); the own-card app has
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
| VTI, re-checked for the 2026-12-21 review | branches `payments` and `main` | `payments` at `f704f2489` (2026-12-20): the community-flow files cited here (`payment_tasks.rs`, `payment_approvers.rs`, `step_up_response_tasks.rs`, `bound_step_up.rs`, `acl/approver.rs`, `vta/…/sign_trust_task.rs`, `vti-specs-payments`) are unchanged since `007dd875e`. `main` at `a4da97a59` (2026-12-21), for the second approval version (§3.2) |
| VTI with payments, re-checked for D29 | the same branch | `9ad891f89` (2026-12-22), the tip: `main` merged in at `a0591e405` (bringing VTI #3432, #3452, #3453, #3464 and #3467), then the approver changes `a4b80e1e8`, `ead2eaf7e` and `9ad891f89` (§2.1). Not on `main`. Read on GitHub, not run |
| VTI browser wallet, the held enrolment | `OpenVTC/vta-browser-plugin`, branch `payments` | `f001531` (2026-12-22): `enrolApprover` answers `held` and resends at most five times within the hold (§2.1) |
| Mock theme | `release/tessero` | `9228f28ad` (2026-12-16) |
| The approver key on Android and iPhone | the pre-plan [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md), branch `feat/android-approver-key` | built and unit-tested; open as [draft PR #54](https://github.com/tessero-pbc/tessero-keyring/pull/54) (branch `feat/android-approver-key`, tip `ae7051fc2`, 2026-12-20); proven on two physical Android phones, a Samsung Galaxy S20+ (SM-G986U1), Android 13, and a Samsung Galaxy S25+ (SM-S936U), Android 17, each with the key sealed in StrongBox (companion [2026-12-20-bam](./agent-payments-plan/2026-12-20-bam.md)); not yet merged, so not on `release/tessero` (needs the merge of [PR #54](https://github.com/tessero-pbc/tessero-keyring/pull/54)); this plan assumes it has landed (this plan's §3.3) |
| VTI browser wallet (`vta-browser-plugin`) | `OpenVTC/vta-browser-plugin`, `main` and branch `payments` | `3045647` (2026-12-13) and `d964b7c` (2026-12-18): read for the A0n routes (§3.3) |
| trust-tasks-rs | `trustoverip/dtgwg-trust-tasks-tf`, tags | `trust-tasks-rs-v0.47.0` and `v0.48.1`: `TypeUri` read in both (§3.5) |

Between the two upstream commits the specifications and code this plan's community flow uses
(`payments/community/approvers/*`, `pay`, `mine`, `payment_approvers.rs`,
`bound_step_up.rs`, the hand-off) are unchanged in behaviour; what changed is listed
in the companion 2026-12-18-bam (§1 there) and touches this plan only at the own-card
app and at the key rules of §3.2. A clone's own `origin/main` can be stale: the
counts above are GitHub's, not a local `git rev-list`.

**Not in this plan:**

- A record of what I approved and when (US-28, Flow G frame G1, step 7.10): Appendix.
- A notice that a payment is waiting, without scanning (US-29, Flow G frame G2, step 7.11): Appendix.

### 1.1 User stories

**Personas:** Member: an adult in a group at a community that holds a card; pays on the community's website and approves on their phone, an iPhone or an Android phone; may have only a phone, several communities, a lost phone, a phone whose Face ID or fingerprints changed, or a code they did not expect (Keyring is an 18+ app) · Owner: holds a card at their own VTA and lets their AI agent pay with it within limits they set (claimed since D3, 2026-12-20) · Tester: turns on the developer switch and runs the flow with a test community and no real money. **Not for:** a community's governors, whose approvals never reach this phone (an approver here "never answers an administrative act"). **Rule on every screen, not a persona:** large text, a screen reader and the member's own language (§6.2). **Parity:** every Member story holds on an iPhone and on an Android phone alike, with the same screens and words; only the name of the phone's own biometric differs (§6.2, "Platform words"). Brendan's requirement: "Need Android and iPhone parity."

**Basis.** Each story is grounded in a source or is an assumption: US-1 to US-14, US-17 to US-27 and US-31 to US-37 rest on the plan, the 17 Dec Keyring ask, the 18 Dec status update, the upstream tip or Keyring's own code (the companions 2026-12-18-bam and 2026-12-18-bam-2 list the basis for each); US-28 and US-29 are assumptions with no source, so they are not in this plan (Appendix), each with a fallback. US-39 to US-43, and the changes to US-2, US-7 and US-13, rest on upstream's approver changes on its `payments` branch (`a4b80e1e8`, `ead2eaf7e`, `9ad891f89`; §2.1), which are not released: each is marked "upstream payments branch" and built once upstream `main` has the change (D29 A3).

| Story id | Persona | Story | Acceptance | Flow | Step / test |
|---|---|---|---|---|---|
| US-1 | Tester | As a Tester, I want to turn agent payments on in Developer options, so that I can try them before they are released | With the switch on, My Agent shows a Payments row and a community screen shows a Payments section; with it off, nothing new shows | E | 7.1, `agentPaymentsSwitch.test.ts` |
| US-2 | Member | As a Member, I want to add my first phone as my approval device at a community without asking an administrator, so that I can pay from its website the same day | K4a shows "This phone now approves your Riverside FC payments." and the website lists the device under "Your approval devices", by its label "Tessero Keyring — {{model}}". On the upstream payments branch only the first phone adds itself this way; a later one waits until a phone that already approves says yes (US-39) | A, H | 7.3, `paymentEnrol.test.ts`, lab case |
| US-3 | Member | As a Member, I want to approve on my phone a payment I started on the website, so that a stolen browser login cannot spend | After Approve and the phone's biometric, K6 says to press "I approved it — continue" within 5 minutes, and pressing it pays once | B | 7.5, `vtcApproverFlow.test.ts`, lab case |
| US-4 | Member | As a Member, I want to see the community, card, group, seller and the most I will pay, in the currency's own decimals (JPY none, USD two, KWD three), so that I approve what will really be paid | K5a names all five, and the amount has the currency's own number of decimals, from the payment the community returned | B3 | 7.5, `ApprovePayment.test.tsx`, `currencyDecimals.test.ts` |
| US-5 | Member | As a Member, I want to decline a payment I did not start, or simply walk away, so that I know nothing is paid | K7 "Declined. Nothing will be paid." on Decline, and leaving the screen sends nothing | B3d | 7.5, `ApprovePayment.test.tsx` |
| US-6 | Member | As a Member, I want to see how long the request has left and be told when it has expired, so that I get a new code in time | K5a shows the time left from the request's own expiry; K8a, and nothing sent, when it has run out (also while K5a is open) | B2x, B3 | 7.4 and 7.5, `vtcApproverShown.test.ts`, `ApprovePayment.test.tsx` |
| US-7 | Member | As a Member scanning on a phone that is not set up, though another of my devices is, I want to add this phone or be pointed to the one I added, so that I can still pay | K8b offers "Add this phone" and says I can approve on the phone I added. On the upstream payments branch "Add this phone" works alone only for the first phone, so here the new phone waits for the phone already added to approve it (A3w); once a tap of "I approved it — continue" binds it, A5 says to press "I approved it — continue" on the website for a new code, and the payment code scanned before the wait is not reused | B2n, A3w, A5 | 7.3, 7.4 and 7.12, `paymentStepUp.test.ts`, `paymentEnrol.test.ts`, `paymentEnrolHeld.test.ts` |
| US-8 | Member | As a Member, I want a code from a community I am not in to be refused, so that nothing is sent to a stranger | K8c, and nothing is sent | B2m | 7.4, `paymentStepUp.test.ts` |
| US-9 | Member | As a Member with five devices already, I want to be told to remove one and where, so that I can add this phone | K4b says to remove one under Approval devices, and its "Approval devices" button opens F1 | A4b, F | 7.3, `paymentEnrol.test.ts` |
| US-10 | Member | As a Member whose phone is already a device there, I want to be told so before anything is asked, so that I do not add it twice | K4c, found on the phone before enrolment starts | A4c | 7.3, `paymentEnrol.test.ts` |
| US-11 | Member | As a Member whose agent cannot be reached, I want to be told and to try again, so that a failure is not silent | A3e or B3e shows that the agent was not reached, and nothing was sent | A3e, B3e | 7.3 and 7.5, `vtcApproverIdentity.test.ts` |
| US-12 | Member | As a Member, I want a request bound to a different payment than the one shown to be refused, so that what I approve is what is paid | The phone refuses and sends nothing when the recomputed binding does not match | B2b | 7.4, `vtcApproverShown.test.ts` |
| US-13 | Member | As a Member who lost a phone, I want to stop it approving, so that whoever has it cannot approve my payments | The community's Payments section says "Lost a phone? See all your approval devices.", which opens F1, where the lost phone is removed; on K1b, across communities, the line points to that community's website. Flow C removes the phone in hand. On the upstream payments branch, removing the only one starts a 72-hour wait before any phone can be added: C2 says so before it is removed, and A3c says when afterwards | C0, C, F, A3c | 7.1 and 7.3, `ApprovalDevices.test.tsx`; 7.6 for Flow F; 7.12 for A3c |
| US-14 | Member | As a Member paying on the phone itself, I want to open the website's code in Keyring with no second device, so that a phone is all I need | On the website I press and hold "Open it in your wallet", copy the link, and in Keyring tap "Paste a payment link": K5a opens with no scan. A link that opens Keyring directly is refused (US-38) | B0, B0p | 7.1 and 7.4, `paymentStepUp.test.ts`, lab case on both phones |
| US-15 | Owner | As an Owner, I want to approve my agent's payment with my own card with my phone's biometric, so that nothing is paid that I did not expect | D3 "Approved. Your agent can pay this now." after the biometric | D | 7.7, the own-card lab case with a `vta-mcp` agent |
| US-16 | Owner | As an Owner, I want to set limits and budgets and freeze my card, so that my agent spends only within them | Companion part 3, P-7 to P-12 | D | 7.7 (stage 2, companion part 3). **Assumption:** built with 7.7; fallback: the owner sets limits from `pnm` |
| US-17 | Member | As a Member adding a phone, I want to see which community I am adding it for, so that I approve for the right one | K2 is skipped when I am in one community or start from that community's screen, and K3a names the community | A2, A3 | 7.3, `ApprovalDevices.test.tsx` |
| US-18 | Member | As a Member adding a phone, I want to be told in plain words what an approval device can and cannot do, so that I know nothing is paid from my phone | K3a says what an approval device is and that nothing is ever paid from this phone | A3 | 7.3, `ApprovalDevices.test.tsx` |
| US-19 | Member | As a Member, I want to know the request really comes from my community, so that a fake code cannot fool me | A request whose community proof (for `authentication`) does not verify shows B2v and sends nothing | B2v, B2s | 7.4, `vtcApproverShown.test.ts` |
| US-20 | Member | As a Member, I want to see the shared-card liability warning first, in words I can act on, so that I know the risk before I approve | The warning is the first item on K5a and is also on K3a | B3, A3 | 7.5, `ApprovePayment.test.tsx` |
| US-21 | Member | As a Member whose approval the community refuses (expired, this phone removed on the website meanwhile, invalid), I want to be told which and what to do, so that I am not left guessing | B3r shows its own words for each refusal and says nothing was paid | B3r | 7.5, `ApprovePayment.test.tsx`, the refusal-codes lab case |
| US-22 | Member | As a Member after approving, I want to see whether it was paid, so that I need not go and check | K6 changes to "Paid." or "Not paid." from the community's status; the instruction to go back to the website stays until then | B4w, B4p, B4n | 7.6, `paymentStatus.test.ts` |
| US-23 | Member | As a Member who scans again after the app was closed, I want to be told why the code no longer works, so that I get a new one | B2r "This code was already opened. Go back to the website and press "I approved it — continue" to get a new code." | B2r | 7.6, `paymentStepUp.test.ts` |
| US-24 | Member | As a Member paying a seller that is a DID rather than a web address, I want to see the seller's identity, so that I know who is paid | K5a shows the seller's name when the target is a seller DID, and its web address otherwise | B3 | 7.6, `ApprovePayment.test.tsx` |
| US-25 | Member | As a Member whose community cannot be reached, I want to be told it is the community and not my agent, so that I try the right thing | A3g or B3g names the community, and nothing was sent | A3g, B3g | 7.3 and 7.5, `paymentEnrol.test.ts`, `ApprovePayment.test.tsx` |
| US-26 | Member | As a Member with no session at my VTA, I want to be told to reconnect, so that I know why nothing happens | A3h or B3h says the agent didn't answer and offers My Agent's "Try again", and nothing was sent | A3h, B3h | 7.3 and 7.5, `vtcApproverIdentity.test.ts` |
| US-27 | Member | As a Member, I want to see which phones can approve at a community and remove one that is not this phone, so that I know where my approvals can come from | F1 lists this community's phones and F2 removes another one | F | 7.6, `ApprovalDevices.test.tsx` |
| US-28 | Member | As a Member, I want to see what I approved and when, so that I can spot something I did not do | — | — | dropped: not in this plan; in the Appendix |
| US-29 | Member | As a Member, I want to be told when a payment is waiting, without scanning, so that I need not watch the website | — | — | dropped: not in this plan; in the Appendix |
| US-30 | Member | As a Member, I want to use large text, a screen reader and my own language, so that I can approve without help | At the largest system text size and with a screen reader, every K screen reads and works, in each language the app ships. Every string is in the translation files (the app's convention) and the K5 screen passes the accessibility checks of 7.5 | A, B, C, F | 7.5 (the K5 checks) and 7.6, `paymentsAccessibility.test.tsx` |
| US-31 | Member | As a Member with an Android phone, I want to add it and approve with my fingerprint or face, so that I am not left out because of the phone I own | On an Android phone with a strong biometric set up, Flows A and B work with the same screens and words as on an iPhone; the system prompt names the fingerprint or face. The key's own behaviour on Android is the pre-plan [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md)'s (7.9, moved); this story is what the member sees | A, B | 7.3 and 7.5, `ApprovalDevices.test.tsx`, `ApprovePayment.test.tsx`, lab case on a physical Android phone |
| US-32 | Member | As a Member with an iPhone, I want to approve with Face ID or Touch ID, so that only I can approve | On an iPhone, Flows A and B work and each approval asks for Face ID or Touch ID; a passcode alone does not approve. The key's behaviour is as built (`approverKey.ts`), kept by the pre-plan | A, B | 7.3 and 7.5, `vtcApproverKey.test.ts`, lab case on a physical iPhone |
| US-33 | Member | As a Member whose device can't hold an approval key (no strong biometric or no screen lock set up, or a device that can't keep the key safely), I want to be told why and what to do, so that I am not stuck | A0n says which, and offers the routes that really exist (this plan's §3.3): set up a biometric in Settings; add another phone of mine at the community; or add the VTI browser wallet on a computer at the community's website ("Add this browser's wallet"). Nothing is sent. Whether a device can hold the key (`notAvailable`) is the pre-plan's rule | A0n | 7.3, `ApprovalDevices.test.tsx` |
| US-34 | Member | As a Member whose Face ID or fingerprints changed, I want to be told this phone stopped approving and to add it again in one step, so that I can keep paying | The Payments section and a scan show "This phone stopped approving your Riverside FC payments, because the Face ID or fingerprints on it changed. Add it again." and "Add this phone again" removes the old device at the community and adds a new one. That a change ends the key (`lost`) is the pre-plan's guarantee on both platforms | A1l, B2l, A1u | 7.3, `paymentEnrol.test.ts`, lab case on both phones |
| US-35 | Member | As a Member paying for the first time, when the website tells me to add a device "from your wallet app (Payments → Approval devices)", I want to find exactly that in Keyring, so that my first payment is not a dead end | My Agent → Payments opens "Approval devices", and the community's screen has a Payments section, each leading to Flow A | A0, A | 7.1 and 7.3, `ApprovalDevices.test.tsx` |
| US-36 | Member | As a Member removed from the group or the community while a payment waits, I want to be told nothing was paid, so that I am not misled | Removed from the community: the community refuses the approval with `approverNotBound` and the phone shows B3r "can't approve" (§3.6). Removed from the group only: the approval is recorded and the phone shows K6, the website's re-sent payment is refused, and nothing is paid; the status read stays B4w and ends at B4 | B3r, B4, B4w | 7.5, `ApprovePayment.test.tsx`, lab case |
| US-37 | Member | As a Member whose agent no longer accepts this phone, I want to be told plainly, so that I reconnect it instead of retrying | A3a or B3a "Your agent no longer accepts this phone. Nothing was sent. Reconnect this phone to your agent in My Agent." | A3a, B3a | 7.3 and 7.5, `vtcApproverIdentity.test.ts`, `vtcApproverHolds.test.ts` |
| US-38 | Member | As a Member whose phone was handed a payment link by another app or page, I want Keyring to refuse it and say what to do, so that a payment only starts from something I chose to scan or paste | A `step-up` link opened by the system shows B0x, nothing is sent and the code is not spent: scanning or pasting it still works | B0x | 7.4, `paymentStepUp.test.ts`, `paymentDeepLink.test.tsx` |
| US-39 | Member | As a Member adding a second phone, I want to approve it from the phone that already approves my payments, so that nobody else can add a phone in my name | Upstream payments branch. The new phone shows A3w with a code; the phone that already approves scans it, shows A3s naming the new phone, and approves with its biometric; a tap of "I approved it — continue" on the new phone then shows A4 (A5 when it started from a scan). Still held: A3w-n. Five held taps, or the 15-minute hold ending: A3w-x, and the new key is deleted | H | 7.12, `paymentEnrolHeld.test.ts`, the lab case once upstream `main` has the change |
| US-40 | Member | As a Member whose last approval phone was removed, I want to be told the day and time I can add one again, so that I know when I can pay again | Upstream payments branch. A3c shows "You can add a phone again on {date} at {time}." from the refusal's `retryAfter`, in the phone's time zone, and the Payments section shows the same line with "Add this phone" turned off until then | H | 7.12, `paymentEnrolHeld.test.ts` |
| US-41 | Member | As a Member, I want to be warned when an approval phone is added or removed that I didn't change, and told what to do, so that someone else can't pay in my name unnoticed | Upstream payments branch. N1 or N2 names the change, the community, the device and when, and says to ask the community's administrators to freeze the card; N3 tells a removed phone that it was removed, when and why | H | 7.12, `approverNotices.test.ts` |
| US-42 | Member | As a Member about to change my keys, I want to be warned that it removes every approval phone and starts a 72-hour wait, so that I don't lose my approvals by surprise | Upstream payments branch. K0 shows before any Keyring action that rewrites the identity's keys (which ones is VTI-Q95), names the communities and how many phones approve, and says a card that asks the phone for every payment can't pay for those 72 hours | H | 7.12, `keyChangeWarning.test.tsx` |
| US-43 | Member | As a Member whose community asks my phone for payments sent with my own identity, I want to approve on my phone a payment my agent sent, seeing the card, group, seller and the most it will pay, so that my agent pays only what I agreed | Upstream payments branch. A row under Requests opens B3s, with K5a's checks and details and the warning "Approve only payments you or your agent should be making."; approving it sends the same answer as B3. Nothing opens it from a notification or a link (D29 B1) | H | 7.12, `agentPaymentRequest.test.tsx`, lab case with a `vta-mcp` agent |

A second device for the same member is a state the community handles (up to five
devices, each approving on its own), so US-7, US-9, US-27 and, on the upstream
payments branch, US-39 are its stories. A
payment that waits for a governor is the console's, not the phone's: the phone's
part ends at K6 either way, or at the status shown in B4p or B4n. Most
members meet the website's refusal first (US-35): the community makes a hand-off
code only for a member who already holds an approver
(`vtc-service/src/acl/bound_step_up.rs@007dd875e:709-713`, "A hand-off only where
the subject's own wallet can answer"), so a scan of a step-up code by a phone that
is not set up (K8b) happens only for a member with another device already.

## 2. Current state

### 2.1 Upstream (VTI `payments`; read at `f3c303394`, re-checked at `007dd875e` and at `9ad891f89`)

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
  of the member's own by DID, so one phone can remove another.
- **Upstream's approver changes (`payments` at `a4b80e1e8`, 2026-12-22; not
  released, not on `main`).** Only a member's first payment approver rests on the
  member's DID alone. A later `enrol/finish` is refused `permissionDenied` with
  `details.stepUpRequest` and `details.stepUpHandoff`, an `auth/step-up/approve-request`
  bound to that request's digest and offered only to the member's live payment
  approvers ("never a passkey or the device being added"; the approving device
  "shows the new approver's DID and label"); the enrolment stays open for up to
  fifteen minutes more, and "the same request sent again after the answer spends the
  step-up once and binds the approver", which "MUST be the statement first checked"
  (`approvers/enrol/finish/0.1` rule 7). After the member's last approver is removed,
  by the member or by a change of keys, `enrol/start` refuses
  `payments:enrollmentCoolingOff` (retryable, with `details.retryAfter`) for 72 hours
  (`enrol/start/0.1` rule 4; `revoke/0.1` rule 5). Each binding records the keys of
  the member's DID document, and a read that finds them changed removes every
  approver, `removedBy: keysChanged` (`enrol/finish/0.1` rule 8). Every held
  enrolment, enrolment and removal is a notice for the member's approvers, live ones
  and ones removed in the last thirty days, which read it "signing as themselves"
  with the new task `payments/community/approvers/notices/0.1`: request `{after}`;
  answer `{member, notices}`, oldest first, at most 100, each `{noticeId, at, kind,
  approverDid, label, removedBy}`, `kind` one of `enrollmentHeld`, `enrolled` and
  `removed`, `removedBy` one of `member` and `keysChanged`; kept at least 90 days;
  pull only. Its issuer must be the approver's own `did:key`: "Any other signer — the
  member's DID included — is refused". Its rule 4: "A device that finds a notice its
  owner did not cause SHOULD tell them plainly that someone else controls their DID,
  and how to stop the cards they pay with." (CONVENTIONS rule 10 and rule 9 of
  `enrol/finish/0.1`.)
- **The member's own step-up on a card (`memberStepUp`, same commit).** A governor
  may set `off`, `always` or `above` an amount on a card (`cards/limits/0.1` rule 3)
  or on a group's opening (`groups/open/0.1` rule 4); absent means `off`. While it
  applies, a pay the member signs with their own DID must name `maxAmount`
  (otherwise `payments:maxAmountRequired`) and takes the same operation-bound
  step-up as one from a sign-in key (`pay/0.1` rule 7; CONVENTIONS rule 11).
  `payments/community/mine` gives the member, per card, "the stricter of the card's
  and the group's" (`MemberCard.memberStepUp`, `common.schema.json` at `9ad891f89`).
- **The website and the browser wallet follow (`ead2eaf7e`, `9ad891f89`; plugin
  `f001531` on its `payments` branch).** The console sets and shows `memberStepUp`;
  the portal shows the member the stricter setting per card, shows a held enrolment
  with the step-up link and QR code "for the member's other device", and its "I
  approved it, continue" asks the wallet to send its same enrolment again within the
  15-minute hold. The browser wallet's `enrolApprover` answers `{held:
  {enrollmentId, stepUpHandoff, heldUntil}}` and resends the identical finish "at most
  five times"; it reads no notices unattended, since its device key "takes the
  member's gesture for each use".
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
  delegated`), which Keyring does not offer (§1); on the upstream payments branch,
  also unless `memberStepUp` asks for one (above).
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
| `auth/step-up/approve-response/0.7` (this plan's approval version, below) | `assertionMethod`, signed by the VTA as the member | `step_up_response_tasks.rs:21-22`: "made for `assertionMethod`, by a key the signer lists under `assertionMethod`"; `ATTESTATION_SLUGS` |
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

This plan returns `approve-response/0.7` with `assertionMethod` for every identity. The
answer's builder (`approveFlow.ts`), `proofPurposeFor` and the check of the returned
proof (`identitySignature.ts`) take both values from it, and nothing else names the
version or the purpose of an approval. A second version is then one more answer from
this function, plus whatever the VTA needs to be asked for it.

**Upstream's level-2 approval (read on `main` at `a4da97a59`, 2026-12-21, and on `payments` at `9ad891f89`, 2026-12-22; not run).**
VTI #3464 (`9184e9551`) added `auth/step-up/approve-response/0.8`: the 0.7 payload,
signed with the approver's `operational` key for `authentication` (VTI-KEY-089), for
an approver that separates its keys by role (key assurance level 2 or 3, whose
`assertionMethod` lists only attestation keys, which may not sign a Trust Task
document). The purpose follows the version, and a version a verifier does not know is
refused (`vta-sdk/src/trust_task_proof/purpose.rs`, `required_proof_purpose`). The
community on `main` serves 0.7 and 0.8. What matters here:

- **`payments` serves 0.8 since 2026-12-22.** `main` was merged into it at
  `a0591e405`, bringing VTI #3464; a community built from `9ad891f89` takes 0.7 and
  0.8.
- **A VTA can sign 0.8 since VTI #3467** (on `main`, and on `payments` through the
  same merge), which serves `vault/sign-trust-task/0.4` with a user-verification
  decision bound to the document. `vault/sign-trust-task` 0.1 and 0.2, which Keyring
  asks for, still refuse to sign an approval for `authentication` for every identity
  (`vta-service/src/operations/vault/sign_trust_task.rs`).
- **Member identities here are persona DIDs**, and upstream states "A persona DID
  has no key assurance level" (`vta-sdk/src/key_assurance/persona.rs`, VTI-KEY-191),
  so 0.7 is expected to keep working for them.
- A member identified by a DID at level 2 or 3 has no route to approve, on either
  branch. The VTA refuses to sign for `assertionMethod` with its attestation key.
  **Assumption:** the phone shows B3u then; no such identity was tried, and the
  words ("needs an update") would not be exact. Fallback:  B3r invalid.
- New communities on `main` are set up at level 2 by default (VTI #3432). That
  concerns the community's own keys, not the member's, and the phone verifies the
  community's request for `authentication` either way. Not run.

**When to revisit:** both halves are now on `payments` (VTI #3464, #3467). A second
answer from `approvalVersionFor` (0.8 for `authentication`, signed through
`vault/sign-trust-task/0.4`) is built when a member identity at level 2 or 3 is
claimed, and 7.8 is then repeated at the `payments` tip. No step waits on it.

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
  **Assumption:** that pre-plan has landed before this plan's release gate: `ApproverKeys`
  keeps its API and its failure codes (`notAvailable`, `exists`, `notUsable`,
  `cancelled`, `lost`, `unavailable`, `held`, `approverKey.ts:22-35`) and gives the
  four guarantees above on iPhone and Android alike, hardware-backed where the phone
  has it. **Why:** Brendan's decision of 2026-12-18 makes the key's parity a workstream
  of its own, built and unit-tested on `feat/android-approver-key` (open as [draft PR #54](https://github.com/tessero-pbc/tessero-keyring/pull/54), not yet merged) and proven on two physical phones (below). **Fallback:**
  if it has not landed, the release is for iPhone members only, with an Android
  phone shown A0n's "can't keep a key" words, which is the module's behaviour today
  (`availability.ts:8-9`). Brendan does not want that fallback ("Need Android and
  iPhone parity"); it is stated only so the plan can still ship. The Android approver key work (#54) exists for parity with iPhone.
  **Proven on two physical Android phones (2026-12-19 and 2026-12-20, companion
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
- **The key's type is written down.** Each approver record carries `alg`, today
  always `Ed25519`. A record with no `alg` is read as `Ed25519` (the records made
  before this). A record whose `alg` this version does not know is
  `unsupportedKeyType`, a failure of its own beside `notUsable` and `lost`: the key
  is kept, nothing is signed, and A1u says to update the app. **Why:** the type is
  otherwise only implied by the code, so a later key type (VTI-Q93) would read as a
  broken Ed25519 key, or be deleted as one. The record's field is this plan's (7.2,
  once the pre-plan has landed); the same tag on the sealed secret is asked of the
  pre-plan. **Fallback:** the record's `alg` alone decides.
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
  stopped approving your Riverside FC payments, because the Face ID or fingerprints
  on it changed. Add it again." (no date: the phone learns the key ended only when a
  read of it fails, so the line shows after that read, D29). "Add this phone again"
  first removes the old approver at the community (`approvers/revoke`, "not found"
  counts as removed, §3.4), so ended keys do not pile up towards the cap of five, then
  runs Flow A. On the upstream payments branch, if it was the member's only approver
  there, that removal starts the 72-hour wait (A3c), and A1l then adds "It's your
  only approval device at Riverside FC, so adding it again means a 72-hour wait."
  before the member taps.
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
   (§2.1), so the answer holds (but see §3.9). **Which key enrols** is the code's own
   rule (`approverKey.ts`, `toEnrol`): a new key, unless one is left here by an
   enrolment that did not finish (its record `made` or `sent`); that one is used again
   and never replaced, since the community may already have bound it. A `made` key
   never left the phone and enrols as a new one does. For a `sent` key the phone
   first reads `approvers/list`: if the community lists it, the phone marks it
   enrolled and shows K4a with no second enrolment; if not, it enrols with it. So
   `approverAlreadyBound` (upstream: "bound already, here, to anyone, or was bound and
   removed") can come only for a `sent` key the community bound and has since
   removed: the phone ends that key (`revoked`), makes a new one and enrols once more,
   and a second `approverAlreadyBound` is A4e. The `approvers/list` read and the one
   retry are new here; `toEnrol`'s reuse is existing code. If `await approverKeysAvailable()` (the pre-plan's rule, this plan's §3.3) is false, A0n.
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
   `approverNotDistinct` and a second `approverAlreadyBound` (step 1). On the upstream
   payments branch also: `payments:enrollmentCoolingOff` → A3c, and a held
   `enrol/finish` → A3w (§3.10). When this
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
   second scan finds the handle dead and shows B2r (K8a until 7.6 adds B2r). A read whose
   answer never reaches the phone may still have spent the handle: "Try again" reads
   once more, and a `notFound` then shows K8a's words (D29). While it reads, B2 shows
   "Checking this payment…", for a scan and a paste alike.
4. The answer is checked by `checkShownStepUp` (`vtcApprover/shownStepUp.ts`, §2.2),
   unchanged:
   - **the community's proof** verifies against the community's DID document for
     **`authentication`** (the community signs the request it returns with
     `sign_operational_doc`, `proofPurpose: authentication`,
     `vtc-service/src/credentials/signer.rs@007dd875e:455-462`, called from
     `step_up_handoff_tasks.rs:103-111`), and its issuer is `_from`; otherwise B2v;
   - **one proof or a proof set, and never fewer than all of it:** the request may
     carry a single proof or a set (upstream signs with every active key at once,
     VTI #3326, and verifies all or nothing, VTI #3377). Every proof in a set must
     verify, for `authentication`, by a key of the community's DID document; one that
     fails is B2v. A set holding a proof of a kind this version cannot check is
     refused as B2s, an answer of its own: it is not read as invalid, and the request
     is never accepted on the proofs the phone can check. The same rule holds for the
     proof the VTA returns (§3.2);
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
   - the operation's type is exactly `payments/community/pay/0.1` at its published
     address (one constant holding the whole address with its version, VTI-Q80,
     VTI-Q81), compared with any `#…` variant removed. D4's match by type address is
     exact: a `pay` of any other version shows "This code needs a newer version of the
     app." and nothing is sent. (A held enrolment's request carries
     `payments/community/approvers/enrol/finish/0.1` instead, which opens A3s, §3.10.)
     On the variant: `requests/show`
     returns the type "exactly as received" (`step_up_handoff_tasks.rs:10, :112-115`;
     `payment_tasks.rs:903`), and a type with a variant displays as `…#request`
     (`type_uri.rs:262-264` at `trust-tasks-rs-v0.47.0`; the workspace pins 0.48.0,
     `Cargo.toml:887` and `Cargo.lock:11118-11119`, whose `TypeUri` display and parse
     are the same as 0.47.0's, the only change being its serde derive). The type
     round-trips as sent: the website sends it bare (`members/payments-api.ts:13`),
     and `boundTo` is the digest over `doc.type_uri.to_string()`
     (`bound_step_up.rs:683`). The digest always uses the type as returned, never a
     normalised one.
   - the operation's payload holds `cardId`, `groupId`, `reference`, `target` and
     `maxAmount`, each of the shape its schema gives, and no other member
     (`vti-specs-payments/specs/payments/community/pay/0.1/payload.schema.json`,
     `additionalProperties: false`). `maxAmount` is optional there, but the device must
     show it (§4), so a request without it is refused. The digest covers the whole
     payload, so a member the phone does not show would be approved unseen: any member
     outside the five is B2b, before K5a.

   A failed check refuses with B2b (or B2v, B2s, K8b, B2l, K8a as above), and nothing
   is sent.
5. For display, the phone reads `payments/community/mine/0.1` as the member (label,
   brand, last four for `cardId`), and the group's name with
   `vtc/groups/show/0.1 {groupId}`, signed by the member, for the `groupId` in the
   operation's payload (`group_tasks.rs@007dd875e:1127-1156`: "an active member or an
   administrator"; an absent group and one the member cannot see are answered
   alike). **The card and the group must both be named** (rule 5, §4; D29): a card
   `mine` does not list or cannot be read shows B2c, and a group that cannot be read
   shows B2g; each sends nothing. There is no "Your group" fallback. This replaces the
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
   (`did:…?surface=…&point=…`) shows the seller's name (US-24), and until 7.6 adds the
   name it is shown whole, as plain text, with no part put forward as the name
   (companion 2026-12-23-al §2; VTI-Q102).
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
  agent); a phone with no connection at all shows B2o first (D29); a send that may
  have arrived (`mayHaveGone`) shows K6's words with "If the website shows a new
  code, approve that one." (the read spent the code, so the same code cannot be
  approved again). Any refusal ends that step-up: the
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
    website shows its refusal. The phone has shown K6, whose last sentence,
    "Riverside FC pays if your group still allows it.", covers this (D29 B9); the
    status read (7.6) stays B4w and ends at B4.
- **After the answer.** K6 sends the member back to the website, and the phone reads
  `payments/community/status/0.1`, signed as the member, with `{cardId, reference}`
  from the operation's payload (both required,
  `vti-specs-payments/specs/payments/community/status/0.1/payload.schema.json@007dd875e:8-11`;
  `payment_tasks.rs:1175-1199` matches the card and the member). Before the website
  re-sends the pay request there is no payment yet, and the answer is
  `payments:instrumentNotFound` (`payment_tasks.rs:49, :106-113`), the same code as a
  wrong card: after an approval it is read as "waiting" (B4w). The status is read once
  when the member comes back to Keyring within the 5 minutes (the life of the recorded
  approval), never in the background (D29), and again each time they come back within
  them. The
  answer `{payment}` carries `payment.state` (`PaymentState`,
  `vti-specs-payments/specs/payments/_shared/0.1/common.schema.json@007dd875e:440-456`): `captured` → B4p "Paid."; `denied`,
  `expired`, `failed` → B4n "Not paid."; `requested`, `awaitingApproval`, `held`,
  `released`, `submitted`, `unknown` → B4w; `refunded`, `disputed` → B4p "Paid."
  (it was paid; what happened after is the website's to show); an unknown state → B4w until the 5 minutes end, then B4w-x. `awaitingApproval` and `held` (a governor must approve) → B4g, which does not end at 5 minutes.
  `payments:walletUnavailable` (retryable) → B4w.

### 3.7 The own-card app (D3, settled)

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
  Link" (`vta-payments/src/link.rs:1-31`). The own-card app therefore starts with the
  simulated rail; a Link card is not claimed.
- **Gaps, registered:** the card's label and last four are only in the summary
  (VTI-Q85, `approval.rs:66-74`); an unverified seller is refused, not held, unless
  the operator allows it (VTI-Q86, `vta-payments/src/engine.rs:438-439`), so the
  "NOT verified" line shows only on such a VTA; the effect kind `payment.authorize`
  fails the task-consent schema's `kind` pattern `^[a-z][a-zA-Z0-9]*$` (VTI-Q90), so
  the phone must not validate `kind` against that pattern.

**Settled for the own-card app on 2026-12-22 (D29).** The own card sits on the same Payments page
under My Agent as "Approval devices", as "Your cards" (B3). It has one "Freeze this
card" control, the VTA's freeze, and no "Pause" (B4). A new card starts at 20 a
payment, 50 a day, 150 a week and 300 a month (USD), each editable (B5). Any
connected agent can be given a budget, and none has one by default (B6; drawn:
[stories 65](./agent-payments-plan/stories/mockups/65-d-budgets-for-agents.svg)). "Remove this card" asks first and names
the card's waiting payments; removing it declines them and ends its budgets (B7; drawn:
[stories 66](./agent-payments-plan/stories/mockups/66-d-remove-card.svg)). The owner's flow holds on Android as the member's does, with
Android's prompt "Approve with your fingerprint" (D29 rule). Flow D's errors are
three: the agent unreachable (B3e's words), the request expired while open, and the
approval refused (§6.1). The NOT-verified line carries a warning triangle in the
error colour, so it does not rest on colour alone.

**D3, settled by Brendan on 2026-12-20.** Yes, built after the community flow,
behind the same switch, on the simulated rail. For: one app for both of a person's
roles, and the design and mocks exist and hold at the tip. Against: it is larger (14
screens, companion 2026-12-18-al §3) and duplicates what an operator can do from
`pnm` today (§4 there), and a Link card asks a second approval in Link itself, so
it is not claimed. Fallback if wrong: drop 7.7; nothing in the community flow changes.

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

**The route, on iPhone and Android.** Keyring already reads a pasted trigger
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
| **Paste (chosen)** | Works today on both platforms with code Keyring has; no upstream change; no domain to host | Three actions instead of one tap; the member must know to press and hold, so Keyring has to tell them (the hint) | Built |
| A page we host that forwards to Keyring (our `invite/index.html` already turns a link into `tessero://invite…`, `app/universal-link-site/invite/index.html:81-97`) | One tap, once the website links there | The website builds the `link.trustoverip.org` link itself; our page is reached only if upstream links to it; that page forwards only the query, not the `#` fragment the step-up link uses | Rejected: a link that opens Keyring is refused |
| `tessero://` on the website (Keyring registers `tessero` on both platforms, and `isTriggerLink` accepts it) | One tap, no domain files | Upstream would name one wallet's scheme on a page meant for any wallet | Rejected: refused, as above |
| A forwarding page on `link.trustoverip.org` that hands off to a wallet's scheme or intent | One tap for every wallet | Not ours; the host has no DNS record today (§2.1), so there is no page to forward from | Rejected: refused, as above |
| The step-up link's host made configurable, as the sign-in link's already is (`admin_ui.sign_in_link_host`), so a community can name a host a wallet claims | One tap at a community that sets it; uses a setting upstream already has for sign-in | Not ours; a host per community and per wallet; still needs a page that keeps the `#` fragment | Rejected: refused, as above |
| The OS share sheet into Keyring | Familiar on Android | Keyring has no share target (no `ACTION_SEND` filter, no iOS share extension); a new native surface on each platform for one link | Rejected |
| Reading the clipboard when Keyring comes to the front | No button | iOS shows a paste banner each time and members did not ask to be read; surprises on both platforms | Rejected |

**Upstream ask.** VTI-Q87: a "Copy link" control beside "Open it in your wallet", or
the link shown as text. A link that opens a wallet would not help here, since it is
refused (below). Until then the member presses and holds the link to copy it.

**A payment link that opens Keyring directly is refused** (Alberto, 2026-12-21;
Brendan agrees). A `step-up` link is acted on only when it comes from Keyring's own
scanner or from a paste, or, for a payment the member's agent sends, from Keyring's
Requests list over the agent's own signed-in connection (D29 B1, §3.10); never from a
notification. One the system hands to Keyring (a `tessero://` link, an app
link, a tap in another app, the phone's camera) is refused: the phone does not call
`requests/show`, so the handle is not spent, sends nothing, and shows B0x "Tessero Keyring
doesn't open payment links from other apps. If you started this payment, scan its code
in Tessero Keyring, or copy the link and tap "Paste a payment link".", "Done". B0x
shows nothing taken from the link (no community, amount, seller or host). "Done" only
closes; B0x never offers a one-tap paste of the same link. **Assumption:** these words;
fallback:  any wording that names both routes. With the payments switch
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
  and upstream never binds one key twice. No community-flow step offers an invitation,
  so nothing here is blocked. **Assumption:** whichever plan first offers one gives
  each enrolment its own key; fallback: the phone says to remove the
  payment approval first.
- **Its questions:** two are covered here. Whether the member's VTA will sign the
  answer is what 7.8 confirms, and the step-up link's host is VTI-Q87.

Not part of this plan: #1574's work on the wallet sign-in itself (naming the
audience on the phone, allowing a browser's console signing key, and the community's
passkey rules). Its other questions are renumbered if and when it is ported.

### 3.10 Upstream's approver changes (upstream payments branch, not released)

What upstream changed is in §2.1. It is written in now and built once upstream `main`
has it (D29 A3, step 7.12). Until then a community on `payments` before `a4b80e1e8`
behaves as §3.4 says, and none of this shows.

**A later phone is held (US-39).** For a member who already holds a live payment
approver, the new phone's `enrol/finish` comes back `permissionDenied` with
`details.stepUpHandoff`. The new phone then:

1. keeps the signed `enrol/finish` document it sent, byte for byte, for the life of
   the hold (fifteen minutes from the refusal), and its key with the record `sent`;
2. shows A3w: "Approve this phone on your other phone", the instruction to scan the
   code with Tessero Keyring on the phone that already approves and then come back,
   the phone's label, the code made from `details.stepUpHandoff` (the same `step-up`
   trigger link the website shows for a payment) and the time left;
3. on each tap of "I approved it — continue", sends that same document again: never
   re-signed, never on a timer, at most five times. Bound → A4 (A5 if the enrolment
   started from a scan, and the payment code scanned before the wait is not reused).
   Still held → A3w-n. The fifth held answer, or the hold ending → A3w-x, and the new
   key and its record are deleted. Any refusal → A4e's words.

A held enrolment is approved only by scanning the new phone's code with a phone that
already approves (D29 rule). A pasted link, or one from Requests, whose request is an
enrolment is refused with B0x-e, and nothing is sent: a new phone is approved only from
a scan. On that phone, the scanner reads the link as §3.5 does;
the returned request's operation is `payments/community/approvers/enrol/finish/0.1`,
and the phone shows A3s, not K5a: the new device's label and its `did:key` from the
operation's payload, which the binding covers, and no amount, card or seller. Approve
asks for the biometric and sends the answer as §3.6 does, with the approval key's
statement bound to this request. A phone whose own key ended shows A1l instead, since
it cannot approve. The new phone never learns of a decline: its next tap just comes
back held (A3w-n). The other phone learns of the waiting enrolment from the
`enrollmentHeld` notice (below), as a row on the community's Payments section and on
Approval devices, "A new phone is waiting for your approval", which opens the scanner
with "Scan the code on your new phone's screen". Nothing wakes the phone (VTI-Q88).

**The 72-hour wait (US-40).** `payments:enrollmentCoolingOff` from `enrol/start` shows
A3c, with the time from `details.retryAfter` in the phone's time zone; no key is made
and nothing more is sent. Until that time the community's Payments section shows the
same line, with "Add this phone" turned off, and turns it back on afterwards; no
reminder is sent, since nothing can wake the phone. When the removal was not the
member's own (D29 B8), A3c says "Didn't remove them yourself? Ask Riverside FC's
administrators to freeze the card."; C2 says it before removing the only device (§6.1).

**Notices (US-41).** The phone reads `payments/community/approvers/notices/0.1` with
each of its live approver keys, and with a removed one for its 30 days, keeping the
last `noticeId` per approver as `after`. A notices answer is taken only when the
community signed it as the reply to this read; anything else shows nothing and moves no
cursor. A notice the phone itself caused (its own
enrolment or removal, from its own record) is dropped. Any other `enrolled` or
`enrollmentHeld` notice shows N1 (or the waiting row above, while the member is adding
a phone with this one), a `removed` one N2, and a notice that removes this phone N3,
with words per `removedBy`. N1 and N2 say to ask the community's administrators to
freeze the card and offer "Remove this phone" for the device the notice names (D29
B8), which sends `approvers/revoke` for it, signed as the member. **Assumption:** a
notices read signs with the approver key, and every use of that key asks for the
biometric (§3.3, guarantee 1), so the phone reads notices when the member opens the
community's Payments section or Approval devices, each read asking once. **Why:** upstream
refuses any other signer, so the read cannot be unattended (VTI-Q100). **Fallback:** a "Check for changes" control in the same places, and no read on opening.
Either way, a change to the identity's own keys needs no notices read: the phone reads
the identity's DID document, which needs no approval key, and shows N4 when its keys
differ from those recorded at enrolment. N3 stays for the notice path.

**Before a key change (US-42).** A change to the keys of the member's DID document
removes every approver and starts the 72 hours. K0 shows before any Keyring action that
rewrites the identity's keys, naming the communities where this phone approves and how
many phones approve, with a line for cards set to `always`. A change made at the VTA
shows A3c afterwards (D29 B10). **Assumption:** which Keyring actions those are is read
in 7.12 from Keyring's own calls (VTI-Q95 asks upstream which operations change a
persona DID's keys). **Fallback:** K0 before every Keyring action that asks
the VTA to rotate or replace a key of the identity.

**A payment the member's agent sends (US-43).** Where a card or group asks for the
member's phone (`memberStepUp`), a pay signed with the member's own DID is refused with
a hand-off, and that goes to whoever sent the pay. For the member's agent, the hand-off
reaches Keyring's Requests list over the agent's own signed-in connection (D29 B1).
Until the request is read and checked, the row shows only which connected agent passed
it and when; no community, amount or seller. The row shows when it arrived. It goes
after 5 minutes on the phone's own clock, the longest a step-up request lives
(VTI-LNK-125, §3.5 step 1), or sooner once the request has been read. A request that
fails §3.5 when opened shows its refusal, and the row is removed. A connected agent has
at most three waiting payment rows. The row opens B3s, read and checked exactly as §3.5 says, on
one neutral screen pushed from Requests: K5a's details, the lines "Started by you or your agent" and "Sent to
this phone by {{agent}}", and the warning "Approve only payments you or your agent
should be making.". Nothing opens B3s from a notification or a link. The phone cannot
tell whether the member or their agent signed the pay, so the sheet does not say who
started it; it names the connected agent that passed the request. `payments:maxAmountRequired` goes to the sender, never to the
phone. The community's Payments section shows, per card, when the phone is asked, from
`payments/community/mine` (`memberStepUp`): "Riverside FC asks this phone for payments
over {amount}." or "… for every payment." **Assumption:** the agent puts the hand-off
into a request it already sends Keyring over agent connect. **Fallback:**
US-43 is not claimed until that channel exists; scanning or pasting stays the route
for a website payment only.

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
  and forks no library. The Android approver key work (#54) exists for parity with iPhone.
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
- **An agent's payment from a notification** is rejected (D29 B1): it would open an
  approval the member did not go to Keyring for. Requests, over the agent's own
  connection, is the one route.
- **"Your group" when the group cannot be read** is dropped (D29): rule 5 says the
  device MUST name the group, as it must the card.
- **A held enrolment answered from the notice alone** is rejected (D29): the notice
  carries no hand-off, and every approval already comes from a scan or a paste.
- **Resending a held enrolment on a timer** is rejected: each resend makes another
  notice, and the browser wallet stops at five (§2.1).
- **Starting with the own-card app** is the alternative to D3's order (settled the other way); the community
  flow goes first because it is smaller and the branch's own guide asks for it.
- **A signed "denied" answer on Decline** is allowed by the specification
  (`didSigned`) and would be auditable; this plan sends nothing, as the 17 Dec
  Keyring ask says, and the step-up lapses.

## 6. UX: screens, states, copy, accessibility

### 6.1 Flow walkthroughs

Screens are the PNG strips in [`agent-payments-plan/screens/`](./agent-payments-plan/screens/), by their K or V number. K1–K8 are revised: frames marked "revised" keep their strip's number but have new or changed words. Every frame is drawn with the plan kit in [`agent-payments-plan/mockups/`](./agent-payments-plan/mockups/) and [`agent-payments-plan/stories/mockups/`](./agent-payments-plan/stories/mockups/), linked from its row. Words marked "(D29)" are the answers Alberto accepted on 2026-12-22; frames marked "upstream payments branch" are built once upstream `main` has the change (§3.10).

#### Flow A: Add this phone as an approval device

**Who:** Member, on an iPhone or an Android phone
**Entry:** the website's refusal of a first payment, which says to add a device "from your wallet app (Payments → Approval devices)" (A0); the Payments section on a community's screen, "Add this phone" (the community is known, A2 is skipped); My Agent → Payments → "Approval devices", "Use this phone at a community"; K8b "Add this phone"; or "Add this phone again" (A1l, B2l)
**Preconditions:** the switch is on; the member holds an identity at the community
**Stories:** US-2, US-7, US-9, US-10, US-11, US-17, US-18, US-20, US-25, US-26, US-30, US-31, US-32, US-33, US-34, US-35, US-37

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| A0 | V1 (strip c3); the refusal: [web 01](./agent-payments-plan/web/01-a0-website-refusal.svg) | the website's "paying from this page needs your approval on a device of yours, and you have none enrolled at this community: enrol one from your wallet app (Payments → Approval devices), or pay from your own agent" (`payment_tasks.rs@007dd875e:879-881`), shown inside the pay form next to the card it is about (D29: a suggestion to the website, which is the VTC's) | opens Keyring, then My Agent → Payments, or the community's screen | none | A1 | 7.1, `ApprovalDevices.test.tsx` |
| A0n | [07 no lock](./agent-payments-plan/mockups/07-a0n-no-lock.svg), [08 can't keep the key](./agent-payments-plan/mockups/08-a0n-cant-keep-key.svg), [12 from My Agent](./agent-payments-plan/stories/mockups/12-a0n-no-community.svg), [13 Open Settings](./agent-payments-plan/stories/mockups/13-a0n-open-settings.svg) | no biometric or no screen lock: "To approve payments, this device needs a screen lock and Face ID or a fingerprint set up. Set them up in Settings, then come back.", "Done"; a device that can't keep the key safely: "This device can't keep an approval key safely, so it can't approve payments. You can approve on another phone of yours: add it in Tessero Keyring there. Or, on a computer, add the VTI browser wallet on Riverside FC's website.", "Done" | taps "Done", or leaves for Settings | nothing sent; on return from Settings A1 checks again (`notAvailable` is the pre-plan's answer) | end, or A1 | 7.3, `ApprovalDevices.test.tsx` |
| A1 | K1b (strip c1, revised); drawn: [stories 05](./agent-payments-plan/stories/mockups/05-a1-c1-approval-devices.svg), [stories 06](./agent-payments-plan/stories/mockups/06-a1-community-payments-section.svg) | "Approval devices", "This phone can approve payments you start on a community's website. It approves only your own payments with that community's cards.", "This phone doesn't approve payments at any community yet.", "Use this phone at a community", the paste hint and "Paste a payment link" (§3.8); on a community's screen the Payments section shows "Add this phone" first, then the paste hint directly above "Paste a payment link", then "Lost a phone?" last (D29) | taps "Use this phone at a community" | lists the communities the member is in; A1n when there are none; A0n instead when the key store answers `notAvailable` | A2 | 7.3, `ApprovalDevices.test.tsx` |
| A1n | [stories 07](./agent-payments-plan/stories/mockups/07-a1n-no-communities.svg) | "You're not a member of any community yet. Join one, then add this phone there.", "Done" (D29) | taps "Done" | none | end | 7.3, `ApprovalDevices.test.tsx` |
| A1l | [09](./agent-payments-plan/mockups/09-a1l-stopped-approving.svg), [14 only device](./agent-payments-plan/stories/mockups/14-a1l-add-again-wait.svg), [15 community screen](./agent-payments-plan/stories/mockups/15-a1l-community-section.svg) | after a read of the key fails, in the community's Payments section or on K1b: "This phone stopped approving your Riverside FC payments, because the Face ID or fingerprints on it changed. Add it again.", "Add this phone again" (no date, D29); upstream payments branch, when it is the only approver there, also "It's your only approval device at Riverside FC, so adding it again means a 72-hour wait." | taps "Add this phone again" | `approvers/revoke` for the old approver ("not found" counts as removed); deletes the ended record | A3, or A3c on the upstream payments branch when it was the only one | 7.3, `paymentEnrol.test.ts` |
| A1u | [stories 50](./agent-payments-plan/stories/mockups/50-a1u-key-unusable-in-this-version.svg) | "Tessero Keyring can't use this phone's approval key for Riverside FC in this version of the app. Nothing was sent. Update the app, then try again.", "Done" | taps "Done" | none; the key and its record are kept (`unsupportedKeyType`, §3.3) | end | 7.2, `vtcApproverKey.test.ts` |
| A2 | K2 (strip c1); drawn: [stories 08](./agent-payments-plan/stories/mockups/08-a2-which-community.svg) | "Which community?", the communities, "Cancel" | taps "Riverside FC" | none; skipped when opened from a community's screen (its `communityDid` is in the route, `screens/VtiCommunity.tsx:71`), or when the member holds exactly one current membership with this agent (`listMemberships()` filtered by `isCurrentMembership` and `ofCurrentAgent`, `module/VtiCommunityStore.ts:102, :268`, as `screens/MyAgent.tsx:147` lists them) | A3 | 7.3, `ApprovalDevices.test.tsx` |
| A3 | K3a (strip c1, revised); drawn: [stories 09](./agent-payments-plan/stories/mockups/09-a3-add-this-phone.svg) | "Who answers for spending on a shared card isn't settled yet. Approve only payments you started.", "Add this phone as an approval device at Riverside FC?", "An approval device is a phone you choose to say yes to your payments.", "You'll approve payments you start on Riverside FC's website with this phone and {{biometric}}. Nothing is ever paid from this phone.", "Add this phone", "Cancel" | taps "Add this phone" | checks locally for an existing record; `enrol/start`, signed by the VTA as the member | A3f | 7.3, `paymentEnrol.test.ts` |
| A3f | K3b (strip c1, revised); drawn: [stories 10](./agent-payments-plan/stories/mockups/10-a3f-adding-face-id.svg), [stories 11 Android](./agent-payments-plan/stories/mockups/11-a3f-android-two-prompts.svg) | the system prompt for {{biometric}}, with "Adding this phone · 1 of 2", then "2 of 2", under the same title on Android (D29) (on Android also when the key is made, as the pre-plan's key store asks, so Android prompts twice and iPhone once: proven on the S20+ and the S25+, this plan's §3.3. **Assumption:** a TEE-only phone and a Pixel do the same; fallback: the pre-plan's asymmetric wrapping key removes the seal prompt, and A3f shows one prompt) | looks at or touches the phone | makes the approver key; signs the statement; `enrol/finish` | A4, or A5 when started from a scan | 7.3, `paymentEnrol.test.ts` (the key store's own tests are the pre-plan's, 7.9 moved) |
| A3a | [10](./agent-payments-plan/mockups/10-a3a-agent-no-longer-accepts.svg) | "Your agent no longer accepts this phone. Nothing was sent. Reconnect this phone to your agent in My Agent.", "Done" | taps "Done" | nothing sent; the agent is held (`holds.ts`) | end | 7.3, `vtcApproverIdentity.test.ts`, `vtcApproverHolds.test.ts` |
| A3e | [11](./agent-payments-plan/mockups/11-a3e-cant-reach-agent.svg), [17 A3o](./agent-payments-plan/stories/mockups/17-a3o-phone-offline.svg) | "Tessero Keyring couldn't reach your agent. Nothing was added. Try again." | taps "Try again" | none was sent | A3 | 7.3, `vtcApproverIdentity.test.ts` |
| A3g | [12](./agent-payments-plan/mockups/12-a3g-cant-reach-community.svg), [17 A3o](./agent-payments-plan/stories/mockups/17-a3o-phone-offline.svg) | "Tessero Keyring couldn't reach Riverside FC. Nothing was added. Try again." | taps "Try again" | none was sent | A3 | 7.3, `paymentEnrol.test.ts` |
| A3o | [stories 17](./agent-payments-plan/stories/mockups/17-a3o-phone-offline.svg) | "This phone is offline. Connect it to the internet, then try again. Nothing was added.", "Try again", "Done" (D29: shown first when the phone has no connection at all; A3e and A3g only when the phone is online and that party failed) | taps "Try again" | nothing sent | A3 | 7.3, `paymentEnrol.test.ts` |
| A3h | [13](./agent-payments-plan/mockups/13-a3h-agent-didnt-answer.svg) | "Your agent didn't answer. Check your connection, then try again.", "Try again", "Done" | taps "Try again" | reopens the VTA session with `vtaAgent.tryAgainNow` (`module/vtaAgent.ts:3880`), as My Agent's "Try again" does (`screens/VtaAgentHome.tsx:826-835`, `VtaLink.TryAgainNow`); nothing was sent | A3 when the session is back, else A3h | 7.3, `vtcApproverIdentity.test.ts` |
| A4 | K4a (strip c1); drawn: [stories 71](./agent-payments-plan/stories/mockups/71-a4-phone-added.svg); the website's list: [web 02](./agent-payments-plan/web/02-a4-device-label.svg) | "This phone now approves your Riverside FC payments.", "Done" | taps "Done" | records the approver | end | 7.3, lab case |
| A4b | K4b (strip c1, revised); drawn: [stories 16](./agent-payments-plan/stories/mockups/16-a4b-five-devices.svg) | "You have five approval devices at Riverside FC already. Remove one under Approval devices, then add this phone.", an "Approval devices" button opening F1 (D29), "Done" | taps "Approval devices" or "Done" | none | end | 7.3, `paymentEnrol.test.ts` |
| A4c | K4c (strip c1); drawn: [stories 68](./agent-payments-plan/stories/mockups/68-a4c-already-a-device.svg) | "This phone is already an approval device at Riverside FC." | taps "Done" | none; found from this phone's own record before `enrol/start` | end | 7.3, `paymentEnrol.test.ts` |
| A4e | [14](./agent-payments-plan/mockups/14-a4e-not-added.svg) | "Riverside FC didn't add this phone. Try again." | taps "Done" | the key is deleted | end | 7.3, `paymentEnrol.test.ts` |
| A5 | [15](./agent-payments-plan/mockups/15-a5-added-from-a-scan.svg) | "This phone now approves your Riverside FC payments. Go back to the website and press "I approved it — continue" to get a new code.", "Done" | taps "Done" | records the approver; the scanned code is not reused | end | 7.3, lab case |

**Alternate states:** empty A1, A1n · error A3e, A3g, A3h, A3a, A3o, A4e, A0n, A1u · waiting A3f (the prompt, then "Adding this phone…" on the button) · expired A4e (an enrolment that lapsed) · cancel A2 or A3 "Cancel" leads back to A1 (from a community screen, back to it); cancelling the biometric prompt leaves A3 with nothing sent · permission denied: a refused biometric leaves A3 with nothing sent; a device that can't hold a key, A0n; the agent refusing this phone, A3a

*Settled (A3h):* My Agent's existing "Try again" (`vtaAgent.tryAgainNow`) is the way to reopen the session, and A3h reuses it and its words (`VtaLink.AgentDidNotAnswer`, `VtaLink.TryAgainNow`); there is no "Reconnect" button in Keyring (companion 2026-12-18-bam-3).

#### Flow B: Approve a payment started on the website

**Who:** Member, on an iPhone or an Android phone
**Entry:** the website's step-up code, scanned on the QR Code tab; or, on the same phone, the website's link copied and pasted into Keyring (B0, B0p)
**Preconditions:** the switch is on; this phone is an approval device at the community (else B2n or B2l)
**Stories:** US-3, US-4, US-5, US-6, US-7, US-8, US-11, US-12, US-14, US-19, US-20, US-21, US-22, US-23, US-24, US-25, US-26, US-30, US-31, US-32, US-34, US-36, US-37, US-38

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| B0 | V2 (strip c3); a "Copy link" control, VTI-Q87: [web 03](./agent-payments-plan/web/03-b0-copy-link.svg) | the website's "On the phone with your wallet? Open it in your wallet. The code works until 14:05." | presses and holds the link, chooses "Copy link" | the browser copies the link | B0p | 7.4, lab case on both phones |
| B0p | [16](./agent-payments-plan/mockups/16-b0p-paste-a-payment-link.svg), [29 iPhone's paste permission](./agent-payments-plan/stories/mockups/29-b0p-allow-paste.svg) | "Paste a payment link" | taps it | reads the clipboard once; routes it as a scan (§3.8) | B2, or B0e | 7.1 and 7.4, `paymentStepUp.test.ts` |
| B0e | [17](./agent-payments-plan/mockups/17-b0e-not-a-payment-link.svg) | "That isn't a payment link. Copy the link from the website first.", "Done" | taps "Done" | nothing sent | end | 7.4, `paymentStepUp.test.ts` |
| B0x | [18](./agent-payments-plan/mockups/18-b0x-link-from-another-app.svg), [30 B0x-e](./agent-payments-plan/stories/mockups/30-b0x-e-enrolment-link.svg) | "Tessero Keyring doesn't open payment links from other apps. If you started this payment, scan its code in Tessero Keyring, or copy the link and tap "Paste a payment link".", "Done" | opens a `step-up` link from another app, a page or the camera | refuses before any request (§3.8) | end | 7.4, `paymentDeepLink.test.tsx` |
| B1 | V2 (strip c3) | the code | scans it on the QR Code tab | `triggerLink.ts` reads it | B2 | 7.4, `paymentStepUp.test.ts` |
| B2 | [31 scan](./agent-payments-plan/stories/mockups/31-b2-reading.svg), [32 paste](./agent-payments-plan/stories/mockups/32-b2-reading-a-pasted-link.svg), [33 read failed](./agent-payments-plan/stories/mockups/33-b2-cant-reach-community.svg) | "Checking this payment…" with a spinner, for a scan and a paste alike (D29) | waits | §3.5 steps 2–6; a read that fails on the way: "Try again" reads once more, and `notFound` then shows K8a's words | B3 | 7.4, `paymentStepUp.test.ts` |
| B2x | K8a (strip c2, revised); drawn: [mockups 28](./agent-payments-plan/mockups/28-b3r-expired.svg) | "This code has expired. Go back to the website and press "I approved it — continue" to get a new code.", "Done" | taps "Done" | nothing sent | end | 7.4, `paymentStepUp.test.ts` |
| B2n | K8b (strip c2, revised); drawn: [stories 35](./agent-payments-plan/stories/mockups/35-b2n-not-set-up.svg) | "This phone isn't an approval device at Riverside FC yet. Add it here, or approve on the phone you added.", "Add this phone", "Done" | taps "Add this phone" or "Done" | none | A3, or end | 7.4, `vtcApproverShown.test.ts` |
| B2l | [19](./agent-payments-plan/mockups/19-b2l-stopped-approving.svg) | "This phone stopped approving your Riverside FC payments, because the Face ID or fingerprints on it changed. Add it again.", "Add this phone again", "Done" | taps "Add this phone again" | none sent yet | A1l's system step, then A3 | 7.4, `paymentStepUp.test.ts` |
| B2m | K8c (strip c2); drawn: [stories 69](./agent-payments-plan/stories/mockups/69-b2m-not-a-member.svg) | "You're not a member of this community in Keyring.", "Done" | taps "Done" | nothing sent | end | 7.4, `paymentStepUp.test.ts` |
| B2b | [20](./agent-payments-plan/mockups/20-b2b-doesnt-match.svg) | "This request doesn't match the payment. Nothing was approved.", "Done" | taps "Done" | nothing sent | end | 7.4, `vtcApproverShown.test.ts` |
| B2v | [21](./agent-payments-plan/mockups/21-b2v-cant-confirm.svg) | "Tessero Keyring couldn't confirm this request is from Riverside FC. Nothing was approved.", "Done" (D29) | taps "Done" | nothing sent | end | 7.4, `vtcApproverShown.test.ts` |
| B2s | [stories 67](./agent-payments-plan/stories/mockups/67-b2s-signing-unsupported-in-this-version.svg) | "Tessero Keyring can't check how this request is signed in this version of the app. Nothing was approved. Update the app, then get a new code from the website.", "Done" | taps "Done" | nothing sent (a proof set with a proof of an unknown kind, §3.5) | end | 7.4, `vtcApproverShown.test.ts` |
| B2c | [stories 36](./agent-payments-plan/stories/mockups/36-b2c-card-unreadable.svg) | "Tessero Keyring couldn't read this card at Riverside FC. Nothing was approved.", "Done" (D29) | taps "Done" | nothing sent | end | 7.4, `paymentStepUp.test.ts` |
| B2g | [stories 37](./agent-payments-plan/stories/mockups/37-b2g-group-unreadable.svg) | "Tessero Keyring couldn't read your group at Riverside FC. Nothing was approved.", "Done" (D29; there is no "Your group" fallback) | taps "Done" | nothing sent | end | 7.4, `paymentStepUp.test.ts` |
| B2o | [stories 34](./agent-payments-plan/stories/mockups/34-b2o-phone-offline.svg) | "This phone is offline. Connect it to the internet, then try again. Nothing was approved.", "Try again", "Done" (D29: before B3e or B3g) | taps "Try again" | nothing sent | B2, or B3 while the code is live | 7.4 and 7.5, `paymentStepUp.test.ts` |
| B2r | [22](./agent-payments-plan/mockups/22-b2r-already-opened.svg) | "This code was already opened. Go back to the website and press "I approved it — continue" to get a new code.", "Done" | taps "Done" | nothing sent | end | 7.6, `paymentStepUp.test.ts` |
| B3 | K5a (strip c2, revised); drawn: [stories 38](./agent-payments-plan/stories/mockups/38-b3-approve-a-payment.svg), [39 under a minute](./agent-payments-plan/stories/mockups/39-b3-under-a-minute.svg), [40 other currencies](./agent-payments-plan/stories/mockups/40-b3-other-currencies.svg), [41 seller DID](./agent-payments-plan/stories/mockups/41-b3-seller-did.svg), [42 largest text](./agent-payments-plan/stories/mockups/42-b3-largest-text.svg) | "Who answers for spending on a shared card isn't settled yet. Approve only payments you started.", "Riverside FC asks", "Approve a payment", "Up to 40.00 USD" (in the currency's own decimals), Seller "sportshop.example/kit/ball-5" (the seller's name when the target is a seller DID), Card "Club card · visa ···· 4242", Group "Under-10 coaches", "The seller sets the price. Riverside FC pays only if it's no more than this.", "2 min left" (whole minutes, then "Less than a minute left", no seconds; at expiry it becomes K8a, D29), "Approve", "Decline". Amounts use the phone's locale for separators, the code after the number ("4,000 JPY") and the currency's standard decimals; an asset code not on that list shows exactly as the request gives it, never rounded; a screen reader says the number and the currency's name (D29). At the largest text size Approve and Decline come after the details, reached by scrolling, and the warning is on screen when it opens (D29) | taps "Approve" | the biometric prompt | B3f | 7.5, `ApprovePayment.test.tsx`, `currencyDecimals.test.ts` |
| B3f | K5b (strip c2, revised); drawn: [stories 43](./agent-payments-plan/stories/mockups/43-b3f-approve-face-id.svg), [stories 44 Android](./agent-payments-plan/stories/mockups/44-b3f-android-fingerprint.svg), [45 no named biometric](./agent-payments-plan/stories/mockups/45-b3f-no-named-biometric.svg) | the system prompt for {{biometric}} | looks at or touches the phone | signs the statement; the VTA signs the answer; sends it. `agentNeedsApproval`: the agent's own consent screen, then back to K5a for the same request while it is live, its time line still running; expired meanwhile, K8a (D29 rule) | B4, or B3r when refused | 7.5, `vtcApproverFlow.test.ts` |
| B3n | [stories 46](./agent-payments-plan/stories/mockups/46-b3n-biometric-unavailable.svg) | "{{biometric}} isn't available right now. Nothing was approved. Try again in a moment.", "Try again", "Done", for the key store's `notUsable` and `unavailable`; its `held` shows B3a's words, as the gate's `held` does (D29) | taps "Try again" | nothing sent | B3 while the code is live | 7.5, `ApprovePayment.test.tsx` |
| B3d | K7 (strip c2); drawn: [stories 70](./agent-payments-plan/stories/mockups/70-b3d-declined.svg) | "Declined. Nothing will be paid.", "Done" | taps "Decline", then "Done"; or leaves the screen | nothing sent | end | 7.5, `ApprovePayment.test.tsx` |
| B3a | [23](./agent-payments-plan/mockups/23-b3a-agent-no-longer-accepts.svg) | "Your agent no longer accepts this phone. Nothing was approved. Reconnect this phone to your agent in My Agent.", "Done" | taps "Done" | nothing sent; the agent is held | end | 7.5, `vtcApproverIdentity.test.ts` |
| B3e | [24](./agent-payments-plan/mockups/24-b3e-cant-reach-agent.svg), [34 B2o](./agent-payments-plan/stories/mockups/34-b2o-phone-offline.svg) | "Tessero Keyring couldn't reach your agent. Nothing was approved. Try again." | taps "Try again" | none was sent | B3 | 7.5, `vtcApproverIdentity.test.ts` |
| B3g | [25](./agent-payments-plan/mockups/25-b3g-cant-reach-community.svg), [34 B2o](./agent-payments-plan/stories/mockups/34-b2o-phone-offline.svg) | "Tessero Keyring couldn't reach Riverside FC. Nothing was approved. Try again." | taps "Try again" | none was sent | B3 | 7.5, `ApprovePayment.test.tsx` |
| B3h | [26](./agent-payments-plan/mockups/26-b3h-agent-didnt-answer.svg) | "Your agent didn't answer. Check your connection, then try again. Nothing was approved.", "Try again", "Done" | taps "Try again" or "Done" | `vtaAgent.tryAgainNow`, as A3h; nothing sent | B3 while the code is live, else K8a; or end | 7.5, `vtcApproverIdentity.test.ts` |
| B3u | [27](./agent-payments-plan/mockups/27-b3u-agent-needs-update.svg) | "Your agent needs an update before it can approve payments. Nothing was sent.", "Done" | taps "Done" | nothing sent | end | 7.5, `vtcApproverIdentity.test.ts` |
| B3r | [28 expired](./agent-payments-plan/mockups/28-b3r-expired.svg), [29 can't approve](./agent-payments-plan/mockups/29-b3r-cant-approve.svg), [30 invalid](./agent-payments-plan/mockups/30-b3r-invalid.svg) | the community refused as expired: "This code has expired. Go back to the website and press "I approved it — continue" to get a new code."; as can't approve: "This phone can't approve at Riverside FC any more: it was removed there, or you are no longer a member. Nothing was paid. If you are still a member, add it again, then press "I approved it — continue" on the website.", "Add this phone"; as invalid: "Riverside FC didn't accept this approval. Nothing was paid. Go back to the website and press "I approved it — continue" to get a new code.", "Done" | taps "Done" or "Add this phone" | the answer's refusal code picks the words (§3.6); can't approve drops the local record | end, or A3 | 7.5, `ApprovePayment.test.tsx`, the refusal-codes lab case |
| B4 | K6 (strip c2, revised); drawn: [stories 49](./agent-payments-plan/stories/mockups/49-b4-approved.svg) | "Approved. Go back to the website and press "I approved it — continue" within 5 minutes. Riverside FC pays if your group still allows it.", "Done" (the last sentence D29 B9) | goes back to the website | the community recorded the approval for 300 s | B5 | 7.5, lab case |
| B4m | [stories 51](./agent-payments-plan/stories/mockups/51-b4m-may-have-gone.svg) | a send that may have arrived (`mayHaveGone`): K6's words, then "If the website shows a new code, approve that one.", "Done" (D29) | goes back to the website | none | end | 7.5, `vtcApproverFlow.test.ts` |
| B4w | [31](./agent-payments-plan/mockups/31-b4w-waiting-to-pay.svg) | K6's words, then "Waiting for Riverside FC to pay…", "Done" (D29) | comes back to Keyring within the 5 minutes | asks `payments/community/status` with `{cardId, reference}` once on each return, never in the background (D29 rule); `instrumentNotFound` means not yet | B4p, B4n, B4g, or B4w-x after 5 minutes | 7.6, `paymentStatus.test.ts` |
| B4w-x | [stories 52](./agent-payments-plan/stories/mockups/52-b4w-x-no-answer.svg) | "Riverside FC hasn't said whether it paid. Check its website.", "Done" | taps "Done" | none | end | 7.6, `paymentStatus.test.ts` |
| B4g | [stories 53](./agent-payments-plan/stories/mockups/53-b4g-waiting-for-governor.svg) | "Riverside FC's administrators need to approve this payment. You'll see the result on its website.", "Done" | taps "Done" | none; `awaitingApproval` or `held` | end | 7.6, `paymentStatus.test.ts` |
| B4p | [32](./agent-payments-plan/mockups/32-b4p-paid.svg) | "Paid.", "Done" | taps "Done" | none | end | 7.6, `paymentStatus.test.ts` |
| B4n | [33](./agent-payments-plan/mockups/33-b4n-not-paid.svg) | "Not paid. Nothing was charged.", "Done" | taps "Done" | none | end | 7.6, `paymentStatus.test.ts` |
| B5 | V3 (strip c3) | the website's "Paid." | none | the community pays once | end | 7.5, lab case |

**Alternate states:** empty: none, because the screen opens only for a read request; an empty clipboard is B0e · error B0e, B0x, B2b, B2v, B2s, B2c, B2g, B2o, B3a, B3e, B3g, B3h, B3n, B3u, B3r · waiting B2 (and B3f, B4w, B4g) · expired B2x, B2r, and a code that expires while B3 is open answers as B2x; a recorded approval not used within 5 minutes makes the website show a new code (B4's words say so) · cancel B3d; cancelling the biometric prompt leaves B3 with nothing sent · permission denied: a refused biometric leaves B3 with nothing sent; a refused paste leaves B0p; a non-member B2m; the agent refusing this phone B3a; a phone whose key ended B2l

#### Flow C: Remove this phone, and a lost phone

**Who:** Member
**Entry:** the Payments section on a community's screen, or My Agent → Payments → Approval devices, "Remove" on a row; for a lost phone, the line "Lost a phone?" in the same places
**Preconditions:** for C1, this phone is an approval device at the community
**Stories:** US-13, US-30

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| C0 | [34](./agent-payments-plan/mockups/34-c0-lost-a-phone.svg), [05](./agent-payments-plan/stories/mockups/05-a1-c1-approval-devices.svg) | in each community's Payments section: "Lost a phone? See all your approval devices.", opening that community's F1 (D29); on K1b, which lists several communities: "Lost a phone? Remove it on that community's website, under "Your approval devices"." (D29) | taps it, or goes to the website | opens F1; or none, and the website removes any device of the member's (`admin-ui/src/members/Payments.tsx@007dd875e:204-208`, "remove one here if you lose it") | F1, or end | 7.1, `ApprovalDevices.test.tsx` |
| C1 | K1a (strip c1, revised); drawn: [stories 05](./agent-payments-plan/stories/mockups/05-a1-c1-approval-devices.svg), [stories 06](./agent-payments-plan/stories/mockups/06-a1-community-payments-section.svg) | "Approval devices", "This phone can approve payments you start on a community's website. It approves only your own payments with that community's cards.", "Riverside FC", "This phone · added 18 Dec", "Remove" (apart from the row), the paste hint, "Paste a payment link" and "Lost a phone?" (C0); a record an administrator's invitation made reads "This phone · added by an invitation. Remove it on Hill Choir's website." with no "Remove" (D29) | taps "Remove" | none | C2 | 7.3, `ApprovalDevices.test.tsx` |
| C2 | K1c (strip c1); drawn: [stories 54 last device](./agent-payments-plan/stories/mockups/54-c2-last-device-warning.svg), [stories 55 Removing…](./agent-payments-plan/stories/mockups/55-c2-removing.svg) | "Remove this phone at Riverside FC?", "It will stop approving your Riverside FC payments. To approve there again, you'll add this phone as a new device.", "Remove", "Cancel"; upstream payments branch, for the only device there, also "It's your only approval device there. A new one can be added 72 hours after it goes."; while removing, "Removing…" on the button and "Cancel" dimmed (D29) | taps "Remove" | `approvers/revoke`; deletes the key; a "not found" answer counts as removed | C3 | 7.3, `ApprovalDevices.test.tsx` |
| C3 | K1b (strip c1) | the list without Riverside FC | none | none | end | 7.3, `ApprovalDevices.test.tsx` |
| C2e | [35](./agent-payments-plan/mockups/35-c2e-didnt-remove.svg) | "Riverside FC didn't remove this phone. Try again." | taps "Try again" | the key is kept | C2 | 7.3, `ApprovalDevices.test.tsx` |
| C2h | [stories 56](./agent-payments-plan/stories/mockups/56-c2h-agent-didnt-answer.svg) | A3h's, A3e's or A3a's words with "Nothing was removed." in place of their last sentence (the agent's session missing, the agent unreachable, or the agent no longer accepting this phone) | taps "Try again" or "Done" | the key is kept | C2, or end | 7.3, `ApprovalDevices.test.tsx` |

**Alternate states:** empty C3 · error C2e (a community that can't be reached; not for "not found"), C2h · waiting C2 ("Removing…" on the button, "Cancel" dimmed) · expired: none, because removal has no deadline · cancel C2 "Cancel" leads to C1 · permission denied: none, because removal asks no biometric

#### Flow D: Approve an agent's payment with my own card

**Who:** Owner
**Entry:** a consent request from the owner's own VTA, under Requests
**Preconditions:** the switch is on; a card at the owner's VTA; the agent may ask to pay
**Stories:** US-15, US-16

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| D1 | o3 left; the NOT-verified line: [stories 61](./agent-payments-plan/stories/mockups/61-d1-seller-not-verified.svg) | "Research helper asks to pay", "12.50 USD", "To "Example Books"", "The seller's identity is verified.", "With Everyday card ending 4242", "Expires in 4 min", "Approve", "Decline" | taps "Approve" | Face ID | D2 | 7.7, the own-card lab case with a `vta-mcp` agent |
| D2 | o3 right | "Approve paying 12.50 USD to Example Books" | looks at the phone | signs the decision with proof | D3 | 7.7, the own-card lab case with a `vta-mcp` agent |
| D3 | o4 left | "Approved. Your agent can pay this now." | none | the VTA records a one-payment mandate | end | 7.7, the own-card lab case with a `vta-mcp` agent |
| D3d | o4 middle | "Declined. Nothing was paid." | none | the VTA cancels the payment | end | 7.7, the own-card lab case with a `vta-mcp` agent |
| D1x | [stories 63](./agent-payments-plan/stories/mockups/63-d1x-request-expired.svg) | "This request has expired. Nothing was paid. Ask your agent to try again.", "Done" (D29) | taps "Done" | nothing sent | end | 7.7, the own-card lab case |
| D1r | [stories 64](./agent-payments-plan/stories/mockups/64-d1r-approval-refused.svg) | "Your agent didn't accept this approval. Nothing was paid.", "Done" (D29) | taps "Done" | none | end | 7.7, the own-card lab case |
| D1e | [stories 62](./agent-payments-plan/stories/mockups/62-d1e-cant-reach-agent.svg) | B3e's words (D29) | taps "Try again" | none was sent | D1 | 7.7, the own-card lab case |

On D1 an unverified seller shows "The seller's identity is NOT verified." after a warning triangle, in the error colour (D29). The flow is the same on Android, with the prompt "Approve with your fingerprint" (D29 rule).

**Alternate states:** empty: none, because the card opens only for a request · error: D1x, D1r, D1e · waiting: D2 · expired o4 right, "This request expired. Nothing was paid." · cancel D3d · permission denied: a refused Face ID leaves D1

#### Flow E: Turn agent payments on

**Who:** Tester
**Entry:** Settings → Developer options
**Preconditions:** none
**Stories:** US-1

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| E1 | [36](./agent-payments-plan/mockups/36-e1-developer-switch.svg), [01 killed](./agent-payments-plan/stories/mockups/01-e1-switch-killed.svg), [02 E1o](./agent-payments-plan/stories/mockups/02-e1o-turn-off.svg) | "Agent payments (test)", off; under the release kill the row stays, greyed and off, with "Turned off in this version of the app." (D29) | turns it on | saves the setting | E2 | 7.1, `agentPaymentsSwitch.test.ts` |
| E1o | [stories 02](./agent-payments-plan/stories/mockups/02-e1o-turn-off.svg) | turning it off while this phone is an approval device somewhere: "Turn off agent payments?", "This phone stays an approval device at Riverside FC. To remove it, use Riverside FC's website, under "Your approval devices".", "Turn off", "Cancel" (D29); otherwise it turns off with no question | taps "Turn off" | saves the setting; the approvers stay at the community (§9) | end | 7.1, `agentPaymentsSwitch.test.ts` |
| E2 | o1 left (My Agent with the Payments row); drawn: [stories 03](./agent-payments-plan/stories/mockups/03-e2-my-agent-payments.svg), the Payments page [stories 04](./agent-payments-plan/stories/mockups/04-d-payments-page.svg) | the Payments row; on a community's screen, a "Payments" section | taps either | none | A1, or A3 from a community's screen | 7.1, `agentPaymentsSwitch.test.ts` |

**Alternate states:** empty: none, because the switch always shows · error: none, because saving a setting cannot fail visibly · waiting: none · expired: none · cancel: turning it off hides the row and the section again (E1o first when this phone approves somewhere) · permission denied: a release kill keeps it off whatever the setting says, and shows the greyed row

#### Flow F: See the phones that can approve at a community

**Who:** Member
**Entry:** the Payments section on a community's screen, "Approval devices"; also "Lost a phone?" (C0) and K4b
**Preconditions:** the switch is on; the member holds an identity at the community; the VTA is reachable
**Stories:** US-9, US-13, US-27, US-30

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| F1 | [37](./agent-payments-plan/mockups/37-f1-phones-that-approve.svg), [57 loading](./agent-payments-plan/stories/mockups/57-f1-loading.svg), [58 can't read](./agent-payments-plan/stories/mockups/58-f1-cant-read.svg), [59 rows](./agent-payments-plan/stories/mockups/59-f1-rows.svg) | "Phones that approve your Riverside FC payments", "Reading the list…" while it reads; rows with the label as the device sent it ("Approval device" when it sent none) and "added 12 Dec · last used 19 Dec" or "… · never used" (D29); "This phone · added 18 Dec", or "This phone doesn't approve here." with "Add this phone"; "Remove" on another device | taps "Remove" on another device | `approvers/list` signed as the member | F2 | 7.6, `ApprovalDevices.test.tsx` |
| F2 | [38](./agent-payments-plan/mockups/38-f2-remove-other-phone.svg) | "Remove "Tessero Keyring — Pixel 8" at Riverside FC?", "It will stop approving your Riverside FC payments. The phone itself isn't changed.", "Remove", "Cancel" | taps "Remove" | `approvers/revoke {approverDid}` signed as the member; a "not found" answer counts as removed | F3 | 7.6, `ApprovalDevices.test.tsx` |
| F3 | [39](./agent-payments-plan/mockups/39-f3-list-after-remove.svg) | the list without that phone | none | none | end | 7.6, `ApprovalDevices.test.tsx` |
| F2e | [40](./agent-payments-plan/mockups/40-f2e-didnt-remove.svg) | "Riverside FC didn't remove it. Try again." | taps "Try again" | none | F2 | 7.6, `ApprovalDevices.test.tsx` |

**Alternate states:** empty F1 shows only this phone's row (a member with no other phone) · error F2e, and "Tessero Keyring couldn't reach Riverside FC. Try again." when the list can't be read (A3g's words without "Nothing was added.", which does not fit a read) · waiting F1 ("Reading the list…"), F2 ("Removing…") · expired: none, because removal has no deadline · cancel F2 "Cancel" leads to F1 · permission denied: none, because removal asks no biometric

*Why this phone may remove another:* `approvers/revoke` is signed as the member and names any live approver of the member's by DID (§2.1); an approver does not have to sign for itself. An approver an administrator invited does not appear in this list (§5).

#### Flow H: Upstream's approver changes (upstream payments branch, not released)

**Who:** Member, on an iPhone or an Android phone
**Entry:** "Add this phone" on a later phone (A3w); the waiting row on a phone that already approves (A3s); `enrol/start`'s cooling-off refusal (A3c); the notices read (N1 to N3); a Keyring action that rewrites the identity's keys (K0); a row under Requests (B3s)
**Preconditions:** the switch is on; the community runs upstream's approver changes (§3.10); built once upstream `main` has them (D29 A3)
**Stories:** US-2, US-7, US-13, US-39, US-40, US-41, US-42, US-43

Every word in this flow is from the story-by-story review, accepted on 2026-12-22 (D29).

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| A3w | [mockups 02](./agent-payments-plan/mockups/02-a3w-scan-with-other-phone.svg) | on the new phone: "Approve this phone on your other phone", "On the phone that already approves your Riverside FC payments, scan this code with Tessero Keyring. Then come back and tap "I approved it — continue".", the code, "14 min left", "Shows as" "Tessero Keyring — Pixel 8", "This phone's key: did:key:z6Mk…4f2Q", "I approved it — continue", "Cancel" | taps "I approved it — continue" | sends the identical `enrol/finish` again, once per tap, at most five times (§3.10) | A4 (A5 from a scan), A3w-n, A3w-x | 7.12, `paymentEnrolHeld.test.ts` |
| A3w-n | [stories 20](./agent-payments-plan/stories/mockups/20-a3w-n-still-not-approved.svg) | "Your other phone hasn't approved this phone yet. Approve it there, then tap "I approved it — continue" again.", "I approved it — continue", "Cancel" | taps it again | as A3w | A4, A3w-n, A3w-x | 7.12, `paymentEnrolHeld.test.ts` |
| A3w-x | [stories 21](./agent-payments-plan/stories/mockups/21-a3w-x-start-again.svg) | after the fifth held tap: "Your other phone still hasn't approved this phone. Nothing was added. Start again when you have both phones with you."; when the 15-minute hold ends: "This phone's enrolment ran out before another device approved it. Nothing was added."; each with "Start again", "Done" | taps "Start again" or "Done" | deletes the new key and its record | A3, or end | 7.12, `paymentEnrolHeld.test.ts` |
| A3q | [stories 18 the row](./agent-payments-plan/stories/mockups/18-a3q-waiting-row.svg), [stories 19 the scanner](./agent-payments-plan/stories/mockups/19-a3q-scan-new-phone.svg) | on the phone that already approves, in the Payments section and on Approval devices: "A new phone is waiting for your approval", "Tessero Keyring — Pixel 8 · 14 min left" | taps the row | opens the scanner with "Scan the code on your new phone's screen"; a phone whose key ended shows A1l instead | A3s | 7.12, `approverNotices.test.ts` |
| A3s | [mockups 01](./agent-payments-plan/mockups/01-a3s-approve-new-device.svg) | "Riverside FC asks", "Add a phone that can approve your payments?", "Someone is adding a new approval device for your Riverside FC payments. Approve only if it's yours and you're adding it now.", New device "Tessero Keyring — Pixel 8", Its key "did:key:z6Mk…4f2Q", "Check that the key matches the one on your new phone.", Started "Today 09:40 · 14 min left", "If you didn't start this, tap Decline. Someone else may be using your account.", "Approve", "Decline" | taps "Approve" | the biometric prompt; the answer as §3.6 | end (the new phone carries on) | 7.12, `paymentEnrolHeld.test.ts` |
| B0x-e | [stories 30](./agent-payments-plan/stories/mockups/30-b0x-e-enrolment-link.svg) | a pasted link, or one from Requests, whose request is an enrolment: "Tessero Keyring doesn't add a new phone from a link. A new phone is approved only by scanning its code with a phone that already approves your payments.", "Done" | taps "Done" | nothing sent; the next step is to scan the new phone's code from Approval devices | end | 7.12, `paymentEnrolHeld.test.ts` |
| A3c | [mockups 03](./agent-payments-plan/mockups/03-a3c-wait-72-hours.svg), [stories 22 in the section](./agent-payments-plan/stories/mockups/22-a3c-in-payments-section.svg), [stories 23 keys changed](./agent-payments-plan/stories/mockups/23-a3c-keys-changed.svg) | "You can add a phone again on Fri 25 Dec at 09:40", "Every phone that approved your Riverside FC payments was removed on Tue 22 Dec at 09:40. To keep your cards safe, a new one can be added 72 hours later." (after a key change: "… was removed on Tue 22 Dec at 09:40, because your keys changed. A new one can be added 72 hours later."; for a card set to ask the phone for every payment, also "Until then the Club card can't pay for Under-10 coaches: it asks your phone for every payment."), "Didn't remove them yourself? Ask Riverside FC's administrators to freeze the card.", "Done"; the Payments section shows "You can add a phone again on Fri 25 Dec at 09:40." with "Add this phone" off until then | taps "Done" | nothing sent; no key made | end | 7.12, `paymentEnrolHeld.test.ts` |
| N1 | [mockups 04](./agent-payments-plan/mockups/04-n1-phone-added-you-didnt-add.svg), [stories 24 last other phone](./agent-payments-plan/stories/mockups/24-n1-last-other-phone.svg) | "A change you didn't make?", "A phone was added that can approve your payments", At "Riverside FC", Device "Pixel 8 · did:key:z6Mk…4f2Q", When "Today 09:40", "If you didn't add it, someone else may control your account. Ask Riverside FC's administrators to freeze the card.", "Remove this phone", "I added it" | taps "Remove this phone" or "I added it" | "Remove this phone": `approvers/revoke` for the device named, signed as the member; when that would leave no approving phone (this phone no longer approves at that community, since it still reads notices for 30 days after its own removal, and the device named is the member's only live approver), first "Removing it leaves no phone that can approve. You can add one again after 72 hours."; "I added it": marks the notice read | end | 7.12, `approverNotices.test.ts` |
| N2 | [stories 25](./agent-payments-plan/stories/mockups/25-n2-phone-removed.svg) | "A change you didn't make?", "A phone that approved your payments was removed", At, Device, When, "If you didn't remove it, someone else may control your account. Ask Riverside FC's administrators to freeze the card.", "Open approval devices", "I removed it" | taps either | "Open approval devices" opens F1 and leaves the notice unread; "I removed it" marks it read | F1, or end | 7.12, `approverNotices.test.ts` |
| N3 | [stories 26 keys changed](./agent-payments-plan/stories/mockups/26-n3-this-phone-removed.svg), [stories 27 other reasons](./agent-payments-plan/stories/mockups/27-n3-other-reasons.svg) | in the Payments section: "This phone no longer approves your Riverside FC payments." then, by `removedBy`: `member` "You removed it on Tue 22 Dec at 09:40."; `keysChanged` "It was removed on Tue 22 Dec at 09:40, because your keys changed."; absent "It was removed on Tue 22 Dec at 09:40."; each with "Didn't do this? Tell Riverside FC's administrators.", "Done" | taps "Done" | ends the local record | end | 7.12, `approverNotices.test.ts` |
| N4 | [stories 28](./agent-payments-plan/stories/mockups/28-n4-keys-changed.svg) | in the Payments section: "Your identity's keys changed. Riverside FC removes approval devices when that happens. Check your approval devices below.", "Done" (N4 shows only inside the Payments section) | taps "Done" | none; shown when the identity's DID document has keys other than those recorded at enrolment, with no notices read (§3.10) | end | 7.12, `approverNotices.test.ts` |
| K0 | [mockups 05](./agent-payments-plan/mockups/05-k0-key-change-warning.svg) | a sheet over the screen that changes keys: "This removes your approval devices", "After a key change, no phone can approve your payments at Riverside FC or Hill Choir. You can add one again after 72 hours.", "On cards that ask your phone for every payment, you can't pay for those 72 hours.", "2 phones approve payments today.", "Change keys anyway", "Cancel" | taps either | "Change keys anyway" goes on with the change; "Cancel" changes nothing | end | 7.12, `keyChangeWarning.test.tsx` |
| B3r0 | [stories 47](./agent-payments-plan/stories/mockups/47-b3r0-requests-row.svg) | under Requests: "Your agent {{agent}} has a payment for you to check", "Arrived {{time}} ago"; nothing else until the tap has read and checked the request | taps the row | §3.5 steps 2–6 on the hand-off the agent passed | B3s | 7.12, `agentPaymentRequest.test.tsx` |
| B3s | [mockups 06](./agent-payments-plan/mockups/06-b3s-approve-a-payment.svg) | "Approve a payment", the warning "Who answers for spending on a shared card isn't settled yet. Approve only payments you or your agent should be making.", "Started by you or your agent", "Sent to this phone by {{agent}}", "Riverside FC asks you to approve it.", "Up to 40.00 USD", Seller, Card, Group, "2 min left", "Approve", "Decline" | taps "Approve" | as B3 | B3f, then B4 | 7.12, `agentPaymentRequest.test.tsx` |
| C1m | [stories 48](./agent-payments-plan/stories/mockups/48-c1m-when-the-phone-is-asked.svg) | in the Payments section, per card: "Club card · visa ···· 4242", "Under-10 coaches · until Mar 1, 2027", "Riverside FC asks this phone for payments over 25.00 USD." (or "… for every payment.") | reads | from `payments/community/mine`'s `memberStepUp` | end | 7.12, `ApprovalDevices.test.tsx` |

**Alternate states:** empty: none, because each frame opens for one event · error A3w-x, and A4e's words for any refusal of a resent finish · waiting A3w, A3w-n, A3c · expired A3w-x (the 15-minute hold); B3s at expiry becomes K8a · cancel A3w "Cancel" deletes the new key; A3s "Decline" sends nothing, and the new phone is never told (its next tap comes back held); K0 "Cancel" · permission denied: a phone whose key ended cannot approve a new one, and shows A1l

### 6.2 Screens, copy and accessibility

- **The mocks** are PNG strips drawn by the UI-UX lane: K1–K8 (strips c1, c2) in the
  Tessero theme at `9228f28ad`, and the VTC's own portal and console (c3, c4)
  rendered from `admin-ui` at `f3c303394` with its stylesheets and en-US
  formatting. The own-card screens are o1 to o7. They were drawn before #39 moved
  the plan kit to the Tessero theme. Every frame of §6.1, the revised K frames
  included, is now drawn with the kit in the Tessero theme (token fingerprint
  `3ff7e8dd78a1`): `mockups/` holds 01 to 42 (`mockups.ts`) and `stories/mockups/`
  01 to 71 (`stories.ts`, which also writes the website frames in `web/`), each with
  its contact sheet; §6.1 links each frame to its drawing. Frames marked "revised" in §6.1 keep their strip's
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
  K6 (within 5 minutes; then the status), K8a and K8b (a new code from the website;
  "or approve on the phone you added", with Done). In every redrawn frame, no dashed
  outline around Done or rows (a drawing artefact) and file names without a platform
  word. The defects were listed frame by frame from the strips (companion
  2026-12-18-bam-3 §5). Strip c3 shows a device listed as "Sam's phone", a device
  name §3.3 and §9 rule out: the website lists the label "Tessero Keyring —
  {{model}}" (web 02). G1 and G2 are not in this plan (Appendix).
- **Where Payments sits.** Primary: a "Payments" section on the community's own
  screen (`VtiCommunity.tsx`), after Directory (:372), its heading the short
  uppercase label the other sections use, shown for a member (`membership ? …`)
  while the switch is on, with "Add this phone" first (or this
  phone's row and "Remove" once added, or A1l when its key ended), then the paste
  hint directly above "Paste a payment link", then "Lost a phone?" (C0) last (D29),
  and "Approval devices" for Flow F; on the upstream payments branch also
  A3q, A3c's line and C1m (§3.10). Secondary: My Agent → **Payments**, one page with
  **Approval devices** and, with the own-card app, "Your cards" (D29 B3); Approval
  devices is the list across communities (K1b),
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
  `KeychainModule.kt:405-426`). When it returns nothing it names, the words are the
  general "Face ID or a fingerprint", never "your phone's lock", since a passcode or
  PIN alone never approves; whether the phone can approve stays the key store's answer
  (A0n if not) (D29). The system prompt itself is the platform's (`LocalAuthentication` on iPhone,
  `BiometricPrompt` on Android) with Keyring's title "Approve with {{biometric}}".
  The module's iPhone-only words (`copy.ts:163-169`, "Approvals only work on an
  iPhone.", "Face ID changed, …") are replaced by A0n's and A1l's.
- **Where each screen sits:** K1–K4 under My Agent or the community screen, with the
  tab bar; K5–K8 and the new frames of Flow B open over the tabs from the scanner or
  the paste, with no tab bar and a back arrow only.
- **Accessibility, a rule on every screen:** each K5 detail is one label and
  one value read together; the warning box is announced as a warning; Approve and
  Decline are 44-point targets; amounts are read in words in the currency's own
  decimals ("up to forty US dollars", "up to four thousand yen"); nothing relies on
  colour alone (the warning has an icon and words); every string comes from the
  translation files (the app's convention). 7.5 checks K5's labels and targets; 7.6 checks every screen at the largest system text size and with a screen
  reader, in each shipped language (US-30).
- **Plain words.** An approval device is "a phone you choose to say yes to your
  payments". The words "approver", "step-up" and "handle" do not appear on a screen.
- **Languages.** Agents draft the French and Portuguese of every string with the
  English, and a person reviews them before release (D29 B11).
- **Behaviour rules** (D29, 2026-12-22):
  1. An approval interrupted by the agent's consent screen resumes on the same live
     request, and never starts a new one by itself (B3f).
  2. A card that cannot be named by its label and last four is refused, with nothing
     sent (B2c).
  3. A group that cannot be read is refused, with nothing sent (B2g); there is no
     "Your group" fallback.
  4. The Owner's stories hold on Android as the Member's do.
  5. The payment status is read once when the member returns to Keyring within the 5
     minutes, never in the background (B4w).
  6. A held enrolment is approved only by scanning the new phone's code with a phone
     that already approves; a notice only points to it (A3q, A3s). A pasted link, or
     one from Requests, whose request is an enrolment is refused with B0x-e: a new
     phone is approved only from a scan.
  7. At most five taps of "I approved it — continue" per held enrolment; after the
     fifth held answer the new phone deletes its key and offers "Start again"
     (A3w-x).
  8. When the 15-minute hold ends, the same (A3w-x).

## 7. Steps and acceptance criteria

### 7.0 Lanes and order

<!-- Keep this instruction in the plan. -->
Build each user flow's screens and business logic in parallel, in the same phase.
Agree the contract between them first. Where the logic or a backend is not ready,
use a simple stand-in, where practical and not onerous, and say so on screen;
don't spend time on elaborate stand-ins. Order the steps so that a person can try
each flow, as far as it is built, as early as possible. Each step states what a
person can newly see or do when it merges, or "nothing visible" with the reason.

| Lane | Owner | Steps |
|---|---|---|
| App: screens and flows | Alberto | 7.1, 7.3, 7.5, 7.6 |
| Protocol and keys | Alberto, reviewed by Brendan | 7.2, 7.4, 7.8, 7.12 |
| Dependency: the approver key on Android and iPhone | the pre-plan [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md) (Brendan; built and unit-tested on `feat/android-approver-key`, open as [draft PR #54](https://github.com/tessero-pbc/tessero-keyring/pull/54), not yet merged) | 7.9 (moved) |
| Mocks | UI-UX lane | 7.1 (kit redraw) |
| Own-card app | Alberto (**Assumption:** the App lane's owner; fallback: Brendan) | 7.7 |

```mermaid
flowchart LR
    S1["7.1 switch, entries, paste"] --> S3["7.3 enrol, remove, add again"]
    S2["7.2 vtcApprover for payments"] --> S3
    S2 --> S4["7.4 read and check a payment"]
    S2 --> S5["7.5 approve and answer"]
    S3 -.->|merges first| S5
    S4 -.->|merges first| S5
    S9["Dependency: approver key on Android and iPhone<br/>(pre-plan approver-key-android-plan, draft PR 54, not yet merged)"] -.->|needed at the release gate| S5
    S5 --> S8["7.8 lab confirmation"]
    S5 --> S6["7.6 status, other phones, a11y"]
    S6 --> S7["7.7 own card"]
    S3 --> S12["7.12 upstream's approver changes<br/>(waits for upstream main)"]
    S5 --> S12
    linkStyle 1 stroke-width:4px
    linkStyle 4 stroke-width:4px
    linkStyle 8 stroke-width:4px
    linkStyle 9 stroke-width:4px
```
The critical path is 7.2 → 7.3 → 7.5 → 7.6 → 7.7. 7.1 and 7.2 start together; 7.3, 7.4 and 7.5 then run side by side; 7.8 is a check after 7.5, gating nothing. 7.12 waits for upstream `main` to take the approver changes, and its fallback keeps it off the critical path (this plan's §8.1). The approver key on Android and iPhone is upstream of us: owned by the pre-plan [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md), built, unit-tested and proven on two Android phones, open as [draft PR #54](https://github.com/tessero-pbc/tessero-keyring/pull/54), not yet merged. No step waits on it (the module's iPhone key serves the jest suites and the iPhone tryouts); it must have landed before the release gate's runs on the two physical phones. Fallback if it has not: the release is for iPhone members only, an Android phone shown A0n (this plan's §3.3), a fallback Brendan does not want. 7.9 keeps its id as `moved`.

| PR n of N | Step | Base | Can start after |
|---|---|---|---|
| 1 of 10 | 7.1 | feat/agent-payments-plan | none |
| 2 of 10 | 7.2 | feat/agent-payments-plan | none |
| 3 of 10 | 7.9 | moved: the pre-plan [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md), not a PR of this plan | none |
| 4 of 10 | 7.3 | PR 2 | PR 1, PR 2 |
| 5 of 10 | 7.4 | PR 4 | PR 2 |
| 6 of 10 | 7.5 | PR 5 | PR 2 |
| 7 of 10 | 7.8 | PR 6 | PR 6 |
| 8 of 10 | 7.6 | PR 6 | PR 6 |
| 9 of 10 | 7.7 | PR 8 | PR 8 |
| 10 of 10 | 7.12 | PR 6 | PR 4, PR 6, and upstream `main` with the approver changes |

Each phase is stacked on the previous one and opened as a PR (or the PRs the table
lists) as soon as it is finished and checked, while the next is being built:

| Phase | Steps | What a person can try after it |
|---|---|---|
| 1. This phone as an approval device | 7.1, 7.2, 7.3 | turn payments on, add this phone, remove it, add it again (Flows E, A, C) |
| 2. Approve a payment | 7.4, 7.5, 7.8 | scan or paste a code, approve or decline, see the website pay (Flow B) |
| 3. After paying | 7.6 | see whether it was paid, remove another phone, large text and screen reader (Flow F, rest of B) |
| 4. My own card | 7.7 | approve an agent's payment with their own card (Flow D) |
| 5. Upstream's approver changes, once upstream `main` has them | 7.12 | add a second phone with the first one's approval, see the 72-hour wait, the notices and the key-change warning, and approve an agent's payment from Requests (Flow H) |

**Screens and logic in Flow B.** 7.4 (reading and checking) and 7.5 (the screens and
the answer) are built side by side. The contract between them is the checked request
`checkShownStepUp` already returns (§2.2), with the display reads of §3.5 step 5.
Until 7.4 merges, 7.5 draws K5 from a test fixture of that shape, marked on screen as a
sample and only behind the switch, where this is practical and not onerous; 7.5 merges
after 7.3 and 7.4, and removes the sample.

**Order.** 7.7 follows the community flow because Alberto and Brendan decided it on
2026-12-21 (community cards first), not because its code needs 7.6.

### 7.1 The switch, the Payments entries and the paste

**Owner:** Alberto

**Visible:** a Tester turns agent payments on and sees the Payments row, the community screen's Payments section, "Approval devices" and "Paste a payment link". Until 7.3 merges, "Add this phone" says it is not ready yet.

`agentPaymentsSwitch.ts` and its Developer options row (§3.1); My Agent → Payments →
Approval devices; a Payments section on the community screen (`VtiCommunity.tsx`,
§6.2) with "Paste a payment link" (§3.8) and "Lost a phone?" (C0), in the order of
§6.2; one Payments page under My Agent (D29 B3); E1's greyed state and E1o; A1n. The
screens follow the kit drawings linked from §6.1.

- Off (the default), no Payments row or section shows, no `payments/*` task is
  sent, a `step-up` code gets today's answer, and the administrators' approver stays
  off.
- The release kill turns it off whatever the setting says.
- "Paste a payment link" reads the clipboard only when tapped.
- `agentPaymentsSwitch.test.ts` covers on, off and the kill, for both entries;
  `ApprovalDevices.test.tsx` covers K1b, C0 and the hint.

### 7.2 Reuse `vtcApprover/` for payments

**Owner:** Alberto, reviewed by Brendan

**Visible:** nothing visible, because the module's screens are not wired until 7.3 and 7.5.

No second reader, digest, key store, statement builder or identity signer: the
module's own are extended. `ATTEST_TYPE` to `attest/0.2` (`approverStatement.ts:20`)
for `enrol` and `stepUp`; `signAsIdentity` accepts the payments document types
(§3.2); `gate.ts` and `withIdentityAgent` take the caller's switch (§3.1); the
platform-neutral words of §6.2 replace `refusalIphoneOnly` and `refusalKeyLost`; the
label of this plan's §3.3. `availability.ts` and `approverKey.ts` are the pre-plan's (this plan's §3.3):
this step changes neither, but for the record's `alg` and its failure code (§3.3), added
once the pre-plan has landed.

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
- An approver record carries `alg`; one without it reads as `Ed25519`; an unknown
  `alg` is `unsupportedKeyType`, shows A1u, and that key is neither used nor deleted
  (`vtcApproverKey.test.ts`).
- A proof set verifies only when every proof in it does. A set with a proof of an
  unknown kind is refused as unsupported (B2s), not as invalid, and the same set made
  only of known proofs passes (`vtcApproverShown.test.ts`, `vtcApproverIdentity.test.ts`).

**Fallback:** without VTI-Q82's `attest/0.2` vectors, the statements are checked against ones captured from the lab community.

### 7.3 Enrol this phone, remove it, add it again

**Owner:** Alberto

**Visible:** a member adds this phone at a community, sees it on the website, removes it and adds it again, with the words for each failure.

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
- A key left `sent` by an enrolment that did not finish is looked up in
  `approvers/list` first: listed, it is marked enrolled with no second enrolment;
  unlisted, it enrols; `approverAlreadyBound` ends it and one new key is tried
  (§3.4 step 1).
- With no connection at all, A3o shows, not A3e or A3g.
- `paymentEnrol.test.ts` covers the above with a mocked community and VTA.
- On the lab community the device then appears in the website's "Your approval devices", and after removal it does not.

### 7.4 Read and check a payment step-up

**Owner:** Alberto, reviewed by Brendan

**Visible:** a scanned or pasted code is checked and each refusal shows its own screen; a good request opens K5a once 7.5 has merged, and until then a short "read and checked; approving is not ready yet" screen.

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
- The operation type is one constant, version included (VTI-Q80, VTI-Q81). A `pay`
  of any version but 0.1, a payload with a member outside the five of §3.5, and one
  with no `maxAmount` each refuse before K5a and send nothing; the exact 0.1
  operation with the five passes.
- A request whose proof set holds a proof the phone cannot check shows B2s, and one
  whose set has a failing proof shows B2v (§3.5 step 4).
- A card `mine` does not list shows B2c, and a group `vtc/groups/show` cannot read
  shows B2g; each sends nothing.
- B2 shows "Checking this payment…" for a scan and a paste; a read that fails on the
  way and then finds the handle gone shows K8a's words.
- A `step-up` link delivered as a deep link, as `tessero://` and as `https://`,
  shows B0x, with nothing taken from the link (no community, amount, seller or host)
  and no one-tap paste of it ("Done" only closes), calls neither `requests/show` nor
  anything else, and the same link then
  scanned or pasted opens B3 (`paymentDeepLink.test.tsx`, with the scan and paste
  cases as controls; a lab case on both phones). With the switch off it gets today's
  answer.
- A link pasted on an iPhone and on an Android phone opens B3 with no scan (lab case).

**Fallback:** with no `kind` hint and no settled addresses, the reader matches `payments/community/pay/0.1` exactly by one constant, read again at each stage.

### 7.5 Approve and answer

**Owner:** Alberto

**Visible:** a member sees the payment, approves or declines it, and the website pays once.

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
- K6 carries "Riverside FC pays if your group still allows it." (D29 B9); a send that
  may have arrived shows B4m; the key store's `notUsable` and `unavailable` show B3n.
- After the agent's consent screen the same request resumes while it is live, and an
  expired one shows K8a (§6.2, behaviour rule 1).
- Every K5 line comes from the payment the community returned, never from the link.
- Each refusal code of `approve-response/0.7`, namespaced, shows one of the three B3r
  screens (the refusal-codes lab case: an expired step-up, a phone removed on the
  website, a corrupted statement; `ApprovePayment.test.tsx` for the two never
  emitted), and a network failure shows B3g or B3e.
- The warning is the first item on K5a; each K5 detail is one accessible label and
  value; Approve and Decline are 44-point targets (`ApprovePayment.test.tsx`).

**Fallback:** without a test community (VTI-Q83), the lab case runs on the repo's own VTC lab stack (`vtc-lab.yml`).

### 7.6 Status, the community's other phones, and accessibility

**Owner:** Alberto

**Visible:** a member sees "Paid." or "Not paid.", the other phones that can approve (and removes one), seller names, and every screen at large text, with a screen reader and in each shipped language.

B4w, B4p, B4n (US-22) with `{cardId, reference}` and the state mapping of §3.6;
B2r (US-23); the seller's name for a seller DID (US-24); Flow F (US-27), which K4b
and C0 then open; and the large-text, screen-reader and language work (US-30).

- `paymentStatus.test.ts`: `instrumentNotFound` before the website re-sends is
  "waiting"; each `PaymentState` lands on its frame (B4g for `awaitingApproval` and
  `held`); the status is read once on each return to Keyring within the 5 minutes and
  never in the background; after 5 minutes B4w becomes B4w-x.
- F1 shows "Reading the list…", the label or "Approval device", and "last used" or
  "never used"; a list it can't read shows the words of Flow F, without "Nothing was
  added.".
- A second scan of a spent handle shows B2r.
- F1 lists this community's phones; removing another phone deletes it at the
  community and not here.
- `paymentsAccessibility.test.tsx` renders every K screen at the largest text size
  with a screen reader's labels, in each shipped language.

**Fallback:** with no completion notice (VTI-Q84) or no readable status, K6 sends the member back to the website, which shows the result.

### 7.7 Own card: approve an agent's payment

**Owner:** Alberto (**Assumption:** the App lane's owner, as for 7.1; fallback: Brendan)

**Visible:** an owner sees their agent's request, approves or declines it with their biometric, and the agent's payment goes through on the simulated rail.

Settled as D3 (2026-12-20). No earlier step waits on it; it follows the community flow (community cards first, 2026-12-21). The reading against the Link rail and
`payments/instruments/authorize/0.1` is done (§3.7): stage 1 runs on the simulated
rail, and a Link card is not claimed. The companion's part 3, its stage 1: Payments
for the owner's own card, the `payment.authorize` request card with proof, and its
results (Flow D); its limits, budgets and freezing (P-7 to P-12, US-16) are built in this step too.

- The VTA accepts the decision's proof and the agent's repeated `payments/pay` pays.
- D29's own-card decisions hold: one Payments page (B3), "Freeze this card" and no
  "Pause" (B4), a new card's starting limits (B5), no agent budget by default (B6),
  "Remove this card" asking first and declining the waiting payments (B7), Flow D's
  three errors, and the same flow on Android.

**Fallback:** with the card's label not in the effect (VTI-Q85), the app looks the card up; the NOT-verified line is built either way (VTI-Q86); the effect's `kind` is not validated against the task-consent pattern (VTI-Q90).

### 7.8 Lab confirmation of the signing route

**Owner:** Alberto, reviewed by Brendan

**Visible:** nothing visible, because it records a check of the existing signing route.

Not a gate: the route is the existing code's (§3.2). On the lab stack, record that
the lab VTA signs an `approve-response/0.7` for `assertionMethod` through
`vault/sign-trust-task`, that the persona's DID document lists that key under
`assertionMethod`, and that the community's verifier accepts the answer.

- The result is in the PR: the persona's DID document, the signed answer and the verifier's reply.
- A VTA that signs only for `authentication` shows B3u, as `agentNeedsUpdate` already says.
- Which of the member's devices and connected agents the lab VTA lets ask for a
  signature as the member (`vault/sign-trust-task`), recorded before anything builds
  on the boundary of §9.

**Fallback:** if no lab VTA is available, the lab case of 7.5 stands for it, and the record says so.

### 7.9 The approver key on Android and iPhone: moved to the pre-plan

**Owner:** the pre-plan [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md) (Brendan)

**Visible:** nothing visible from this plan, because the step moved to the pre-plan.

**Moved** on 2026-12-18 by Brendan's decision: the approver key's parity is its own
pre-plan and workstream, [`docs/plans/approver-key-android-plan.md`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md) on the branch
`feat/android-approver-key`, built and unit-tested and open as [draft PR #54](https://github.com/tessero-pbc/tessero-keyring/pull/54), not yet merged.
This plan assumes it has landed (§3.3): `ApproverKeys` on iPhone and Android with the
four guarantees and the same `ApproverKeyFailure` codes; the Android key store in
`packages/react-native-attestation` (D2, closed, §5); a strong biometric and a
screen lock on both platforms, tablets admitted when capable, `notAvailable`
otherwise. Its tests (`approverKeyAndroid.test.ts`, the physical-phone key cases)
are the pre-plan's; this plan's release gate still runs the payment flows on a physical
iPhone and a physical Android phone (§8).

**Before the release gate's Android run leans on it:** for each of the pre-plan's physical-phone
cases that failed before it passed, the pre-plan records the cause and the change that
ended it, with a test or a driver step that fails without that change. A clean second
run does not close it by itself.

**Fallback:** if the pre-plan has not landed by the release gate, the release is for iPhone
members only and an Android phone is shown A0n's "can't keep a key" words (the
module's behaviour today, `availability.ts:8-9`); Brendan does not want this
fallback, and the Android run of the release gate waits for the pre-plan.

### 7.12 Upstream's approver changes, waiting for upstream `main`

**Owner:** Alberto, reviewed by Brendan

**Visible:** a member adds a second phone by scanning its code with the first one, sees when a phone can be added again after the last one goes, is told of a change to their approval devices they didn't make, is warned before a key change, and approves an agent's payment from Requests.

§3.10 and Flow H, built once upstream `main` has the approver changes (D29 A3): the
held enrolment on the new phone (A3w, A3w-n, A3w-x) and on the phone that already
approves (A3q, A3s); the 72-hour wait (A3c and the Payments section's line); the
notices (N1 to N3); the warning before a key change (K0); and an agent's payment
from Requests (B3r0, B3s) with the line per card (C1m).

- `paymentEnrolHeld.test.ts`: a held `enrol/finish` keeps the signed document and
  resends it byte for byte on each tap, never re-signed and never on a timer; five
  held answers, or the hold's end, delete the key and its record; bound shows A4, or
  A5 after a scan; any refusal shows A4e's words; `enrollmentCoolingOff` shows A3c with
  `retryAfter` in the phone's time zone, sends nothing more and makes no key; a pasted
  link, or one from Requests, whose request is an enrolment shows B0x-e and sends
  nothing.
- The reader takes `payments/community/approvers/enrol/finish/0.1` as a held
  enrolment's operation and shows A3s with the label and `did:key` from its payload;
  a phone whose key ended shows A1l; the answer binds the new phone (lab case).
- `approverNotices.test.ts`: notices are read with each approver key, the `after`
  cursor kept per approver; a notice this phone caused is dropped; `enrolled` and
  `enrollmentHeld` show N1 or A3q, `removed` N2, and this phone's own removal N3 with
  the words for each `removedBy`; "Remove this phone" sends `approvers/revoke` for the
  device named, and says first when it would leave no approving phone; an answer not
  signed by the community as the reply to this read shows nothing and moves no cursor;
  a change to the identity's DID-document keys shows N4 with no notices read.
- `keyChangeWarning.test.tsx`: K0 before each Keyring action found to rewrite the
  identity's keys; the list of those actions is in the PR.
- `agentPaymentRequest.test.tsx`: a hand-off that reaches Requests over the agent's
  connection opens B3s, with each refusal of §3.5 as for a scan; the same link from a
  notification or a deep link is refused (B0x); C1m shows only with `memberStepUp`; a
  hand-off whose text names a community and an amount shows neither on the row; a
  fourth waiting hand-off from one agent adds no row; the row shows when it arrived and
  goes 5 minutes later by the phone's clock, or once the request has been read; a
  hand-off that fails §3.5 when opened shows its refusal and the row is removed.
- On the lab, a community built from upstream `main` once it has the change: a second
  phone added with the first one's approval, the cooling-off after removing the last,
  a notice read, and an agent's payment approved from Requests with a `vta-mcp` agent.
  It also records whether B0x-e's read uses up the new phone's code; if it does,
  B0x-e adds "Start again on your new phone".

**Fallback:** if upstream `main` has not taken the changes by the release gate, the
release goes without this step, which follows on its own; against a community without them
the phone behaves as §3.4 says. Against a community that has them, a later phone's
enrolment is refused with A4e's words, notices are not read, and an agent's payment has
no route to this phone; the release says a second phone cannot be added yet.

## 8. Testing

- **Unit (jest, `packages/core`, under
  `src/modules/trust-tasks/__tests__/` beside the module's own):** extended:
  `vtcApproverShown.test.ts`, `vtcApproverStatement.test.ts`,
  `vtcApproverKey.test.ts`, `vtcApproverIdentity.test.ts`, `vtcApproverFlow.test.ts`,
  `vtcApproverHolds.test.ts`; new: `agentPaymentsSwitch.test.ts`,
  `paymentEnrol.test.ts`, `paymentStepUp.test.ts`, `currencyDecimals.test.ts`,
  `paymentDeepLink.test.tsx`, `paymentStatus.test.ts`, `ApprovalDevices.test.tsx`, `ApprovePayment.test.tsx`,
  `paymentsAccessibility.test.tsx`; for 7.12, `paymentEnrolHeld.test.ts`,
  `approverNotices.test.ts`, `keyChangeWarning.test.tsx` and
  `agentPaymentRequest.test.tsx`. Every refusal in §3.5 and every refusal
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
  case, and a refusal-codes case (an expired step-up, a phone removed on the
  website, a corrupted statement). Once `payments` takes VTI #3432, a community set up
  by `vtc setup` defaults to key assurance level 2. **Assumption:** the lab sets
  `key_assurance_level = 1`; fallback: a level-2 lab community, whose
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
  compromised VTA (§9), and the Link rail.
- **Not tested:** the VTA boundary (§9) is read from upstream's code and has no lab
  case. It would show a known limit, not guard a behaviour of ours.

### 8.1 Human checkpoints and UAT

- **Read by a person (security boundary):** 7.2 (what gains a signature, and the gate),
  7.3 (what enrols a phone), 7.4 (the request's checks and the refusal of handed-over
  links), 7.5 (what is signed and what K5 shows), 7.7 (the decision's proof) and 7.12
  (approving a new phone, notices and the Requests route). Read as each phase's PR is
  reviewed; the read is complete before the release gate.
- **Tryouts, non-blocking.** After each phase in §7.0 a person tries its flows on an
  emulator, a simulator or a real device, and what they find goes into ordinary fix
  PRs. No step waits for a tryout. The key store refuses an Android emulator by design
  (§3.3), so there the payment flows stop at A0n. **Assumption:** an iOS simulator with
  Face ID enrolled holds the key, so Flows A to C can be tried there; fallback: a real
  phone, whenever one is to hand.
- **One release gate, at the end,** the only place real devices are required:
  - the exit demonstration: with the approver key on Android and iPhone in place (the
    pre-plan, a dependency) and the switch on, a member on a physical iPhone **and** a
    member on a physical Android phone each add their phone at a lab community (from the
    community screen or My Agent), approve a website payment from a scan and from a
    pasted link, which pays once on the simulated seller, and see that it was paid; a
    changed biometric set ends the key on both and "Add this phone again" recovers; a
    device that can't hold a key says why; another phone is removed in the app; and every
    refusal, by the phone or by the community, sends nothing more and says why; and, once
    upstream `main` has the approver changes, a second phone added with the first one's
    approval, the 72-hour wait shown, a notice of a change the member didn't make, and an
    agent's payment approved from Requests (7.12, whose fallback applies if it has not);
  - the lab cases (community pay, refusal codes, and the own-card case with a `vta-mcp`
    agent) and the physical-phone cases above;
  - a person's review of each product area touched: asking and approving, and
    starting and recovering;
  - the UAT script below.

| Story id | Check | Device(s) |
|---|---|---|
| US-1 | With the switch on, My Agent shows a Payments row and a community screen shows a Payments section; with it off, nothing new shows | one physical phone |
| US-2 | K4a shows "This phone now approves your Riverside FC payments." and the website lists the device under "Your approval devices", by its label "Tessero Keyring — {{model}}". On the upstream payments branch only the first phone adds itself this way; a later one waits until a phone that already approves says yes (US-39) | iPhone and Android phone |
| US-3 | After Approve and the phone's biometric, K6 says to press "I approved it — continue" within 5 minutes, and pressing it pays once | iPhone and Android phone |
| US-4 | K5a names all five, and the amount has the currency's own number of decimals, from the payment the community returned | iPhone and Android phone |
| US-5 | K7 "Declined. Nothing will be paid." on Decline, and leaving the screen sends nothing | iPhone and Android phone |
| US-6 | K5a shows the time left from the request's own expiry; K8a, and nothing sent, when it has run out (also while K5a is open) | iPhone and Android phone |
| US-7 | K8b offers "Add this phone" and says I can approve on the phone I added. On the upstream payments branch "Add this phone" works alone only for the first phone, so here the new phone waits for the phone already added to approve it (A3w); once a tap of "I approved it — continue" binds it, A5 says to press "I approved it — continue" on the website for a new code, and the payment code scanned before the wait is not reused | iPhone and Android phone |
| US-8 | K8c, and nothing is sent | iPhone and Android phone |
| US-9 | K4b says to remove one under Approval devices, and its "Approval devices" button opens F1 | iPhone and Android phone |
| US-10 | K4c, found on the phone before enrolment starts | iPhone and Android phone |
| US-11 | A3e or B3e shows that the agent was not reached, and nothing was sent | iPhone and Android phone |
| US-12 | The phone refuses and sends nothing when the recomputed binding does not match | iPhone and Android phone |
| US-13 | The community's Payments section says "Lost a phone? See all your approval devices.", which opens F1, where the lost phone is removed; on K1b, across communities, the line points to that community's website. Flow C removes the phone in hand. On the upstream payments branch, removing the only one starts a 72-hour wait before any phone can be added: C2 says so before it is removed, and A3c says when afterwards | iPhone and Android phone |
| US-14 | On the website I press and hold "Open it in your wallet", copy the link, and in Keyring tap "Paste a payment link": K5a opens with no scan. A link that opens Keyring directly is refused (US-38) | iPhone and Android phone |
| US-15 | D3 "Approved. Your agent can pay this now." after the biometric | one physical phone |
| US-16 | Companion part 3, P-7 to P-12 | one physical phone |
| US-17 | K2 is skipped when I am in one community or start from that community's screen, and K3a names the community | iPhone and Android phone |
| US-18 | K3a says what an approval device is and that nothing is ever paid from this phone | iPhone and Android phone |
| US-19 | A request whose community proof (for `authentication`) does not verify shows B2v and sends nothing | iPhone and Android phone |
| US-20 | The warning is the first item on K5a and is also on K3a | iPhone and Android phone |
| US-21 | B3r shows its own words for each refusal and says nothing was paid | iPhone and Android phone |
| US-22 | K6 changes to "Paid." or "Not paid." from the community's status; the instruction to go back to the website stays until then | iPhone and Android phone |
| US-23 | B2r "This code was already opened. Go back to the website and press "I approved it — continue" to get a new code." | iPhone and Android phone |
| US-24 | K5a shows the seller's name when the target is a seller DID, and its web address otherwise | iPhone and Android phone |
| US-25 | A3g or B3g names the community, and nothing was sent | iPhone and Android phone |
| US-26 | A3h or B3h says the agent didn't answer and offers My Agent's "Try again", and nothing was sent | iPhone and Android phone |
| US-27 | F1 lists this community's phones and F2 removes another one | iPhone and Android phone |
| US-30 | At the largest system text size and with a screen reader, every K screen reads and works, in each language the app ships. Every string is in the translation files (the app's convention) and the K5 screen passes the accessibility checks of 7.5 | iPhone and Android phone |
| US-31 | On an Android phone with a strong biometric set up, Flows A and B work with the same screens and words as on an iPhone; the system prompt names the fingerprint or face. The key's own behaviour on Android is the pre-plan [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md)'s (7.9, moved); this story is what the member sees | Android phone |
| US-32 | On an iPhone, Flows A and B work and each approval asks for Face ID or Touch ID; a passcode alone does not approve. The key's behaviour is as built (`approverKey.ts`), kept by the pre-plan | iPhone |
| US-33 | A0n says which, and offers the routes that really exist (this plan's §3.3): set up a biometric in Settings; add another phone of mine at the community; or add the VTI browser wallet on a computer at the community's website ("Add this browser's wallet"). Nothing is sent. Whether a device can hold the key (`notAvailable`) is the pre-plan's rule | iPhone and Android phone |
| US-34 | The Payments section and a scan show "This phone stopped approving your Riverside FC payments, because the Face ID or fingerprints on it changed. Add it again." and "Add this phone again" removes the old device at the community and adds a new one. That a change ends the key (`lost`) is the pre-plan's guarantee on both platforms | iPhone and Android phone |
| US-35 | My Agent → Payments opens "Approval devices", and the community's screen has a Payments section, each leading to Flow A | iPhone and Android phone |
| US-36 | Removed from the community: the community refuses the approval with `approverNotBound` and the phone shows B3r "can't approve" (§3.6). Removed from the group only: the approval is recorded and the phone shows K6, the website's re-sent payment is refused, and nothing is paid; the status read stays B4w and ends at B4 | iPhone and Android phone |
| US-37 | A3a or B3a "Your agent no longer accepts this phone. Nothing was sent. Reconnect this phone to your agent in My Agent." | iPhone and Android phone |
| US-38 | A `step-up` link opened by the system shows B0x, nothing is sent and the code is not spent: scanning or pasting it still works | iPhone and Android phone |
| US-39 | Upstream payments branch. The new phone shows A3w with a code; the phone that already approves scans it, shows A3s naming the new phone, and approves with its biometric; a tap of "I approved it — continue" on the new phone then shows A4 (A5 when it started from a scan). Still held: A3w-n. Five held taps, or the 15-minute hold ending: A3w-x, and the new key is deleted | iPhone and Android phone |
| US-40 | Upstream payments branch. A3c shows "You can add a phone again on {date} at {time}." from the refusal's `retryAfter`, in the phone's time zone, and the Payments section shows the same line with "Add this phone" turned off until then | iPhone and Android phone |
| US-41 | Upstream payments branch. N1 or N2 names the change, the community, the device and when, and says to ask the community's administrators to freeze the card; N3 tells a removed phone that it was removed, when and why | iPhone and Android phone |
| US-42 | Upstream payments branch. K0 shows before any Keyring action that rewrites the identity's keys (which ones is VTI-Q95), names the communities and how many phones approve, and says a card that asks the phone for every payment can't pay for those 72 hours | iPhone and Android phone |
| US-43 | Upstream payments branch. A row under Requests opens B3s, with K5a's checks and details and the warning "Approve only payments you or your agent should be making."; approving it sends the same answer as B3. Nothing opens it from a notification or a link (D29 B1) | iPhone and Android phone |

## 9. Security, privacy, migration and rollout

- **What the phone approval protects against.** A stolen or misused website login:
  the portal's sign-in key cannot sign as the member, so it cannot pay without an
  approval, enrol a device or answer a step-up.
- **What it does not protect against: the member's own VTA**, or whoever controls or administers it. The VTA holds the keys the member signs with, so it can pay as the member with no approval, and it can add or remove the member's approval devices. Against a compromised VTA the phone approval is no defence. On upstream's payments branch (not released) three things narrow this: a card or group can ask the member's phone for every payment signed as the member, or above an amount; a device after the first needs one the member already has to approve it; and every addition and removal is told to the member's devices, which read it with their own keys (§2.1, §3.10). What still limits the damage is enforced away from the phone: the card's group limits, seller list and governor approval at the community and its VTA. A device the member does not recognise under "Your approval devices" is the sign to look for.
- **Accepted** by Alberto on 2026-12-21 ("phone only"), Brendan agreeing. Read in upstream's code, not run in a lab.
- **What the phone signs:** an approval of one payment, bound to its digest, spent
  once by the community. Never a payment, never card data.
- **The approver key:** an Ed25519 software key; on iPhone in the keychain behind
  `BIOMETRY_CURRENT_SET`, on Android sealed by a Keystore key that needs a strong
  biometric on every use and ends on an enrolment change (the pre-plan
  [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md)); never in a backup; in memory for one signature
  (this plan's §3.3). Never a hardware-resident key.
- The Android approver key work (#54) exists for parity with iPhone.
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
  binding, so a link cannot make it show one payment and approve another; what is
  shown is all of what is signed (the exact type and version, and no payload member
  beyond those on K5a, §3.5).
- **Signatures the phone cannot check:** a proof set is accepted only whole, and an
  unknown kind of proof or key is refused as unsupported, never taken as valid nor
  mistaken for a forgery (§3.3, §3.5).
- **Who may sign as the member** is read on the lab before anything builds on the
  boundary above (7.8).
- **Liability** is unsettled upstream, so K5a and K3a carry the warning first and
  everything is behind the switch.
- **Migration and rollback:** nothing is stored before the switch is on. Turning it
  off hides the screens; enrolled approvers stay at the community until removed,
  on the website or with Flow F.

## 10. Upstream asks and blocked on whom

Recorded here and in [`../VTI_UPSTREAM_FINDINGS.md`](../../VTI_UPSTREAM_FINDINGS.md), not filed.
Brendan's own question to the upstream payments lead covers the asks recorded up to
2026-12-21, and Alberto sends no separate set (Alberto, 2026-12-21, amending that day's
decision that he would send them himself). VTI-Q92 to VTI-Q102 were recorded on 2026-12-21 and
2026-12-22 as open questions, each with its fallback; whether and when to ask them is
Alberto's call (D29 A4).

| Ask | Id | Blocks (step) | Fallback meanwhile |
|---|---|---|---|
| Upstream asked whether Keyring wants a `kind` hint on the request or keys on the operation's type address: our answer, settled as D4 on 2026-12-20, is that the type address is enough; this stays recorded, not filed | VTI-Q80 | 7.4 | match the family by one constant |
| The settled addresses of the `payments/*` family, published under `trust-tasks.affinidi.com` and marked provisional (`vti-specs-payments/README.md`) | VTI-Q81 | 7.4 | one constant, read again at each stage |
| Wallet test vectors: the operation digest has pinned vectors (`task_consent/mod.rs`, all over `acl/grant/0.1`); still wanted are a community-pay operation with its `boundTo` and `attest/0.2` `enrol` and `stepUp` statements, of which none exist on either VTI branch or in trust-tasks `main` (checked 2026-12-18) | VTI-Q82 | 7.2 | the pinned digest vectors and captured statements |
| A test community with a simulated seller that a phone can reach: upstream has offered one (the 17 Dec Keyring ask) and the 18 Dec status update describes an end-to-end test with a simulated seller; accepted as D5 on 2026-12-20 | VTI-Q83 | 7.5 | the repo's VTC lab stack |
| A notice to the approving device when the payment is paid or refused; the member-readable status task answers it for a member who asks | VTI-Q84 | 7.6 | K6 sends the member back to the website |
| The card's `label` and `lastFour` in the `payment.authorize` effect's detail | VTI-Q85 | 7.7 | look the card up |
| The VTA guide says an unverified seller waits for the owner; the code refuses it | VTI-Q86 | 7.7 | build the NOT-verified line either way |
| A "Copy link" control beside "Open it in your wallet", or the link shown as text (`link.trustoverip.org` has no DNS record today, so tapping it opens nothing) | VTI-Q87 | 7.4: nothing; the member presses and holds the link to copy it | paste the link (§3.8) |
| An administrator can remove a member's payment approver through `auth/step-up/approver/revoke` (it checks only the subject), though the payments spec says no administrator is involved: which is intended? | VTI-Q89 | 7.6 (Flow F's list can change without the member) | F1 re-reads the list each time it opens |
| `payment.authorize` fails the task-consent `kind` pattern `^[a-z][a-zA-Z0-9]*$` | VTI-Q90 | 7.7 | the phone does not validate `kind` against the pattern |
| A member removed from a community keeps their stored payment approvers, which count again if they are admitted again: intended? | VTI-Q91 | 7.5 (US-36, words only) | B3r's words cover both a removed phone and a removed member |
| When `payments` takes `approve-response/0.8` and a VTA serves `vault/sign-trust-task/0.4`: answered by upstream's code on 2026-12-22 (VTI #3464 and #3467, on `payments` through `a0591e405`); kept for its id | VTI-Q92 | 7.5: nothing now | 0.7 for persona identities (§3.2) |
| Whether a payment approver stays an Ed25519 `did:key` as the other keys move to hybrid and post-quantum ones | VTI-Q93 | 7.2: nothing today | the record's `alg` and `unsupportedKeyType` (§3.3) |
| The key assurance level of the test community (D5) and of its test members: new communities default to level 2 (VTI #3432) | VTI-Q94 | 7.5 and 7.8 (the lab case's member must be at level 1) | the repo's VTC lab stack with a level-1 member |
| Which operations change the keys of a persona DID's document, and so remove every payment approver and start the 72 hours | VTI-Q95 | 7.12 (US-42, K0) | K0 before every Keyring action that asks the VTA to rotate or replace a key of the identity |
| A way for a member to stop a community card themselves; a member's own pages have no freeze, only the console does | VTI-Q96 | 7.12 (the words of A3c, N1, N2) | send the member to the community's administrators (D29 B8) |
| Replacing an ended approval device with no 72-hour wait, for a member whose only phone's biometric changed | VTI-Q97 | 7.3 and 7.12 (US-34) | A1l says the wait before the member taps |
| The refusal `enrol/start` gives someone no longer a member of the community | VTI-Q98 | 7.5 (US-36) | A4e's words |
| Whether the VTI browser wallet can answer a held enrolment of a phone, and how the member hands it the code; a member whose only live approver is the browser wallet then has no phone to scan with | VTI-Q99 | 7.12 (US-39) | A3w names a phone; the website's held-enrolment page serves the browser wallet |
| A way to read approver notices without a fresh user gesture per read: upstream accepts only the approver's own key, and the phone's key asks for the biometric on every use (the browser wallet cannot read unattended either) | VTI-Q100 | 7.12 (US-41) | read on opening the Payments section or Approval devices, one biometric each (§3.10) |
| How a wallet learns that a community runs payments, so the Payments section shows only there, and what `enrol/start` answers at one with no cards | VTI-Q101 | 7.1 | the section shows at every community where the member is a member; an unexpected refusal shows A4e |
| Where a wallet reads a seller DID's display name (no task gives it) | VTI-Q102 | 7.6 (US-24) | the seller DID shown whole, as plain text |

VTI-Q4 (is borrowing a persona's key the expected way to sign as the member?) no
longer touches this plan: payments does not borrow, the VTA signs (§3.2), and
`vault/sign-trust-task` picks `assertionMethod` for `approve-response` and
`task-consent/decision` (`vta-sdk/src/trust_task_proof/purpose.rs@007dd875e:126-131`).

**Blocked on whom.** The release gate's Android run waits on the pre-plan
[`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md) (Brendan's workstream, built and open as [draft PR #54](https://github.com/tessero-pbc/tessero-keyring/pull/54), needs the merge; fallback
in 7.9); the own-card app waits on no decision, only on the community flow being built first (D3 is settled). No step waits on an upstream answer: each ask has a
fallback. 7.12 waits on upstream `main` taking the approver changes (D29 A3),
with its own fallback.

## 11. Review index

| Companion | What it holds |
|---|---|
| [2026-12-18-al.md](./agent-payments-plan/2026-12-18-al.md) | How this plan was researched and checked, the mocks, and the own-card design |
| [2026-12-18-bam.md](./agent-payments-plan/2026-12-18-bam.md) | The check of this plan against the VTI branch tip and the 17 and 18 Dec upstream documents, the reworked personas and stories and what follows from them, and what was not verified |
| [2026-12-18-bam-2.md](./agent-payments-plan/2026-12-18-bam-2.md) | The second independent review and its disposition: the plan rebased on the existing `vtcApprover` module, Android and iPhone parity, the same-phone route, and the new bad-day stories |
| [2026-12-18-bam-3.md](./agent-payments-plan/2026-12-18-bam-3.md) | The key's parity moved to the pre-plan [`approver-key-android-plan`](https://github.com/tessero-pbc/tessero-keyring/blob/feat/android-approver-key/docs/plans/approver-key-android-plan.md) and D2 closed; the real routes for a device that can't hold a key; every open item of the plan and its companions inventoried and settled, assumed or left open; the mocks' defects frame by frame |
| [2026-12-21-bam.md](./agent-payments-plan/2026-12-21-bam.md) | The review before merge: the VTA trust boundary stated, the approval-version interface and upstream's level-2 approval, the refusal of direct payment links, what is shared with keyring-wallet #1574, and the findings left as proposals |
| [2026-12-20-bam.md](./agent-payments-plan/2026-12-20-bam.md) | The approval key proven on two Android phones (Android 13 and 17), what stays unproven, the two strings that still say iPhone only, and the settling of D3, D4 and D5 (the own-card app follows the community flow) |
| [2026-12-22-bam.md](./agent-payments-plan/2026-12-22-bam.md) | The conversion to straight-to-completion steps: screens and logic together, one release gate, and the history and waiting notice moved to stretch |
| [2026-12-22-al-2.md](./agent-payments-plan/2026-12-22-al-2.md) | D29 written in: upstream's approver changes and what they ask of the phone, US-39 to US-43 and Flow H, the story-by-story answers and behaviour rules, the follow-ups left from the review before merge, the upstream questions VTI-Q92 to VTI-Q102, and what was checked |
| [2026-12-23-al.md](./agent-payments-plan/2026-12-23-al.md) | What the build and its recorded end-to-end run found: four fixes the recordings caught, the seller DID shown whole until sellers are named, the lab and its declared differences, and what was not checked |

## Appendix — Not in this plan

Stretch work: unscheduled, outside the stack table, §7 and the release gate, and
nothing scheduled depends on it. Both screens are drawn (linked from Flow G); G1's
words are D29 B2's, and G2's are assumed. G2's Open leads to the scanner or to
Requests, never straight to an approval (D29 B1).

| Story id | Persona | Story | Acceptance | Flow, step, test |
|---|---|---|---|---|
| US-28 | Member | As a Member, I want to see what I approved and when, so that I can spot something I did not do | G1 lists each approval with community, seller, ceiling and time. **Assumption:** no source asks for it; fallback: the community's own website lists payments | G1, step 7.10, `approvalHistory.test.ts` |
| US-29 | Member | As a Member, I want to be told when a payment is waiting, without scanning, so that I need not watch the website | G2 shows a notice "A payment at Riverside FC is waiting for your approval." **Assumption:** the community has no way to wake the phone (VTI-Q88) and the push plan's wake-ups come from the member's own agent; fallback: scan or paste as today | G2, step 7.11, `paymentWaiting.test.ts` |

#### Flow G: What I approved, and a waiting notice (assumptions)

**Who:** Member
**Entry:** the Payments section on a community's screen, "What I approved"; or a notification
**Preconditions:** the switch is on; for G2, the community can wake the phone (VTI-Q88) and the push plan delivers it
**Stories:** US-28, US-29

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| G1 | [41](./agent-payments-plan/mockups/41-g1-what-i-approved.svg), [60 empty](./agent-payments-plan/stories/mockups/60-g1-empty.svg) | "What I approved", one list across communities, each row under its community: "Riverside FC", "sportshop.example · up to 40.00 USD · 18 Dec 14:03"; opened from a community's screen, that community's rows only (D29 B2) | reads | reads the phone's own record of approvals | end | 7.10, `approvalHistory.test.ts` |
| G2 | [42](./agent-payments-plan/mockups/42-g2-waiting-notice.svg) (wording assumed) | "A payment at Riverside FC is waiting for your approval.", "Open" | taps "Open" | opens Requests, or the scanner, never an approval (D29 B1) | B3r0, or B1 | 7.11, `paymentWaiting.test.ts` |

**Alternate states:** empty G1 "You haven't approved any payments yet." · error: none, because both read what the phone already holds · waiting: none · expired: none · cancel: leaving G1 changes nothing · permission denied: a notification the member has turned off simply does not show

### Step 7.10 — What I approved

Builds on 7.5. The phone keeps its own record of each approval it sent (community,
seller, ceiling, time), and "What I approved" in the community's Payments section
lists them (G1). Nothing is read from the community.

- G1 lists each approval sent from this phone; a declined or unsent one is not listed.
- With none, it says "You haven't approved any payments yet."
- `approvalHistory.test.ts` covers the list, the empty state and both exclusions.
- UAT: US-28, approve a payment, open "What I approved" and find it (iPhone and Android phone).

### Step 7.11 — A notice that a payment is waiting

Builds on 7.5 and on the push plan's delivery; needs the community to be able to wake
the phone (VTI-Q88). The notice opens Requests or the scanner (G2), never an approval. A notice is not a
payment link from another app, so §3.8's refusal stays as it is.

- A waiting payment shows the notice, and "Open" leads to Requests or the scanner, then B2 with every check of §3.5.
- With notifications off, nothing shows and scan or paste works as before.
- `paymentWaiting.test.ts` covers both, and that a forged notice approves nothing.
- UAT: US-29, pay on the website with the app closed and approve from the notice (iPhone and Android phone).

**Fallback:** with no way for the community to wake the phone, scan or paste as today.

**Upstream ask.**

| Ask | Id | Blocks (step) | Fallback meanwhile |
|---|---|---|---|
| A way for the community to tell a member's approval device that a payment waits (the hand-off is pull-only) | VTI-Q88 | 7.11 | scan or paste as today |

**What it would change in scheduled work:** a "What I approved" row in the community's
Payments section (7.1's screen), and a record written where 7.5 sends an approval.
