# 2026-12-21 — A pass before merge: stale statements, the domain, and two open proposals

Companion to [`../agent-control-room-plan.md`](../agent-control-room-plan.md), written by Brendan's agent while preparing the plan's pull request for merge, against Brendan's positions of 2026-12-21 and Alberto's answers of the same day.

## Summary
<!-- plan-part: human -->

> **Human part: for people deciding and reviewing.** What was concluded and what it
> asks for. The findings below are authoritative; if the two disagree, the findings win.

The plan had statements left over from earlier revisions: screens behind a developer switch the design no longer has, owner questions that were already decided, a sign-in design said to sit on another branch although it travels with this one, and a story count that was two short. They are corrected. The setup item for the service host now says the domain name is fixed before P1, because passkeys are bound to it.

The plan already keeps agents from acting unattended before the sandbox exists (step 7.9): every step that lets a person steer or hear from a running agent comes after it, and the earlier jobs are run attended.

Two things are **proposed and not applied**, for Brendan and Alberto: building a slice that gets the team into a room first, and putting the Keyring screens behind a Developer switch.

<!-- plan-part: precision -->

> **Precision part: for implementers and agents.** Each finding with what it
> changes. A bare `§n` means the plan's section n.

## Findings and decisions

### 1. Stale statements and a count — Applied

- §3.1 "Keyring" and §2.2 still spoke of developer-switch screens; §1 and §3.20 say there is no switch.
- §2.2, §3.1, §3.2, §3.5, §3.10, §5, §7.0, §8.4 (S4) and §9.1 wording referring to the four owner questions as open now says they are decided (§11, Rev 7).
- The agent connect plan's sign-in text is part of this pull request, so step 7.32 is "not yet built", not "not yet merged" on another branch. The companion [`2026-12-21-bam.md`](./2026-12-21-bam.md) was written before that and still names the branch.
- Overview story count: P1 has 34 stories, 57 in all.
- §7.0's sentence on the critical path is rewritten to read as one path.
- A repeated phrase in §3.19 is removed.

### 2. The service's domain is fixed before P1 — Applied (plan §8.4 S6)

§11 already said the board's domain is fixed before P1 because passkeys bind to it. S6 now says so where the host is set up, and adds the service's `did:web`, which Keyring connects by from P0 (§3.20). The choice of host stays open, as in §11.

### 3. No unattended agent action from the room before step 7.9 — Checked, no change

Brendan's condition holds in the plan as written: 7.6 allows no headless run before 7.9; pause and stop (7.10), alerts (7.15, through 7.11), the people room (7.18) and Keyring's actions (7.23) all depend on 7.9 in the graph; Keyring in P0 only reads. Any change of build order must keep this.

### 4. Room-first: a slice before the rest of the order — Proposed, open

Alberto proposed that the scope be whatever gets the team and their agents into a room first, with a web dashboard. Brendan agrees only as a change of build order with every phase kept, the slice to be agreed after a local trial, and no unattended agent action from the room before step 7.9. The trial does not block merging the plan. Until the slice is agreed, the tiers, the stack table and the graph stay as they are.

### 5. A Developer switch for the Keyring screens — Proposed, open

The team's proposed rule for keeping its December work apart (not yet agreed by both) is that feature work lands behind a Developer switch, off by default. The plan says there is no switch: the "Control room" row does nothing until a person scans the service's code.

- **Recommended: add the switch**, following the pattern in §2.2. Pros: the same rule for every stream, and testers who are not maintainers never see the row. Cons: one more step for each maintainer; steps 7.22 and 7.23, mockup Keyring 01 and several sections change.
- **Keep no switch.** Pros: the plan as reviewed; the row is inert without a code and a roster entry. Cons: every tester sees a "Control room" row.

## What was checked

Read: the plan's overview, §1, §3.1, §3.2 (identities), §3.18 to §3.22, §7.0, §7.1, §7.2, §7.20, §8.4, §11 and §12, the graph, and the 2026-12-21 companion. Other sections were searched, not read through. Nothing was run against a service, a VTA or a phone.
