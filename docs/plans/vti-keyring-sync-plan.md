# VTI Keyring sync — contributing shared code from Tessero Keyring, keeping the brand out

**Status:** Draft. Proposed for maintainer review; nothing in it is built yet.
<!-- plan-format: tiers -->
**Scope:** How Tessero Keyring (this repository) contributes shared code to VTI Keyring (OpenVTC/openvti-keyring) in large batches, on a nightly schedule, while each repository keeps its own name, colours, endpoints, store identity and legal text.
**Companions:** [`vti-keyring-sync-plan/`](./vti-keyring-sync-plan/) — review index in §12
**Parent / related:** [`docs/UPSTREAM_SYNC.md`](../UPSTREAM_SYNC.md) (the sync runbook proposed in #27), OpenVTC/openvti-keyring #1, #2 and #4, Tessero #11, #12, #13, #26 and #32

## Overview
<!-- plan-part: human -->

> **Human part: for people deciding and reviewing.** What this is, what a person
> sees, how we'll know it works, and what is needed from whom. It adds nothing: the
> numbered precision part below is authoritative, and if the two disagree, the
> precision part wins and this part is the bug.

Tessero Keyring and VTI Keyring are the same app under two names. Most of what we
build here (protocol work, agent and mediator fixes, tests, tooling) belongs in the
community repository too, and the brand (name, colours, endpoints, store identity,
legal text) must never go there. Today a sync cannot be clean, because both
repositories renamed the app inside the same shared files: Tessero's rename touched
974 files and VTI Keyring's touched 1,032. Every sync of one of those files either
conflicts or carries the other repository's name across (§2).

This plan does three things, each usable on its own (§7.0). First, rules and a
check that make one contribution safe to route by hand, piloted on #32. Second, a
nightly job that proposes, never merges, one draft pull request in VTI Keyring with
what changed in shared code since the last sync. Third, it moves the brand out of
shared files into one brand folder per repository, so shared files become identical
and the nightly job stops conflicting. That last step is the one every successful
long-lived branded fork took (VS Code and VSCodium, BC Wallet on Bifold, GitLab,
Brave, SchildiChat on Element X; the evidence is in the
[2026-12-15 companion](./vti-keyring-sync-plan/2026-12-15-al.md)).

```mermaid
flowchart LR
    T[Tessero Keyring<br/>release/tessero] -- "nightly: shared paths only,<br/>one draft PR" --> V[VTI Keyring<br/>main]
    V -- "merge commit,<br/>per UPSTREAM_SYNC.md" --> T
    H[berkmancenter/keyring-wallet<br/>main] -- "merge commit (today, #26)" --> T
    B[brand/tessero/] -. "never syncs" .- T
    O[brand/openvti/] -. "never syncs" .- V
```
Shared code goes up to VTI Keyring as a proposal a maintainer reviews, and comes
back as a merge. Each repository's brand folder stays where it is. (§3)

**How we'll know it works**

| Claim | Proved by | Runs where | Status |
|---|---|---|---|
| No brand name, host, app id or colour reaches VTI Keyring | brand-leak check required on every PR to VTI `main` | VTI Keyring CI | Not built |
| One contribution can be routed by hand under the rules | #32 landed in VTI Keyring with authors and sign-offs kept | VTI Keyring | Not started |
| The nightly job proposes the right set | three consecutive nightly PRs reviewed and merged with no leak and no missing change | Tessero Keyring CI | Not built |
| Shared files are identical | drift check: no difference on shared paths between the two tips | both | Not built |

**Where it stands:** a draft for review. Step 7.1 can start once the open decisions
below are answered.

**Open decisions**

| Question | Recommendation | Who decides | By when, or what it blocks |
|---|---|---|---|
| Is VTI Keyring the home of shared code, with Tessero Keyring contributing into it and taking it back? | Yes: contributions go into the community repository and come back by merge (§5.1) | Maintainers of both repositories | Blocks 7.2 |
| How does OpenVTC #4 (2,049 files) pass the organisation's DCO check, which nobody can bypass? | Either land it as one squash commit with its full history kept on a named branch, or enable remediation commits in VTI Keyring's `.github/dco.yml`; never a bypass or a rewrite of 633 commits (§5.4) | VTI Keyring maintainers | Blocks 7.1 |
| Does a nightly batch land in VTI Keyring as a squash or per commit? | Squash for routine batches; cherry-pick with `-x -s` for a tagged multi-author feature (§3.4) | VTI Keyring maintainers | Blocks 7.3 |

**Decisions made**

| Decision | Who | When | Why |
|---|---|---|---|
| None yet | | | |

**Not doing:** no automatic merge into VTI Keyring; no `merge=ours` rules (they do
not stop a one-sided change, §5.2); no change to how this repository takes code from
berkmancenter/keyring-wallet (#26 and #27 stand); no Copybara until the brand is out
of shared files (§5.3).

---

<!-- plan-part: precision -->

> **Precision part: for implementers and agents.** Complete, exact and normative:
> implement from this part. Sections are numbered, and a bare `§n` means this
> plan's section n.

## 1. Scope, non-goals and baseline

**In scope.** The rules, checks and job that move shared code from Tessero Keyring
(`tessero-pbc/tessero-keyring`, branch `release/tessero`) to VTI Keyring
(`OpenVTC/openvti-keyring`, branch `main`), the return merge, and the refactor that
takes the brand out of shared files.

**Non-goals.** Automatic merges into VTI Keyring. Changing the berkmancenter →
Tessero merge flow (#26, #27). Store builds, OTA channels or signing in VTI Keyring.
Deciding either product's name.

**Baseline**, read from GitHub on 2026-12-15:

- VTI Keyring is public, Apache-2.0, and not a GitHub fork. Branches: `main`,
  `feat/agent-connect`, `rebrand/openvti-keyring`, `sync/main`,
  `sync/main-into-openvti`. Its organisation ruleset requires the DCO app check on
  the default branch, with no bypass.
- OpenVTC #4 (open) lands `feat/agent-connect` and the rename on `main`: 2,049 files,
  633 commits, asks for a merge commit, and is expected to fail DCO because many
  commits' sign-off email differs from their author email. OpenVTC #1 (open) fails
  for the same reason.
- Renames in source: Tessero #11 (974 files, +4190 −4135), Tessero #12 brand colours
  and guide (225 files), Tessero #13 Tessero-only endpoints (20 files), OpenVTC #2
  (1,032 files, +5208 −6384; app id `org.openvti.keyring`, scheme `openvti://`).
- Tessero takes berkmancenter and Mickens-Lab `main` by merge commit (#26: 16
  conflicted files, release's side kept). #27 (open) adds an upstream-aware DCO check
  and `docs/UPSTREAM_SYNC.md`.

## 2. Current state

Brand-bearing content is spread across shared files: display strings that name the
product in `app/src/**` and the localisation bundles, colours in the theme, endpoint
defaults, legal screens, icons and native identity. The two renames edited the same
files with different names, so a file-level sync of any of them conflicts (both sides
changed it) or leaks (only one side changed it since the merge base).

Seams that already exist and that this plan uses:

- `bifold/packages/core/src/container-api.ts` defines tokens such as `SCREEN_TERMS`,
  `COMPONENT_HOME_HEADER` and `CONFIG`, and `app/container-imp.ts` registers app
  overrides: the same mechanism BC Wallet uses to keep its brand out of Bifold.
- `app/src/keyring-theme/` groups brand components and the theme.
- `scripts/app-identity/apply-app-identity.mjs` applies native store identity (bundle
  and application id, team, display name, icons, Firebase files, link hosts) from a
  JSON config at build time, and deliberately leaves in-app words alone.

## 3. Design

### 3.1 Brand pack

Each repository has one brand folder: `brand/tessero/` here, `brand/openvti/` in VTI
Keyring. It holds:

- `brand.json`: display name, short name, support and legal URLs, default mediator
  and service endpoints, URL scheme, link hosts, and the names (never values) of CI
  secrets.
- `theme.ts`: colour tokens consumed by the existing theme provider.
- `strings/`: an overlay merged over the base localisation bundles, for every
  sentence that names the product.
- `legal/`: terms and privacy text, registered through `SCREEN_TERMS`.
- `container.ts`: DI registrations for brand screens and components (onboarding,
  home header, splash), loaded from `app/container-imp.ts`.
- `native/`: icons, Firebase files and the app-identity JSON.

Shared code reads the product name through one accessor or an i18n interpolation
(`{{appName}}`), never as a literal. Where a brand needs different behaviour, the
shared side defines a DI token with an open default implementation; it never adds an
`if (brand)` branch.

### 3.2 Path lists

Two versioned files in this repository, read from the commit being synced:

- `.sync/shared-paths.txt`: globs that sync. Initially `bifold/packages/**`,
  `app/src/**` minus brand-owned folders, `app/__tests__/**`, `e2e/**`, `scripts/**`
  minus store and release tooling, and shared docs.
- `.sync/never-sync.txt`: globs that never sync. `brand/**`, app-identity configs,
  native icons and splash, `google-services.json`, `GoogleService-Info.plist`,
  store-build, OTA and push-gateway workflows, store metadata, `CODEOWNERS`,
  `.github/dco.yml`, README brand sections, release notes.

The job aborts if an entry is malformed or matches no file.

### 3.3 Commit rules

- **One concern per commit.** A commit, or a squashed PR, may not touch both a shared
  path and a never-sync path. CI rejects a mixed one.
- **Upstream status.** Every PR here that touches shared paths carries an
  `Upstream-Status:` trailer with one of `candidate` (the default), `posted <VTI PR
  URL>`, `ported-from <VTI sha>`, or `tessero-only: <reason>`. An untagged change
  appears in the nightly PR under "Needs decision".
- **Origin trailer.** Sync commits in VTI Keyring carry `Tessero-Origin-RevId: <sha>`.
  The return direction uses `VTI-Origin-RevId: <sha>`.
- **Sign-off identity.** On every commit the sign-off email equals the author email.
  Each repository's commits use that organisation's address.

**What goes to VTI Keyring:** anything useful to others in the ecosystem: protocol,
VRC, TSP, Trust Tasks, agent and mediator fixes, tests and tooling. **What stays
here:** brand, store identity, Tessero endpoints and services, legal text, and
product-only screens.

### 3.4 Nightly job

A scheduled workflow in this repository runs once a night with a GitHub App token
scoped to `contents` and `pull_requests` on `OpenVTC/openvti-keyring` only. It:

1. reads and validates both path lists from `release/tessero` HEAD;
2. finds the newest `Tessero-Origin-RevId` on VTI `main` as its baseline;
3. takes the diff of shared paths between that baseline and HEAD, and drops changes
   whose commits are tagged `tessero-only` or are already in VTI Keyring;
4. creates a new dated branch `sync/tessero-YYYY-MM-DD` from VTI `main` (no
   force-push, ever), and applies the diff as one squash commit, or as
   `cherry-pick -x -s` per commit for a batch tagged as one feature;
5. runs the brand-leak check (§3.5) and VTI Keyring's own CI;
6. opens one **draft** PR and closes the previous night's unmerged PR as superseded.

The PR body has five sections: **Included** (commits, authors, original PR links),
**Conflicts** (files that did not apply, left unresolved), **Ported** (hand-adapted
changes), **Skipped** (`tessero-only`, with reasons) and **Needs decision**
(untagged). The job never resolves a conflict. A maintainer who is not the batch's
main author marks it ready, reviews and merges it. The return leg is a merge commit
into `release/tessero`, as `docs/UPSTREAM_SYNC.md` already says.

### 3.5 Brand-leak check

One denylist of both brands' vocabulary: Tessero names, `tessero.network`, Tessero
bundle and store ids, the Tessero palette's hex values and hosts; and the OpenVTI
names, `org.openvti.keyring` and `openvti://`. It runs over shared paths in **both**
repositories, so neither brand ends up in shared code. It is required on every PR to
VTI `main`, and reports only until 7.3.

### 3.6 Review

On VTI `main`: no self-approval; approval of the most recent push; stale approvals
dismissed on a new push; CODEOWNERS for `.sync/`, `brand/` and workflows; a review by
an AI tool does not count as a review. Both current maintainers also work on Tessero
Keyring, so the norm of a reviewer from a second organisation cannot be met yet: each
sync PR states that, and adding a maintainer from outside Tessero is a goal (§7.4).

## 4. Constraints (cited)

Sources are listed with each finding in the
[2026-12-15 companion](./vti-keyring-sync-plan/2026-12-15-al.md).

- Git runs a per-path merge driver only when both sides changed the path; a one-sided
  change is taken whole (gitattributes documentation; git mailing list).
- The DCO app matches a `Signed-off-by` against the commit author's email, skips
  merge commits, and allows remediation commits only when `.github/dco.yml` enables
  them (dcoapp, CNCF DCO2).
- OpenVTC's ruleset requires the DCO check on the default branch with no bypass
  (read from the repository settings, 2026-12-15).
- Community projects under a foundation give the maintainers authority over
  workflows and require a human owner for each PR (Bifold charter and CONTRIBUTING).
  So an automated job proposes and a maintainer merges.

## 5. Decisions and rejected alternatives

### 5.1 VTI Keyring as the home of shared code

Proposed: shared code is contributed into VTI Keyring and comes back by merge, so the
community repository is where shared code is defined. Rejected: keeping Tessero
Keyring as the source and VTI Keyring as a filtered mirror. That makes the community
repository a copy nobody else can contribute to without a round trip.

### 5.2 Brand out of shared files, not merge rules

Rejected: `.gitattributes merge=ours` on brand-bearing files. It is not built in, its
driver lives in each clone's config, and it does not run on a one-sided change, which
is exactly the leak case.

### 5.3 A small script now, Copybara later

Proposed: a Node script and a scheduled workflow, keeping Copybara-compatible data
(plain path lists, an origin-revision trailer). Copybara fits this job (path globs,
draft-PR destination, author keeping, an origin label) but needs Java 21, publishes
weekly snapshots without compatibility promises, and cannot make the sync clean
while ~1,000 shared files carry a brand. Reconsider after 7.4.

### 5.4 OpenVTC #4 and the DCO ruleset

Options, for VTI Keyring maintainers: (a) squash #4 into one commit, signed off by
the person who lands it, and push the full 633-commit history to a named branch such
as `history/agent-connect` so it stays readable; (b) enable remediation commits in
VTI Keyring's `.github/dco.yml` and add one per affected author. Rejected: a ruleset
bypass, and rewriting the 633 commits.

## 6. UX: screens, states, copy, accessibility

Not applicable: no screen changes. The brand pack moves existing words and colours;
each app looks the same afterwards.

## 7. Steps and acceptance criteria

### 7.0 Tiers, lanes and order

| Tier | Exit criterion | Demo or test |
|---|---|---|
| P0 | One contribution is routed by hand from this repository to VTI Keyring under the rules, with no brand leak | #32 merged in VTI Keyring; the leak check reports clean on it |
| P1 | A nightly draft PR proposes every untagged and `candidate` shared change; maintainers merge it | Three consecutive nightly PRs reviewed and merged with no leak and no missing change |
| P2 | Shared paths are identical in both repositories, and the nightly PRs stop conflicting | Drift check reports no difference on shared paths at both tips |

| Lane | Owner | Steps |
|---|---|---|
| Rules and checks | Tessero Keyring maintainer | 7.1, 7.3 |
| Sync job | Tessero Keyring maintainer | 7.2 |
| De-brand refactor | Maintainers of both repositories | 7.4 |

```mermaid
flowchart LR
    S1[7.1 Rules, path lists,<br/>leak check, pilot] ==> S2[7.2 Nightly job]
    S2 ==> S3[7.3 Required checks<br/>and review rules]
    S1 --> S4[7.4 Brand packs]
    S3 ==> S4
    linkStyle 0,1,3 stroke-width:4px
```
The critical path is 7.1 → 7.2 → 7.3 → 7.4. 7.4 can be designed in parallel once
7.1 has the path lists.

| PR n of N | Step | Tier | Base | Can start after |
|---|---|---|---|---|
| 1 of 4 | 7.1 | P0 | release/tessero | none |
| 2 of 4 | 7.2 | P1 | release/tessero | PR 1 |
| 3 of 4 | 7.3 | P1 | release/tessero | PR 2 |
| 4 of 4 | 7.4 | P2 | release/tessero | PR 1, PR 3 |

### 7.1 Rules, path lists, leak check and the #32 pilot (P0)

**Owner:** Tessero Keyring maintainer

- Add `.sync/shared-paths.txt` and `.sync/never-sync.txt` (§3.2) and a validator that
  fails on a malformed or unmatched entry.
- Add the brand-leak check (§3.5) as a script with tests, and run it in report-only
  mode on PRs here and in VTI Keyring.
- Document the `Upstream-Status:` trailer (this plan's §3.3) in `docs/UPSTREAM_SYNC.md`.
- Measure divergence: replace both product names with a placeholder in a scratch
  copy, diff the shared paths between `release/tessero` and VTI `main`, and record
  the file count in a companion.
- Pilot: once #32 merges here, cherry-pick it with `-x -s` onto a branch from VTI
  `main`, keeping its author. Open a PR, have the leak check report clean, and have
  a maintainer who is not its author approve and merge it.

**Acceptance:** the path lists validate; the leak check has tests for both brands;
#32 is merged in VTI Keyring with its author and sign-offs intact; the divergence
count is recorded.

### 7.2 Nightly job (P1)

**Owner:** Tessero Keyring maintainer

Build §3.4 as `scripts/sync/vti-sync.mjs` with tests, runnable on demand first and
then on a schedule. It needs a GitHub App installation on VTI Keyring limited to
`contents` and `pull_requests`.

**Acceptance:** a dry run lists the exact commits since the baseline; a real run
opens one draft PR with the five sections; a run with nothing new opens nothing; a
run never force-pushes and never merges.

### 7.3 Required checks and review rules (P1)

**Owner:** Tessero Keyring maintainer

Make the leak check required on VTI `main`. Enforce the one-concern rule and the
`Upstream-Status:` trailer in this repository's commit checks. Turn on §3.6's review
settings in VTI Keyring.

**Acceptance:** a PR to VTI `main` that adds a Tessero host fails; a commit here
that touches both `brand/` and `app/src/` fails; three consecutive nightly PRs merge
under these rules.

### 7.4 Brand packs (P2)

**Owner:** Maintainers of both repositories

Add the app-name accessor and the brand-pack loader in shared code. Move strings,
colours, endpoints, legal text and brand screens into `brand/openvti/` in VTI Keyring
first, so the community repository defines the seam. Then merge that into this
repository, where `brand/tessero/` restores Tessero Keyring. Add the drift check.

**Acceptance:** the leak check passes on both tips over all shared paths; the drift
check reports no difference on shared paths; both apps look the same as before, by
screenshot comparison on the onboarding, home, settings and legal screens.

## 8. Testing

- Unit tests for the path-list validator, the leak check (both vocabularies, a
  clean case and one hit per category) and the sync script (baseline lookup, skip
  rules, empty run, conflict listing).
- A dry run of the job against a scratch copy of VTI Keyring before the first real
  run.
- For 7.4: the app's existing jest suites in both repositories, plus screenshots of
  the four screens named in 7.4 before and after.

## 9. Security, privacy, migration and rollout

- The App token can write only contents and pull requests in one repository; it
  cannot merge, because branch protection requires a review.
- The brand pack holds secret **names** only. Values stay in each repository's CI
  secrets.
- The leak check also covers endpoints and hosts, so a Tessero service address
  cannot reach the community repository by accident.
- Rollout follows the tiers: report-only checks first, then required.

## 10. Upstream asks and blocked on whom

| Ask | Id | Blocks (step, tier) | Fallback meanwhile |
|---|---|---|---|

The table is empty: this plan asks nothing of the VTI stack.

Blocked on people: the open decisions in the Overview, which VTI Keyring's
maintainers decide; and a GitHub App installation on VTI Keyring, which needs an
organisation admin.

## 11. Open questions

- Does VTI `main` also require signed commits, and does GitHub sign rebase-merged
  commits there? This decides between squash and cherry-pick landing (§5.4).
- Should berkmancenter/keyring-wallet take shared code from VTI Keyring too, once
  7.4 is done, instead of only feeding this repository?

## 12. Reviews

| Rev | Companion |
|---|---|
| 1 | [2026-12-15 — research: how branded forks stay in sync](./vti-keyring-sync-plan/2026-12-15-al.md) |
