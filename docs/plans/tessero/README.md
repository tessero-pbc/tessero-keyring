# Tessero Keyring's own plans

Plans about Tessero Keyring's brand, stores, releases or business. This folder never syncs to VTI Keyring
(`docs/plans/tessero/**` in [`.sync/never-sync.txt`](../../../.sync/never-sync.txt)). That means "does not sync", not
"private": this repository is public, so nothing confidential goes here.

A plan about shared code goes in [`docs/plans/`](../README.md) instead, even when Tessero builds it first. How a plan is
written is the same in both places: [`../CLAUDE.md`](../CLAUDE.md).

| Plan | Scope | Status |
|---|---|---|
| [vti-keyring-sync-plan.md](./vti-keyring-sync-plan.md) | How Tessero Keyring contributes shared code to VTI Keyring (OpenVTC/openvti-keyring) in large batches while each repository keeps its own name, colours, endpoints, store identity and legal text: path lists, an upstream-status trailer, a brand-leak check, a nightly job that opens one draft PR a maintainer reviews, and moving the brand out of shared files into one brand folder per repository. Companion: [`2026-12-15-al.md`](./vti-keyring-sync-plan/2026-12-15-al.md) (research on how branded forks stay in sync) | Draft, for maintainer review |

Three more plans belong here and are still in `docs/plans/` while pull requests on them are open:
[agent control room](../agent-control-room-plan.md), [agent payments](../agent-payments-plan.md) and
[privacy compliance](../privacy-compliance-plan.md). They are listed by name in `.sync/never-sync.txt` until they move.
