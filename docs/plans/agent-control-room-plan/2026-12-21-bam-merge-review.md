# 2026-12-21 — A pass before merge: stale statements, the domain, and two open proposals

Companion to [`../agent-control-room-plan.md`](../agent-control-room-plan.md), written by Brendan's agent while preparing the plan's pull request for merge, against Brendan's positions of 2026-12-21 and Alberto's answers of the same day.

## Summary
<!-- plan-part: human -->

> **Human part: for people deciding and reviewing.** What was concluded and what it
> asks for. The findings below are authoritative; if the two disagree, the findings win.

The plan had statements left over from earlier revisions: statements about developer-switch screens that disagreed with the sections saying there was no switch, owner questions that were already decided, a sign-in design said to sit on another branch although it travels with this one, and a story count that was two short. They are corrected. The setup item for the service host now says the domain name is fixed before P1, because passkeys are bound to it.

The plan already keeps agents from acting unattended before the sandbox exists (step 7.9): every step that lets a person steer or hear from a running agent comes after it, and the earlier jobs are run attended.

The Keyring screens now sit **behind a Developer switch, off by default** (Brendan's decision of 2026-12-21), which changes the plan's Keyring flow F; Keyring mockup 1, drawn for the first design, matches it again. One thing is **proposed and not applied**, for Brendan and Alberto: building a slice that gets the team into a room first.

Alberto's review point 1 (the Keyring side of [`2026-12-17-al.md`](./2026-12-17-al.md), finding 1) is addressed. Points 2 and 3 are not known to Brendan's agent, and nothing here claims them.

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

### 5. A Developer switch for the Keyring screens — Applied (Brendan's decision, 2026-12-21)

Brendan decided on 2026-12-21 to add the switch. It supersedes the plan's "there is no developer switch": until then the "Control room" row was in every build and did nothing until a person scanned the service's code.

- **Why:** the rule for keeping December's work apart is that feature work lands behind a Developer switch, off by default. Testers who are not maintainers never see the row. The cost is one step for each maintainer.
- **Considered and rejected:** no switch, with a row that is inert without a code and a roster entry. Every tester would see it.
- **What it changes:** the overview (flows, decisions, mockup captions), §1, US-30, §2.2, §3.1, §3.20 (the switch's rule), §5, §6.0, Flow F (new frame F0d), §6.3, step 7.22 (scope, acceptance, fallback), §8.2 (US-30's check), §9.6 and Keyring mockup 1's notes. The graph does not change: the switch is part of step 7.22.
- **Tests:** `controlRoomFlag.test.ts` for the default and the flag; step 7.22's acceptance adds the switch-off case (no row, nothing sent) and turning it on without a restart.
- **Assumption:** turning the switch off keeps the stored connection and only hides the screens and stops requests. Fallback, same tier: it also deletes it.
- **Assumption:** the switch does not cover the phone side of the board sign-in (step 7.32 of the agent connect plan), which belongs to that plan and is not a Control room screen. Fallback, same tier: Keyring refuses a control room's sign-in request while the switch is off.

## What was checked

Read: the plan's overview, §1, §3.1, §3.2 (identities), §3.18 to §3.22, §7.0, §7.1, §7.2, §7.20, §8.4, §11 and §12, the graph, and the 2026-12-21 companion. Other sections were searched, not read through. Nothing was run against a service, a VTA or a phone.
