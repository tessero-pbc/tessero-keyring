# First Person Cooperative capabilities — the Keyring rows of the capabilities sheet, traced to steps

**Status:** Draft. Not yet reviewed. A top-level plan: it traces the sheet's Keyring rows to the CAMP subtask plans and to other plans, and adds three small steps of its own (§7).
<!-- plan-format: tiers -->
<!-- plan-ui: yes -->
**Roadmap epic:** none yet.
**Scope:** Every row of the First Person Cooperative's capabilities sheet that the sheet gives to the app, with its status in Keyring today, the plan and step that meets it, and three steps for what no other plan meets and Keyring can meet with what it already has.
**Companions:** [`fpc-keyring-plan/`](./fpc-keyring-plan/), dated reviews (§12).
**Parent / related:** sibling [`camp-keyring-plan.md`](./camp-keyring-plan.md) (the CAMP deliverable, which owns the subtask plans); subtask plans [`agent_access_subtask.md`](./camp-keyring-plan/agent_access_subtask.md) and [`web_space_subtask.md`](./camp-keyring-plan/web_space_subtask.md) (this plan points to them and adds only what the sheet needs beyond CAMP); [`agent-connect-plan.md`](./agent-connect-plan.md), [`openvtc-rooms-plan.md`](./openvtc-rooms-plan.md), [`rooms-chat-plan.md`](./rooms-chat-plan.md), [`community-polls-plan.md`](./community-polls-plan.md), [`push-notifications-plan.md`](./push-notifications-plan.md), [`rich-messaging-plan.md`](./rich-messaging-plan.md), [`editable-multi-profile-plan.md`](./editable-multi-profile-plan.md).

## Overview
<!-- plan-part: human -->

> **Human part: for people deciding and reviewing.** What this is, what a person
> sees, how we'll know it works, and what is needed from whom. It adds nothing: the
> numbered precision part below is authoritative, and if the two disagree, the
> precision part wins and this part is the bug.

The First Person Cooperative keeps a capabilities sheet: a list, row by row, of what the app should let a person and a community do. This plan reads every row the sheet gives to the app and says, for each, whether Keyring does it today, which plan and step will do it, or that nothing plans it yet. Where no other plan meets a row and Keyring can meet it with what it already has, this plan adds a small step: searching contacts, a private note on a contact, and managing the files of the person's web space from the phone (§3.2, §7).

**Who this is for** (§1.1, §3.1)

- A person using Keyring: wants to find a contact, remember something about them, and keep their own files in order from the phone.
- The First Person Cooperative, which keeps the sheet and wants each row traced to a status and a step.
- Stories: 3 in P0, 2 in P1, 3 in P2.

```mermaid
flowchart LR
    list["Contacts"] -->|"types in Search contacts"| filtered["Matching contacts, or 'No contacts match'"]
    filtered --> details["A contact"]
    details -->|"Add a note"| note["Note about the contact: Save"]
    note --> saved["Notes: 'Only you can see this note.'"]
    space["Your web space"] -->|"Add a file, Search files, Delete"| files["Files as your VTA reads them"]
    space -->|"Delete your web space"| gone["Space deleted, grants ended"]
```
The three things this plan adds, in the person's path and the plan's copy: search and notes on contacts (P0, P1), and managing the web space's files (P2). (§6)

