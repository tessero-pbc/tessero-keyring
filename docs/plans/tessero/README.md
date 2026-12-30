# Tessero Keyring's own plans

Plans about Tessero Keyring's brand, stores, releases or business. This folder never syncs to VTI Keyring
(`docs/plans/tessero/**` in [`.sync/never-sync.txt`](../../../.sync/never-sync.txt)). That means "does not sync", not
"private": this repository is public, so nothing confidential goes here.

A plan about shared code goes in [`docs/plans/`](../README.md) instead, even when Tessero builds it first. How a plan is
written is the same in both places: [`../CLAUDE.md`](../CLAUDE.md).

| Plan | Scope | Status |
|---|---|---|
| [vti-keyring-sync-plan.md](./vti-keyring-sync-plan.md) | How Tessero Keyring contributes shared code to VTI Keyring (OpenVTC/openvti-keyring) in large batches while each repository keeps its own name, colours, endpoints, store identity and legal text: path lists, an upstream-status trailer, a brand-leak check, a nightly job that opens one draft PR a maintainer reviews, and moving the brand out of shared files into one brand folder per repository. Companion: [`2026-12-15-al.md`](./vti-keyring-sync-plan/2026-12-15-al.md) (research on how branded forks stay in sync) | Draft, for maintainer review |
| [agent-payments-plan.md](./agent-payments-plan.md) | Tessero Keyring as a member's approval device for community-card payments on the VTI `payments` branch, behind a developer switch, then the owner's app for a card at their own VTA (decided: it follows the community flow) | Proposed |
| [agent-control-room-plan.md](../agent-control-room-plan.md) | A working tool for building plans with agents: a live board (desktop and phone) of every plan, who and whose agent is on which step and what it is doing, deadlines and forecasts per plan; runners on developers' machines that start agents, which take ready steps, build, get reviewed and merge into the plan's feature branch only; signed pause, stop and reassign; alerts in three kinds; two linked rooms per plan; Keyring screens behind a developer switch. Companion: [`2026-12-16-bam.md`](../agent-control-room-plan/2026-12-16-bam.md) | Draft. Planning gate pending; nothing built |
| [privacy-compliance-plan.md](../privacy-compliance-plan.md) | What Tessero Keyring tells people, lets them delete and documents so that running the mailbox and push gateway for a bounded demo is defensible: in-app demo notice and Terms, a "Delete my data" action, gateway unregister, relay operations, client hygiene, and draft legal documents for counsel in `docs/legal/` | Proposed. Step A (plan and drafts) only; not legal advice |

The agent control room and privacy compliance plans are still in `docs/plans/` while pull requests on them are open. They
are listed by name in `.sync/never-sync.txt` until they move here.