Not drawn: no mockups yet; the screens extend existing ones (the contacts list, a contact's details, and "Your web space" of the web space plan), and their copy is in §6. (§6)

**Walk through it.**
- *Search contacts (Flow A, P0):* 1. the person opens Contacts and types in "Search contacts"; 2. the list narrows to names that match; with none, "No contacts match" and "Clear".
- *A note on a contact (Flow B, P1):* 1. on a contact, "Add a note"; 2. "Note about <name>", type, "Save"; 3. the note shows under "Notes" with "Only you can see this note."; if it cannot be saved, "The note was not saved. Try again."
- *Manage your web space (Flow C, P2):* on "Your web space", "Add a file" picks a file from the phone and the VTA adds it; "Search files" narrows the names; a file's "Delete" asks first and ends its grants; "Delete your web space" offers an export first. If the host is not answering, nothing changes and the screen says so.
(§6.1)

**The tiers in one line each.** P0 to P2 cover the sheet rows this plan schedules: every step of this plan serves a row the sheet requests, so all of them are in P0 to P2. The other rows (personal groups and their pages, the network rows, the First Person rows, payments and a few more) are listed as unscheduled in §3.3, with a proposed order, and are not planned in this deliverable (§7.0).

**Timing.** This plan is not scheduled. Its tiers order the work only; when each is done is agreed separately with the First Person Cooperative. The CAMP demonstration comes first, and individual items of this plan can be pulled earlier by agreement, in the order this plan gives (7.1, 7.2, 7.3). This plan builds on the CAMP subtask plans; nothing in them depends on this plan. (§7.0)

- **P0, "I'm in control":** search your contacts by name; the rows met today stay met, with the CAMP subtask plans' P0 behind the rows it serves.
- **P1, "One rule, every tool, and it holds":** a private note on a contact that only you can see, with the CAMP subtask plans' P1 behind row 83.
- **P2, "Trust and portability":** manage your web space's files from the phone (rows 76 to 79), with recovery after a lost phone (row 15) and the closed-app approval alert (row 13) from the CAMP subtask plans.
- **P3, "Stretch":** none of this plan's own steps; the CAMP subtask plans' P3 holds what is valuable but not requested.

Items in P3 can move into P1 or P2, and other items between tiers, on stakeholder feedback (§7.0).

**What it claims, and what it does not.** Most of the sheet's rows are met today or by another plan; this plan only points to them. A large set of rows is met by no plan: personal groups and their pages, private introductions, paying for anything, creating a community or a network, every network row, and every First Person membership row. They are listed as unscheduled, with a proposed order (personal groups first), and are not planned in this deliverable. Keyring never opens or edits the contents of a file; "edit" for a web space means adding, replacing or deleting files. (§1.2, §3.2, §3.3)

**How it is built and reviewed.** Agents work on several steps at once, in the order this plan's implementation graph gives. Quick checks run on each change, full journeys and screen comparisons each night, and real phones at each tier release. A person reads the security-related changes before they merge and reviews everything else by area of the app. Open questions are settled before the work starts. Much of this testing is still to be set up (camp-keyring-plan §8.5); until it is, changes are tested before they merge, as now.

**How we'll know it works**

| Claim | Proved by | Runs where | Status |
|---|---|---|---|
| Searching contacts filters by name and shows the no-match state | jest, `ListContacts` search test (7.1) | CI | Planned |
| A note on a contact is saved on the phone only, shown with its notice, and removed with the contact | jest, `ContactDetails` notes test (7.2) | CI | Planned |
| Adding, replacing, searching and deleting web space files, and deleting the space, go through the VTA only | jest with a fake port; lab run with the fixture VTA handler and fixture host (7.3) | CI, lab | Planned |
| Each sheet row's status in §3.2 is true at the baseline | the row table, re-walked at each review against the code paths it cites | By hand | Planned |
| Each tier works on real phones and passes a UAT script with one check per story | tier exit demonstrations and UAT (§8, "Human checkpoints and UAT") | Real devices, by hand | Planned |
| Rows no plan meets are met | Not covered: listed in §3.3, not claimed | — | Not covered |

**Where it stands:** a draft, not scheduled (its timing is agreed separately; the CAMP demonstration comes first). Two of the three steps need nothing outside Keyring; the third waits on the web space plan's P2 listing and has a same-tier fallback for its upstream ask (§7.3, §10).

**Open decisions**

| Question | Recommendation | Who decides | By when, or what it blocks |
|---|---|---|---|
| How does Keyring meet the personal-storage rows 76 to 79 (add, edit, search, delete)? | Manage the web space's files through the VTA, never opening a file: add, replace, delete, search names, delete the space (§5 item 1) | Keyring maintainers, with the First Person Cooperative | Blocks 7.3 |

**Decisions made**

| Decision | Who | When | Why |
|---|---|---|---|
| The sheet's plan points to the CAMP subtask plans and adds only what the sheet needs beyond them | Keyring maintainers | Rev 1 (§12) | One owner per screen, and CAMP's deliverable stays whole (§1) |
| A contact's note stays on the phone and is never sent | Keyring maintainers | Rev 1 (§12) | The row asks for the person's own notes; nothing needs to share them (§3.4) |
| This plan is not scheduled: its tiers order the work, its timing is agreed separately with the First Person Cooperative, the CAMP demonstration comes first, and items can be pulled earlier by agreement in this plan's order | Keyring maintainers | Rev 1 (§12) | The CAMP demonstration is the first priority; the sheet's owners may want some items sooner (§7.0) |
| P0 to P2 cover the sheet rows this plan schedules; the rows no step schedules are listed in §3.3 as unscheduled and are not planned in this deliverable. Recommendation: agree the proposed order with the First Person Cooperative when this plan's timing is set: personal groups first, because thirteen other rows depend on them | Keyring maintainers, with the First Person Cooperative | Rev 1 (§12) | Giving about a hundred rows a tier with placeholder steps would be a commitment no one could size, since the sheet has no acceptance criteria (§5 item 2) |
| No mockups: each screen of this plan extends an existing one (the contacts list, a contact's details, "Your web space"), and §6 gives the exact copy | Keyring maintainers | Rev 1 (§12) | The screens add a field, a section and actions to drawn screens; a mockup would repeat them (§6) |

**Not doing:** opening or editing a file's contents, personal groups, private introductions, payments, creating a community or a network, network rows and First Person membership rows (§1.2, §3.3).

---

<!-- plan-part: precision -->

> **Precision part: for implementers and agents.** Complete, exact and normative:
> implement from this part. Sections are numbered, and a bare `§n` means this
> plan's section n.

## 1. Scope, non-goals and baseline

**Scope.** The First Person Cooperative's capabilities sheet ("Capabilities List" tab, read live for the review in this plan's §12) lists capabilities by row, in sections. This plan covers the rows of the three sections the sheet assigns to the app (the client): generic personal capabilities (rows 22 to 89), generic community capabilities (rows 91 to 127) and generic network capabilities (rows 129 to 165), the First Person specific capabilities (rows 167 to 199) and the crowdfunding section (rows 201 to 202), plus the backend rows that need work in the app (rows 13 to 15). For each row it gives the status in Keyring at the baseline and the plan and step that meets it, and it adds three steps for rows no other plan meets (this plan's §7). The CAMP subtask plans are owned by [`camp-keyring-plan.md`](./camp-keyring-plan.md); this plan points to them by step id.

**Assumption:** "Keyring rows" are the rows in the sections the sheet assigns to the client, plus backend rows 13 to 15, which need app screens. The sheet gives no other section to the client. Fallback, same tier: a row the First Person Cooperative adds to the Keyring set is traced at the next review.

**Assumption:** the First Person and crowdfunding sections are the app's, because their headers name it ("VTI App (Frontend) - FP specific capabilities", "VTI App (Frontend) - Crowdfunding"), though the sheet's Contract column names the client only on rows 22, 91 and 129. Read live for this plan's review (§12): the First Person section runs from its header at row 167 to row 199, row 200 is blank, and crowdfunding is its header at row 201 and "TODO" at row 202. Fallback, same tier: if the Cooperative assigns either section elsewhere, its rows leave the table at the next review.

**Assumption:** where the sheet lists a row under the app but the work is done by another party (rows 70, 71, 93, 94, 97, 98, 103: the community's console, the operator or the VTC), the row is traced to that party and Keyring's part is stated. Fallback, same tier: the First Person Cooperative confirms each at the next review, and a row it wants in the app gets a step.

### 1.1 User stories

**Personas:** Member: a person using Keyring who keeps contacts and their own files on the phone and wants to find, remember and tidy them.

| Story id | Persona | Story | Tier | Acceptance | Flow | Step / test |
|---|---|---|---|---|---|---|
| US-1 | Member | As a Member, I want to search my contacts by name, so that I can find one in a long list | P0 | Typing in "Search contacts" shows only contacts whose name contains the text, ignoring case | A | 7.1, `ListContacts.search.test.tsx` (new) |
| US-2 | Member | As a Member, I want to be told when no contact matches my search, so that I know to change it | P0 | With no match, the list shows "No contacts match" and "Clear", which empties the field | A1n | 7.1, `ListContacts.search.test.tsx` (new) |
| US-3 | Member | As a Member with no contacts yet, I want the empty contacts list unchanged, so that first run still tells me how to connect | P0 | With no contacts, the search field is not shown and the existing empty state is | A1 | 7.1, `ListContacts.search.test.tsx` (new) |
| US-4 | Member | As a Member, I want to add a private note to a contact, so that I remember where we met | P1 | The note is saved on the phone, shown under "Notes" with "Only you can see this note.", and never sent | B | 7.2, `ContactDetails.notes.test.tsx` (new) |
| US-5 | Member | As a Member, I want to know when a note could not be saved, so that I do not lose it | P1 | On a save error the editor stays open with the text and shows "The note was not saved. Try again." | B2e | 7.2, `ContactDetails.notes.test.tsx` (new) |
| US-6 | Member | As a Member, I want to add, replace, find and delete files in my web space from my phone, so that I keep it in order | P2 | Each action goes through the VTA, and the list shows the result as the VTA reads it | C | 7.3, `personalSpaceFiles.test.ts` (new) and the lab run |
| US-7 | Member | As a Member, I want to be warned before deleting a file or my whole web space, so that I do not end a grant by mistake | P2 | The confirmation names what ends; "Cancel" sends nothing | C3, C5 | 7.3, `personalSpaceFiles.test.ts` (new) |
| US-8 | Member | As a Member, I want to be told when my web space host is not answering, so that I know nothing was changed | P2 | A refused or unanswered action shows its error with "Try again" and the list is unchanged | C2e | 7.3, `personalSpaceFiles.test.ts` (new) |

Access revoked during an action and a lost connection apply to the web space through the web space plan's own stories, and a second device through its second-device story (web_space_subtask US-28, P1); Flow C re-reads the listing from the VTA each time "Your web space" opens, so a change made on the other phone shows there; a note is local and has no connection or second-device state (this plan's §3.4).

### 1.2 Non-goals and non-claims

- Keyring does not open, preview or edit a file's contents (web_space_subtask §1.2); row 77 ("edit contents") is met as replacing or deleting files (this plan's §5 item 1).
- No personal groups, group pages, private introductions or payments are designed here (§3.3).
- A contact's note is not shared, synced or backed up; it goes with the phone's wallet.
- No status here is a claim about the sheet's acceptance criteria: the sheet's acceptance, priority and release columns are empty, so each row is traced by its title.
- No change to the VTI stack; one ask is recorded (§10).

### 1.3 Baseline

The plans branch at `3d50b1324`; code paths in §3.2 verified in that tree (`packages/core/src/…`, `app/src/…`). The CAMP subtask plans measured Keyring at `origin/release/tessero` `2ef03218b`. The sheet was read live for this plan's review (§12); its row numbers are the sheet's own.

### 1.4 Words

- **Group**: the sheet's personal and community "groups" (it sometimes uses another word for the same thing); this plan says group throughout.
- **Personal data room**: the sheet's name for one person's storage; in Keyring, the person's web space (web_space_subtask §1.4).
- **VTC**, **VTA**: as in agent_access_subtask §1.4. **VTN**: a network of communities, in the sheet's sense; no Keyring plan uses it.

## 2. Current state

At the baseline: contacts are listed by `packages/core/src/modules/vrc/screens/ListContacts.tsx`, sorted by name, with no search; a contact's details are `ContactDetails.tsx` there, with no notes; contacts are deleted with `modules/vrc/hooks/useDeleteContact.ts`. Room files can be picked from the phone (`modules/rooms/pickRoomFile.ts`). The web space does not exist yet; its plan lists the space's names in P2 ("Your web space", web_space_subtask §6.6, step 7.7).

## 3. Design

### 3.1 Stakeholders

| Stakeholder | What they need | Deliverable | Plan and steps | Tier | How we know it works |
|---|---|---|---|---|---|
| The First Person Cooperative, which keeps the sheet | Every app row traced to a status and a step, and the unplanned rows named | The row table (§3.2) and the gaps (§3.3) | this plan | P0 | the row table re-walked at each review |
| A person using Keyring | Contacts, r-cards, groups, chat, polls, storage, agents and recovery on the phone | Screens across the plans in §3.2; this plan's search, notes and web space files | this plan 7.1 to 7.3; the CAMP subtask plans; the other plans named per row | P0 to P2 | each step's tests |
| A community running a VTC | Members join, are vetted, present their membership and use community rooms | Existing membership screens; the rooms plans | `openvtc-rooms-plan.md`, `agent-connect-plan.md` | as in those plans | those plans' tests |
| Glenn, maintainer of the VTA and the VTC | The backend rows the app relies on (devices, recovery, notifications) traced to their asks | Rows 13 to 15, 24, 25 in §3.2; the ask in §10 | the CAMP subtask plans' asks; this plan 7.3 | P2 | the asks' fallbacks |
| An agent host | Personal agents added, understood and given access | Rows 82 to 89 | `agent-connect-plan.md`; the access plan | as in those plans | those plans' tests |

### 3.2 The rows

Status: **met** (Keyring does it at the baseline), **planned** (a step in a named plan), **partly** (met with a stated limit), **FPC step** (this plan's §7), **not Keyring's** (another party does it), **not planned** (no plan; this plan's §3.3). "Access plan" is `agent_access_subtask.md`, "web space plan" `web_space_subtask.md`.

| Rows | Requirement (paraphrased) | Covered by | Status | Tier |
|---|---|---|---|---|
| 13 | Mobile notifications | `app/src/push/`; `push-notifications-plan.md`; approval alerts: access plan 7.15 | partly; planned | P2 for approvals |
| 14 | More than one device | `modules/trust-tasks/screens/VtaDevices.tsx`, `DevicesCard.tsx` | met | — |
| 15 | Recovery after a lost device | "Lost a phone?" from a second device (`LostPhoneCard.tsx`); only phone lost: access plan 7.14 (VTI-Q56) | partly; planned | P2 |
| 24 | Create a VTA on the first device | `VtaCreateAgent.tsx`, `VtaClaim.tsx` | met | — |
| 25 | Pair a new device with a VTA | `VtaLink.tsx`, `VtaNewPhoneOffer.tsx` | met | — |
| 27 | Personal information blocks | the fields of an r-card (`RCardForm.tsx`) | partly (see assumption below) | — |
| 28 to 30 | Create, edit, delete an r-card | `RCardForm.tsx`, `EditRCard.tsx`, `MyProfiles.tsx`; more in `editable-multi-profile-plan.md` | met | — |
| 31 | Assign an r-card to a group | — | not planned (personal groups) | — |
| 33 | Connect by QR code | `screens/Scan.tsx`, the VRC exchange | met | — |
| 34 | Connect by an invitation link | out-of-band links (`utils/invitationLink.ts`) | partly | — |
| 35 | Assign a contact to a group | — | not planned (personal groups) | — |
| 36, 37 | View and sort the address book | `ListContacts.tsx` (by name) | met | — |
| 38 | Search the address book | this plan 7.1 | FPC step | P0 |
| 39 | View a contact's r-card and notes | r-card: `ContactDetails.tsx`; notes: this plan 7.2 | met; FPC step | P1 |
| 40 | Add notes to a contact | this plan 7.2 | FPC step | P1 |
| 41 | Delete a contact | `hooks/useDeleteContact.ts` | met | — |
| 43, 44 | Send, accept or reject a private introduction | — | not planned | — |
| 46 to 52 | Personal groups: default, add, edit, delete, invite, view and remove members | — | not planned | — |
| 54 to 60 | Group names and group pages, their policy and connection requests | — | not planned (personal groups) | — |
| 62, 63, 65 | Send, list and view group messages | community rooms (`modules/rooms/`); `openvtc-rooms-plan.md`, `rooms-chat-plan.md` | partly: community rooms, not personal groups | — |
| 64 | Filter to unread | unread markers in rooms and chat | partly | — |
| 66, 67 | Mark a message unread or as a to-do | — | not planned | — |
| 68 | Reply to a message | `rich-messaging-plan.md` (replies, shipped); room threads | met | — |
| 70, 71 | Create a poll and send it to a group | the community's console (`community-polls-plan.md`: Keyring is the voter) | the sheet lists it under the app; done by the community's console (assumed, this plan's §1) | — |
| 72, 73 | Vote, view results | `modules/polls/screens/PollBallot.tsx`, `PollResults.tsx` | met | — |
| 74 | Manage personal data rooms | the person's web space: web space plan 7.2, 7.3 (grants) | planned | P0 |
| 75 | Create a personal data room | the VTA provisions the space (web space plan 7.2, VTI-Q59) | planned, as an assumption of that plan | P0 |
| 76 to 79 | Add content, edit contents, search, delete a personal data room | this plan 7.3, after the open decision (§5 item 1) | FPC step | P2 |
| 80, 81 | Add a personal data room to, or remove it from, a personal group | nearest: copy a draft into a group room, web space plan 7.6 | not planned (personal groups) | — |
| 82 | Manage personal AI agents | access: the access plan; adding: `agent-connect-plan.md` | planned | P0 |
| 83 | Understand what a personal agent can do | `screens/agents/AgentDetailsScreen.tsx`; the guided start, access plan 7.10 | partly; planned | P1 |
| 84 | Add a personal agent | `agent-connect-plan.md` (pairing) | planned | as in that plan |
| 85 | Pay for a personal agent | — | not planned | — |
| 86, 87 | Add an agent to, or remove it from, a personal group | — | not planned (personal groups) | — |
| 88, 89 | Add an agent to, or remove it from, a community group | `agent-connect-plan.md` 7.13, 7.21 | planned | as in that plan |
| 93, 94 | Create a VTC; pay for its hosting | the community's operator | the sheet lists it under the app; done by the operator (assumed, §1) | — |
| 95, 96 | Create and edit a VTC's r-card | shown read-only (`CommunityCard.tsx`); editing is the operator's | partly; not Keyring's | — |
| 97, 98 | Configure and enforce membership policies | the VTC | the sheet lists it under the app; done by the VTC (assumed, §1) | — |
| 99 | Appoint membership vetters | the operator appoints; Keyring receives the role (`vetterNotice.ts`) | partly | — |
| 100 | Request membership | `VtiJoin.tsx`, `JoinAs.tsx` | met | — |
| 101 | Vet a membership request | `module/vtiVetting.ts`, `VtiVetting.tsx` | met | — |
| 102 | Present membership proofs | `CommunityPassDetails.tsx`, `screens/ProofRequest.tsx` | partly | — |
| 103 | Issue a membership credential | the VTC issues; Keyring holds it | the sheet lists it under the app; issued by the VTC (assumed, §1); met as holder | — |
| 105 to 113 | Community groups: create, policies, administration, members | members join and read community rooms; owner actions in `openvtc-rooms-plan.md` | partly; planned | as in that plan |
| 115 to 121 | Community data rooms | room files (`modules/rooms/real/files/`); `openvtc-rooms-plan.md` | partly; planned | as in that plan |
| 123 to 127 | Community AI agents (learn, add, add to and remove from a group) | `agent-connect-plan.md` 7.13, 7.15, 7.21 | planned; paying (row 125) not planned | as in that plan |
| 130 to 165 | Network (VTN) equivalents of rows 92 to 127 | — | not planned | — |
| 168 to 199 | First Person groups, their verification, memberships and cards; First Person community and network memberships | — | not planned | — |
| 201, 202 | Crowdfunding | the sheet has no rows yet ("TODO") | nothing to trace | — |

Rows 4 and 5 (host a VTA, host a data room) are backend rows the app depends on: the VTA is Glenn's; the web space host is the web space plan's contract (web_space_subtask §3.6).

**Assumption:** row 27's "personal information blocks" are the fields a person fills in on an r-card; no separate reusable block was found in the code. Fallback, same tier: if the sheet means reusable blocks, row 27 becomes not planned and is added to §3.3.

### 3.3 Rows no plan meets

Rows 31, 35, 43, 44, 46 to 60, 66, 67, 80, 81, 85 to 87, 125, 130 to 165 and 168 to 199. They group into: personal groups and their pages (31, 35, 46 to 60, 80, 81, 86, 87); private introductions (43, 44); message flags (66, 67); payments (85, 125, and the payment rows inside 130 to 199); the network rows (130 to 165); and the First Person rows (168 to 199). They are unscheduled and not planned in this deliverable: none is small or grounded in what Keyring has, and the sheet gives them no acceptance criteria, so this plan adds no step for them. Proposed order, for agreement with the First Person Cooperative when this plan's timing is set (§5 item 2): personal groups first, then the First Person rows, then the network rows; payments and the smaller rows with the group they belong to.

### 3.4 Contact notes (7.2)

A note is plain text, at most 2,000 characters, one per contact, stored on the phone in the wallet's storage keyed by the contact's connection id, never sent to the contact, the VTA or any server. Deleting the contact deletes its note. **Assumption:** the wallet's generic record storage (the same store the app's other local records use) holds it, so it is encrypted at rest with the wallet. Fallback, same tier: the app's existing local settings store, with the note excluded from any export.

### 3.5 Web space files from the phone (7.3)

Built on the "Your web space" screen of web_space_subtask §6.6 (its step 7.7), and only through the VTA, like every other web space call (web_space_subtask §1.5):

| Action | Trust Task to the VTA (draft name) | VTA to host | Effect on grants |
|---|---|---|---|
| Add a file | `pws/files/put` with the target folder, the name and the bytes | write the resource | none |
| Replace a file | `pws/files/put` with an existing path | overwrite the resource | none; grantees read the new bytes |
| Search files | none: Keyring filters the names `pws/files/list` returned | — | — |
| Delete a file | `pws/files/delete` with the path | delete the resource | every capability scoped to that file is revoked by the VTA |
| Delete the web space | `pws/space/delete` | delete the Space | every web space capability is revoked; the pointer is removed |

**Assumption:** these three task names are served by the web space plan's fixture VTA handler in the lab, under the scope of VTI-Q59 (the VTA acting for an outside web space host). Fallback, same tier: option B of §5 item 1: rows 76 to 79 are met by the host's own tools, and the screen keeps the web space plan's listing only. **Assumption:** the PWS draft lets the controller delete a Space; fallback, same tier: "Delete your web space" deletes every file and revokes every grant, leaving the empty space ("Your web space is empty.").

## 4. Constraints (cited)

The capabilities sheet, "Capabilities List" tab, by row number, as read for the review in this plan's §12. The web space's constraints are web_space_subtask §4; this plan adds none.

## 5. Decisions and rejected alternatives

1. **Rows 76 to 79, personal storage (open decision).**
   - **Recommended, option A: manage the files through the VTA, never opening one.** Add a file from the phone, replace a file, search names, delete a file, delete the space (§3.5). Pros: meets the four rows by their titles with phone-sized actions; keeps the rule that Keyring talks only to its VTA; reuses the room-file picker and the web space plan's listing. Cons: three new VTA calls, assumed under VTI-Q59; P2, because it waits for the listing of the web space plan's 7.7; "edit contents" is met as replace, not as editing.
   - **Option B: the host's own tools and grantees do it** (the web space plan as written). Pros: no work. Cons: the four rows stay unmet in the app the sheet assigns them to. This is the same-tier fallback of 7.3.
   - **Option C: a file manager and editor in Keyring.** Pros: meets "edit contents" literally. Cons: large, contrary to the web space plan's non-goal (Keyring does not open or edit files), and on no stakeholder's path. Rejected.
   - **Tier.** Rows 76 to 79 are in the section the sheet assigns to the app, so they are requested and 7.3 stays in P2 whichever option is taken; option B is its same-tier fallback, not a move to P3.
2. **The rows no step schedules (decided, Rev 1, §12).** P0 to P2 cover the sheet rows this plan schedules; the rest are listed in §3.3 as unscheduled and are not planned in this deliverable. Rejected: giving each a tier with a placeholder step, which would be a commitment no one could size and would break "each tier ships and works". Proposed order, for agreement with the First Person Cooperative:
   - **Personal groups first (recommended).** Pros: thirteen other rows depend on them (31, 35, 54 to 60, 80, 81, 86, 87); community rooms already give a model to copy. Cons: a large new plan.
   - **The First Person rows next.** Pros: they are the Cooperative's own. Cons: no acceptance criteria to size against yet; several need payments.
   - **The network rows last.** Pros: they mirror the community rows Keyring has. Cons: they wait on network services Keyring does not reach today.
3. **A note is local** (decided). Rejected: storing it on the VTA, which no row asks for and which would need a new VTA record type.

## 6. UX: screens, states, copy, accessibility

No mockups yet; each screen extends an existing one, and the copy below is exact.

### 6.1 Flow walkthroughs

#### Flow A: Search contacts

**Who:** Member
**Entry:** the Contacts tab (`ListContacts.tsx`)
**Preconditions:** onboarded, at least one contact
**Stories:** US-1, US-2, US-3

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| A1 | Contacts | the existing header and list, with a field "Search contacts" above it | types a name | filters the list by name, ignoring case and accents, on each keystroke | A2 or A1n | 7.1, `ListContacts.search.test.tsx` |
| A2 | Contacts, filtered | the matching contacts, in the existing order | taps a contact | opens its details | end | 7.1, `ListContacts.search.test.tsx` |
| A1n | Contacts, no match | "No contacts match", "Clear" | taps "Clear" | empties the field and shows the full list | A1 | 7.1, `ListContacts.search.test.tsx` |

**Alternate states:** empty A1 with no contacts: the field is hidden and the existing empty state shows · error none, because the search is local · waiting none, because filtering is immediate · expired none, because nothing expires · cancel "Clear" in A1n, or leaving the tab keeps the text until the app restarts · permission denied none, because no permission is asked

#### Flow B: A note on a contact

**Who:** Member
**Entry:** a contact's details (`ContactDetails.tsx`), section "Notes"
**Preconditions:** the contact exists; 7.2 shipped
**Stories:** US-4, US-5

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| B1 | Contact details | section "Notes" with "Add a note", or the note with "Edit" | taps "Add a note" | opens the editor | B2 | 7.2, `ContactDetails.notes.test.tsx` |
| B2 | Note editor | title "Note about <name>", a text field, "Save", "Cancel" | types and taps "Save" | stores the note locally (§3.4) | B3 or B2e | 7.2, `ContactDetails.notes.test.tsx` |
| B3 | Contact details | the note under "Notes", "Only you can see this note.", "Edit" | reads the note | — | end | 7.2, `ContactDetails.notes.test.tsx` |
| B2e | Note editor, error | "The note was not saved. Try again.", the text kept | taps "Save" again | retries the store | B3 | 7.2, `ContactDetails.notes.test.tsx` |

**Alternate states:** empty B1 with "Add a note" · error B2e · waiting none, because the store is local and immediate · expired none, because nothing expires · cancel "Cancel" in B2 discards the edit and returns to B1 · permission denied none, because no permission is asked

#### Flow C: Manage your web space (P2)

**Who:** Member
**Entry:** "Your web space" in the My Agent tab (web_space_subtask §6.6)
**Preconditions:** a web space with its host; the web space plan's 7.7 and this plan's 7.3 shipped
**Stories:** US-6, US-7, US-8

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| C1 | Your web space | the web space plan's screen, with "Search files" above "Files", "Add a file" beside "Export", and a file row's actions "Replace" and "Delete" | taps "Add a file" | opens the phone's file picker, as for room files | C2 | 7.3, `personalSpaceFiles.test.ts` |
| C2 | Your web space, adding | "Adding <file name>…" | waits | sends `pws/files/put` to the VTA, then re-reads `pws/files/list` | C1 or C2e | 7.3, `personalSpaceFiles.test.ts` |
| C2e | Your web space, error | "Your host did not accept the change. Nothing was changed.", "Try again" | taps "Try again" | resends | C2 | 7.3, `personalSpaceFiles.test.ts` |
| C3 | Delete a file | "Delete <file name>?", "Anyone you let open it can no longer open it.", "Delete", "Cancel" | taps "Delete" | sends `pws/files/delete`; the VTA revokes the file's grants | C1 or C2e | 7.3, `personalSpaceFiles.test.ts` |
| C4 | Your web space, searching | the names that contain the typed text; with none, "No files match" | types | filters the listed names locally | C1 | 7.3, `personalSpaceFiles.test.ts` |
| C5 | Delete your web space | "Delete your web space?", "Every file and every grant to it ends. Export it first if you want a copy.", "Export first", "Delete", "Cancel" | taps "Delete" | sends `pws/space/delete` (§3.5 fallback when the host cannot) | C1 empty or C2e | 7.3, `personalSpaceFiles.test.ts` |

**Alternate states:** empty C1 shows "Your web space is empty." with "Add a file" · error C2e, and the host-not-answering state of web_space_subtask §6.5 · waiting C2 · expired none, because nothing here expires · cancel "Cancel" in C3 and C5 sends nothing · permission denied the file picker's own denial returns to C1 with nothing sent

Accessibility: each new field and button has a label naming its target ("Search contacts", "Delete <file name>"); the notice lines are read after the note or the question.

## 7. Steps and acceptance criteria

### 7.0 Tiers, lanes and order

**The tiers in one line each.** P0, P1 and P2 cover the sheet rows this plan schedules; the rows no step schedules are listed in §3.3 and are not planned in this deliverable. P3 holds what is valuable but not requested, and this plan has no P3 step of its own.

**Timing.** This plan is not scheduled. Its tiers order the work only; when each is done is agreed separately with the First Person Cooperative. The CAMP demonstration comes first, and individual items of this plan can be pulled earlier by agreement, in the order this plan gives (7.1, 7.2, 7.3). This plan builds on the CAMP subtask plans; nothing in them depends on this plan. If the CAMP plan's open decision on how the draft reaches the web space chooses that the phone puts it there, "Add a file" alone moves out of 7.3 into a web space plan step; 7.3 keeps search, replace, delete and deleting the space.

- **P0, "I'm in control":** search your contacts by name; the rows met today stay met, with the CAMP subtask plans' P0 behind the rows it serves.
- **P1, "One rule, every tool, and it holds":** a private note on a contact that only you can see, with the CAMP subtask plans' P1 behind row 83.
- **P2, "Trust and portability":** manage your web space's files from the phone (rows 76 to 79), with recovery after a lost phone (row 15) and the closed-app approval alert (row 13) from the CAMP subtask plans.
- **P3, "Stretch":** none of this plan's own steps; the CAMP subtask plans' P3 holds what is valuable but not requested.

**Moving items between tiers.** Items in P3 can be moved into P1 or P2, and other items between tiers, based on stakeholder feedback. A move changes the step's tier and its stack row, graph node, acceptance and stories' tiers; step ids never change. Moves are recorded in the plan's reviews section (§12). Requested items stay in P0 to P2 unless a stakeholder asks to move them.

Each tier is a complete, working product that builds on the one before. If time runs out after any tier, what exists works. A tier's exit criterion is "ships and works on its own", shown by a named demo or test, never "all its items are done". No step depends on a later tier.

| Tier | Exit criterion | Demo or test |
|---|---|---|
| P0 | The rows met today stay met, the CAMP subtask plans' P0 meets rows 74, 75 and 82 as stated in §3.2, and a person can search their contacts | "FPC P0 check": the row table re-walked on a build, and the search tests of 7.1 |
| P1 | P0 plus a private note on a contact, and the CAMP subtask plans' P1 for row 83 | "FPC P1 check": the notes tests of 7.2 and the walk of P0 |
| P2 | P1 plus managing the web space's files and the space from the phone (rows 76 to 79), with the subtask plans' P2 for rows 13 and 15 | "FPC P2 check": the lab run of 7.3 with the fixture VTA handler and fixture host |

| Lane | Owner | Steps |
|---|---|---|
| Keyring app | Keyring maintainers | 7.1, 7.2, 7.3 |
| CAMP subtask plans | as in `camp-keyring-plan.md` | rows traced in this plan's §3.2 |
| VTI upstream | VTI team (asks only, §10) | none |

<!-- plan-graph:diagram fpc: generated by scripts/plans/graph/plan-graph.ts write; do not edit -->
```mermaid
flowchart LR
    fpc_7_1["7.1 Contact search (P0)"]
    fpc_7_2["7.2 Contact notes (P1)"]
    fpc_7_3["7.3 Web space files from the phone (P2)"]
    pws_7_3["web space plan 7.3"]
    pws_7_7["web space plan 7.7"]
    pws_7_3 --> fpc_7_3
    pws_7_7 --> fpc_7_3
    linkStyle 0 stroke-width:4px
```

Longest chain of PRs in which each can start only after the one before, ending in each tier (thick above; counted in PRs, not effort):

- P0 (1 PRs): 7.1
- P1 (1 PRs): 7.2
- P2 (5 PRs): access plan 7.1 → access plan 7.3 → web space plan 7.3 approve → web space plan 7.3 list → 7.3
<!-- /plan-graph:diagram -->

Steps 7.1 and 7.2 stand alone and run in parallel with everything; 7.3 builds on the web space plan's screens (7.3) and file listing (7.7).

**Can start after** is what must be done to start a step, and it is authoritative; the graph is checked against it.

| PR n of N | Step | Tier | Base | Can start after |
|---|---|---|---|---|
| 1 of 3 | 7.1 | P0 | feat/fpc-keyring | none |
| 2 of 3 | 7.2 | P1 | feat/fpc-keyring | none |
| 3 of 3 | 7.3 | P2 | feat/fpc-keyring | none in this plan; web_space_subtask steps 7.3 and 7.7 merged |

### 7.1 Contact search (P0)

**Owner:** Keyring maintainers

Flow A, row 38. A "Search contacts" field on `ListContacts.tsx`, shown when there is at least one contact, filtering the grouped contacts and agents by display name (case and accent insensitive). Acceptance: jest tests for a match, no match ("No contacts match" and "Clear"), clearing, and no field with no contacts; the copy is in the three locale files; the field's accessibility label is "Search contacts"; the existing sort is unchanged.

### 7.2 Contact notes (P1)

**Owner:** Keyring maintainers

Flow B, rows 39 and 40, §3.4. Acceptance: jest tests that a saved note shows with "Only you can see this note.", that editing replaces it, that "Cancel" leaves it unchanged, that a store error shows "The note was not saved. Try again." with the text kept, that deleting the contact deletes the note, and that no network call is made in any of these (spy on the agent's message and fetch layers); the copy is in the three locale files.

### 7.3 Web space files from the phone (P2)

**Owner:** Keyring maintainers

Flow C, rows 76 to 79, §3.5, after the open decision. Adds `putFile`, `deleteFile` and `deleteSpace` to the web space plan's `personal-space/port.ts`, the search field, and the row actions. Acceptance: jest with a fake port for each action, its error and "Cancel" (nothing sent); the search filters names locally; in the lab, with the fixture VTA handler and the fixture host, a file added from the phone is listed and opened by a grantee, a replaced file is read with its new bytes by that grantee, a deleted file's grantee gets `403` `revoked` at its next request, and deleting the space revokes every web space grant; every call in the run is a Trust Task to the VTA (no call from Keyring reaches the host). Depends on VTI-Q59.

**Fallback:** option B of §5 item 1: the rows are met by the host's own tools, the screen keeps the web space plan's listing, and the tier's exit is the listing with search only.

## 8. Testing

- **Unit (jest, `packages/core`):** 7.1 and 7.2 in `modules/vrc/screens/__tests__/`; 7.3 in `modules/personal-space/__tests__/`. Negative cases: no match, store error, refused write, host not answering, cancel. CI: Code Quality.
- **Lab:** 7.3 against the fixture VTA handler and fixture host of web_space_subtask §8.2, by hand, recorded in a dated companion.
- **Real devices:** nothing here needs hardware; the file picker is checked once on a simulator and an emulator.
- **The row table:** re-walked by hand at each review against the cited paths.
- **Requested testing requirements:** the sheet specifies none (its acceptance column is empty).

- **Work types and review areas:** in [`fpc-keyring-plan.graph.json`](./fpc-keyring-plan.graph.json): 7.1 and 7.2 are `UI` in the contacts area, 7.3 is `SEC` in the web space area; every story is proved on an emulator. The layers are [`../TESTING.md`](../TESTING.md), "Layered testing for parallel agent builds". This plan stays unscheduled, and its planning gate has not been run.

**Human checkpoints and UAT.** Where people review and test this plan, under the regime in [`../TESTING.md`](../TESTING.md), "The regime, and where people review and test". Agents review every PR; these are the points a person adds.

- **Plan sign-off:** before 7.1 is built, the stories of this plan's §1.1, the flows of its §6.1 and the row table are read by the maintainers and, where possible, one reader from the First Person Cooperative.
- **Security-boundary PRs, read by a person:** 7.3 (file changes through the VTA, and deleting the space revoking every web space grant). 7.1 and 7.2 cross no boundary; 7.2 is still checked for its no-network claim by its tests. The rows traced to the CAMP subtask plans take those plans' reads (agent_access_subtask §8.6, web_space_subtask §8.5).
- **Tier exit demonstrations, on real devices** (one iOS and one Android phone), recorded in a dated companion. P0: search a long contact list, get no match and clear it, and see the unchanged empty list on a fresh install (Flow A; US-1 to US-3), with the CAMP subtask plans' P0 rows of §3.2 re-walked. P1: add, edit and keep a private note on a contact, and see the save error keep the text (Flow B, B2e; US-4, US-5). P2: add, replace, find and delete files of the web space from the phone in the lab, a grantee seeing each change, and delete the space with its warning (Flow C, C2e, C3, C5; US-6 to US-8).
- **UAT per tier:** after each tier's exit demonstration, testers run that tier's rows; it overlaps the next tier's build. One row per story of this plan's §1.1, from its Acceptance cell. No story involves hardware attestation, push or the closed-app alert.

| Story id | Check | Device(s) |
|---|---|---|
| **P0** | | |
| US-1 | Typing in "Search contacts" shows only contacts whose name contains the text, ignoring case | Any device |
| US-2 | With no match: "No contacts match" and "Clear", which empties the field | Any device |
| US-3 | With no contacts, no search field shows and the existing empty state does | Any device |
| **P1** | | |
| US-4 | A note saved on a contact shows under "Notes" with "Only you can see this note." | Any device |
| US-5 | On a save error the editor stays open with the text and shows "The note was not saved. Try again." | Any device |
| **P2** | | |
| US-6 | Adding, replacing, finding and deleting a file each go through the VTA, and the list shows the result | Any device, lab |
| US-7 | Deleting a file or the whole space first names what ends; "Cancel" sends nothing | Any device, lab |
| US-8 | With the host not answering, the action shows its error with "Try again" and the list is unchanged | Any device, lab |

- **UAT, freeze and release candidate:** as in camp-keyring-plan §8.4: each tier's UAT overlaps the next tier's build; development ends with a freeze, after which only fixes land; the last stretch is the release candidate and the demonstration on it ([`../TESTING.md`](../TESTING.md), "How a plan ends").
- **Joint runs:** none of this plan's own. The web space rows take the reference host run of web_space_subtask 7.5.

## 9. Security, privacy, migration and rollout

- **Exposure:** a contact's note stays on the phone and is never logged. File names appear on the phone as the VTA returns them; file contents pass from the phone to the VTA on add or replace and are never logged.
- **Threats:** deleting a file someone else is reading (the confirmation names it; the VTA revokes the file's grants); a host that keeps a deleted file (not prevented; the host is trusted with the files, web_space_subtask §1.2).
- **Migration:** none; notes are a new local record.
- **Rollout:** over the air; 7.3 behind the web space plan's remote setting.

## 10. Upstream asks and blocked on whom

Registered in [`../VTI_UPSTREAM_FINDINGS.md`](../VTI_UPSTREAM_FINDINGS.md) by the web space plan; this plan reuses the ask and adds none. When asked, it goes to Glenn.

| Ask | Id | Blocks (step, tier) | Fallback meanwhile |
|---|---|---|---|
| The VTA acting for an outside web space host; here, also writing and deleting files and deleting the space (§3.5) | VTI-Q59 | 7.3, P2 | the fixture VTA handler in the lab; without it, option B |

Beyond the ask: 7.3 waits for the web space plan's 7.7. What this plan's rows rely on from the VTA, the VTC and the other backend pieces is camp-keyring-plan §10.1.

## 11. Open questions

1. The open decision in the Overview. Owner: Keyring maintainers, with the First Person Cooperative. The order of the unscheduled rows is decided (§5 item 2); when each tier is done is agreed separately.
2. Should VTI-Q59 be widened in the findings file to name the write and delete calls, or registered as a new ask? Recommendation: widen it at the web space plan's next revision. Owner: Keyring maintainers.

## 12. Reviews

| Rev | Companion |
|---|---|
| 2 | [`2026-12-16-bam.md`](./fpc-keyring-plan/2026-12-16-bam.md): the implementation graph, work types and review areas |
| 1 | [`2026-12-15-bam.md`](./fpc-keyring-plan/2026-12-15-bam.md): not scheduled, timing agreed separately with the CAMP demonstration first; P0 to P2 cover the rows this plan schedules, the rest unscheduled with a proposed order; each tier's one-line narrative and the note on moving items between tiers; sheet ranges re-read; rows done by other parties marked as an assumption; no mockups recorded as a decision; the second-device story referenced |

The human checkpoints and UAT of this plan's §8, "Human checkpoints and UAT" follow the subtask plans' own, recorded in agent_access_subtask's companion [`2026-12-15-bam.md`](./camp-keyring-plan/agent_access_subtask/2026-12-15-bam.md); this plan's companion records the tier check that followed.

The **Decisions made** register credits the Keyring maintainers and dates each decision by the review that adopted it (§12); the person and the day are in that review's companion and its commit.
