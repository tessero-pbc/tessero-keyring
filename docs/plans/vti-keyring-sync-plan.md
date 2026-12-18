# VTI Keyring sync — contributing shared code from Tessero Keyring, keeping the brand out

**Status:** Accepted, revision 2. Step 7.1 is built (#38) and its pilot is OpenVTC #7. Step 7.2 is built as a draft on the recommended answers to decisions 1 and 2, which are open.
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
the shared commits since the last sync, each one cherry-picked with its author and
sign-off kept. Third, it moves the brand out of shared files into one brand folder
per repository, so shared files become identical and the nightly job stops
conflicting. That last step is the one every successful long-lived branded fork
took (VS Code and VSCodium, BC Wallet on Bifold, GitLab, Brave, SchildiChat on
Element X; the evidence is in the
[2026-12-15 companion](./vti-keyring-sync-plan/2026-12-15-al.md)).

```mermaid
flowchart LR
    T[Tessero Keyring<br/>release/tessero] -- "nightly: shared commits only,<br/>one draft PR, merged by merge commit" --> V[VTI Keyring<br/>main]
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
| No new brand name, host, app id or colour reaches VTI Keyring | brand-leak check over added lines, required on every PR to VTI `main` from 7.3 | VTI Keyring CI | Built, report-only on PRs here (7.1); not yet in VTI Keyring |
| One contribution can be routed by hand under the rules | #32 landed in VTI Keyring with author and sign-offs kept | VTI Keyring | Not started |
| The nightly job proposes the right set | the job's audit: every shared commit since the baseline is in VTI `main`, in the open sync PR, or listed as skipped, for three consecutive nights | Tessero Keyring CI, nightly | Built, in draft (7.2); not yet scheduled |
| The job still works after its first run | a scheduled dry run against a scratch clone of VTI `main`, reported, never blocking | Tessero Keyring CI, nightly | Built, in draft (7.2); run once by hand against VTI `main` |
| Shared files are identical | drift check: no difference on shared paths between the two tips | both | Not built |

**Where it stands:** step 7.1 merged (#38). Its pilot, #32, is OpenVTC #7. Step 7.2
is built as a draft and has run read-only against VTI `main`: 49 shared commits since
the shared base, most of them the brand, are counted in the
[2026-12-17 companion](./vti-keyring-sync-plan/2026-12-17-al.md). It merges after
decisions 1 and 2.

**Open decisions**

| # | Question | Recommendation | Pros | Cons | Who decides | Blocks |
|---|---|---|---|---|---|---|
| 1 | Is VTI Keyring the home of shared code, with Tessero Keyring contributing into it and taking it back? | **Yes** (§5.1) | The community repository is where shared code is defined; others can contribute without a round trip through Tessero | Every shared change waits for a VTI review before it is final; maintainers' time | Maintainers of both repositories | 7.2 |
| 2 | Does a nightly batch land as one squash commit, or as cherry-picked commits merged with a merge commit? | **Cherry-picked commits, merged with a merge commit** (§3.4, §5.5) | Authors and their sign-offs are kept, so DCO passes without a bot identity or a `dco.yml` change; each commit's `-x` line records its origin and gives the job its baseline | Longer history in VTI Keyring; merge commits must stay allowed on VTI `main`; one conflicting commit holds back the later commits that touch the same files | VTI Keyring maintainers | 7.2 |

**Decisions made**

| Decision | Who | When | Why |
|---|---|---|---|
| OpenVTC #4 passes DCO through remediation commits, enabled by `.github/dco.yml` (`allowRemediationCommits.individual`) on VTI `main`, not by a squash or a history rewrite | Brendan Miller and Alberto Leon | 2026-12-15 | Keeps #4's 666 commits as they are, with no bypass. The squash with a `history/agent-connect` branch (§5.4) was the alternative. |

**Assumptions:** six, each with a fallback in the same tier, collected in §1.1.

**Not doing:** no automatic merge into VTI Keyring; no `merge=ours` rules (they do
not stop a one-sided change, §5.2); no change to how this repository takes code from
berkmancenter/keyring-wallet (#26 and #27 stand); no Copybara until the brand is out
of shared files (§5.3); no bot-authored commits in VTI Keyring (§5.5).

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

**Baseline**, read from GitHub on 2026-12-15 and rechecked on 2026-12-16
(`release/tessero` at `9ea8d0664`, VTI `main` at `2ec53902d`):

- VTI Keyring is public, Apache-2.0, and not a GitHub fork. Branches include `main`,
  `feat/agent-connect`, `rebrand/openvti-keyring`, `sync/main` and
  `sync/main-into-openvti`. Its organisation ruleset requires the DCO app check on
  the default branch, with no bypass; no other rule applies to `main` (no signed-commit
  or linear-history rule). Merge commits, squash and rebase merges are all allowed.
  `.github/dco.yml` on `main` enables individual remediation commits.
- Both repositories keep the framework at the top level, under `packages/`; neither
  has a `bifold/` folder.
- OpenVTC #4 (open) lands `feat/agent-connect` and the rename on `main`: 2,049 files
  and 666 commits as of 2026-12-16 (the commit list API pages at 100), asking for a
  merge commit. Its DCO remediation is in progress (Decisions made). OpenVTC #1
  (open) fails DCO for the same reason #4 did.
- Renames in source: Tessero #11 (974 files, +4190 −4135), Tessero #12 brand colours
  and guide (225 files), Tessero #13 Tessero-only endpoints (20 files), OpenVTC #2
  (1,032 files, +5208 −6384; app id `org.openvti.keyring`, scheme `openvti://`).
- Tessero takes berkmancenter and Mickens-Lab `main` by merge commit. #26's merge
  resolved 16 conflicted files, all to release's side; its net change against
  `release/tessero` is 4 files. #27 (open) adds an upstream-aware DCO check and
  `docs/UPSTREAM_SYNC.md`, which does not exist until #27 merges.
- #32 (open, 9 files) touches two files that exist on VTI `feat/agent-connect` but
  not yet on VTI `main` (`app/src/screens/VtaDiagnosticsRow.tsx` and its test).

### 1.1 Assumptions

Each assumption is marked **Assumption:** where it is used.

| # | Assumption | Used in | Fallback, same tier |
|---|---|---|---|
| A1 | An organisation admin installs a GitHub App on VTI Keyring with `contents` and `pull_requests` write | §3.4, 7.2 (P1) | A maintainer runs `vti-sync.mjs` on demand with their own token; the scheduled dry run and audit need no write access and still run nightly |
| A2 | VTI Keyring's maintainers accept it as the home of shared code (decision 1) | §5.1, 7.2 (P1) | The nightly PRs still go up as contributions; Tessero keeps its own copy as the source, and the return merge happens only when VTI changes shared code |
| A3 | The brand pack is built in VTI Keyring first (7.4) | 7.4 (P2) | Tessero builds the seam (name accessor, brand loader, an empty default brand) here and contributes it through a nightly PR; VTI maintainers then add `brand/openvti/` |
| A4 | dco2 passes a cherry-picked commit that keeps its author's sign-off and adds the committer's | §3.4, 7.2 (P1) | A maintainer pushes the sync branch, as committer, with their own sign-off |
| A5 | VTI `main` keeps no signed-commit rule (true on 2026-12-16) | §3.4, 7.2 (P1) | A maintainer runs the job and pushes the sync branch with signed commits |
| A6 | #27 merges before 7.1 starts, bringing `docs/UPSTREAM_SYNC.md` | this plan's §3.3, 7.1 (P0) | The trailer rules go in `docs/DEVELOPMENT.md`, and move when #27 merges |

## 2. Current state

Brand-bearing content is spread across shared files: display strings that name the
product in `app/src/**` and the localisation bundles, colours in the theme, endpoint
defaults, legal screens, icons and native identity. The two renames edited the same
files with different names, so a file-level sync of any of them conflicts (both sides
changed it) or leaks (only one side changed it since the merge base). Until 7.4,
about 1,000 shared files carry one brand or the other, so any check over whole
shared files reports hits in both repositories.

Seams that already exist and that this plan uses:

- `packages/core/src/container-api.ts` defines tokens such as `SCREEN_TERMS`,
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

- `.sync/shared-paths.txt`: globs that sync. Initially `packages/**`, `app/src/**`
  minus brand-owned folders, `app/__tests__/**`, `app/__mocks__/**`, `e2e/**`,
  `scripts/**` minus store and release tooling, `tsp-reference/**`, and shared docs
  under `docs/` (not `docs/DEVELOPMENT.md`, which is this repository's own).
- `.sync/never-sync.txt`: globs that never sync. `brand/**`, app-identity configs,
  native icons and splash, `google-services.json`, `GoogleService-Info.plist`,
  store-build, OTA and push-gateway workflows, store metadata, `CODEOWNERS`,
  `.github/dco.yml`, `README.md` (each repository keeps its own), release notes.
  An entry is added with its path: `brand/**` and `.github/dco.yml` are not listed
  here until they exist.

A never-sync entry wins over a shared one. The validator fails if an entry is
malformed or matches no file at the commit being read.

### 3.3 Commit rules

- **One concern per commit.** A commit, or a squashed PR, may not touch both a shared
  path and a never-sync path. CI rejects a mixed one from 7.3.
- **Upstream status.** Every commit that lands on `release/tessero` and touches
  shared paths carries an `Upstream-Status:` trailer (for a squash-merged PR, in its
  squash message), with one of `candidate` (the default), `posted <VTI PR URL>`,
  `ported-from <VTI sha>`, or `tessero-only: <reason>`. Trailer order: `Upstream-Status:`,
  then any `Co-authored-by:`, then `Signed-off-by:` as the last line, since commitlint
  rejects anything after it. An untagged change appears in the nightly PR under
  "Needs decision". A commit that cannot take a trailer any more (it landed before this rule, or with a
  mistyped value) is named local-only in `.sync/vti-sync.json` (`localOnlyCommits`)
  instead, as is a merge from another line that is not to be proposed. A valid trailer
  on the commit itself wins; the list wins over its PR merge's trailer. A key that names
  no single commit on `release/tessero`'s history stops the job.
- **Origin record.** A synced commit in VTI Keyring carries git's own
  `(cherry picked from commit <sha>)` line, written by `cherry-pick -x`; that is the
  origin record and the job's baseline (§3.4). A hand-ported commit carries
  `Tessero-Origin-RevId: <sha>` instead. The return direction uses
  `VTI-Origin-RevId: <sha>`.
- **Sign-off identity.** On every commit the sign-off email equals the author email.
  Each repository's commits use that organisation's address.

**What goes to VTI Keyring:** anything useful to others in the ecosystem: protocol,
VRC, TSP, Trust Tasks, agent and mediator fixes, tests and tooling. **What stays
here:** brand, store identity, Tessero endpoints and services, legal text, and
product-only screens.

### 3.4 Nightly job

`scripts/sync/vti-sync.mjs`, run by a scheduled workflow in this repository once a
night. **Assumption (A1):** it writes with a GitHub App token scoped to `contents`
and `pull_requests` on `OpenVTC/openvti-keyring` only. It has three modes:

- `audit` (read-only): lists every commit on `release/tessero` since the baseline that
  touches shared paths, and says for each whether it is in VTI `main`, in the open
  sync PR, or listed as skipped. Exit status is non-zero if a commit older than 48
  hours is in none of them.
- `dry-run` (read-only): does everything below against a scratch clone of VTI
  `main` and pushes nothing.
- `run`: does everything below and opens the PR.

Steps:

1. Read and validate both path lists from `release/tessero` HEAD.
2. Baseline: the newest commit on VTI `main` whose `(cherry picked from commit
   <sha>)` line names an ancestor of `release/tessero`; that `<sha>` is the
   baseline. The last merged sync PR's `Baseline after merge:` line is read too.
   After a squash merge, which loses the lines, it replaces them, and the squash is
   listed under "Needs decision". Otherwise the scan starts from the older of the
   two, so a commit one batch could not apply stays in scope. An explicit
   `--baseline` (the `VTI_SYNC_BASELINE` variable) is a floor: it starts the scan when
   nothing names a baseline, and starts it earlier when the newest origin line is
   newer; it never starts it later.
3. Walk `release/tessero`'s first-parent line from there to HEAD. A PR merge contributes
   the commits on its branch's first-parent line; a merge that only refreshes a PR
   branch is ignored; any other merge is not proposed and is listed under "Needs
   decision". Keep the commits that touch shared paths, oldest first. Drop commits
   tagged local-only, and commits already in VTI `main` by origin line or patch id.
4. Create a new dated branch `sync/tessero-YYYY-MM-DD` from VTI `main`. Never
   force-push, ever.
5. For each commit, `git cherry-pick -x -s`. The commit keeps its author and the
   author's sign-off; `-s` adds the committer's sign-off. **Assumption (A4):** dco2
   passes this. A commit that touches never-sync paths too (allowed before 7.3) is
   applied with only its shared paths, keeping its author, message and origin line
   (the paths on no shared list are put back and the commit amended), and is listed
   under **Ported**. A commit whose added lines hit the leak check, or that does not
   apply, is skipped, together with every later commit that touches one of its
   files, and listed under **Conflicts**. The job never resolves a conflict and never
   rewords a brand name.
6. Run the brand-leak check (§3.5) on the branch.
7. Open one **draft** PR and close the previous night's unmerged sync PR as
   superseded.

**Committer identity.** The App's bot user (`<app-slug>[bot]` with its GitHub noreply
address) is the committer, and never an author. **Assumption (A5):** VTI `main` needs
no commit signatures. A nightly with nothing new opens nothing.

The PR body has five sections: **Included** (commits, authors, original PR links),
**Conflicts** (commits not applied, and why), **Ported** (commits applied in part, or
hand-adapted by a maintainer on the branch), **Skipped** (`tessero-only`, with
reasons) and **Needs decision** (untagged). Its last line is `Baseline after merge:
<sha>`: the parent of the oldest commit still owed, or HEAD when none is. Owed are the
commits not applied, those with an unknown `Upstream-Status:` value, and merges from another
line; each stays owed until it is applied, ported by hand, or named in `localOnlyCommits`.
An owed commit that each night's open sync PR lists reads as accounted for in the audit, so
it is visible in every PR until someone resolves it. A maintainer who is not the batch's main author marks it ready, reviews it,
and merges it **with a merge commit**. The return leg is a merge commit into
`release/tessero`, as `docs/UPSTREAM_SYNC.md` says.

### 3.5 Brand-leak check

One denylist of both brands' vocabulary: Tessero names, `tessero.network`, Tessero
bundle and store ids, the Tessero palette's hex values and hosts; and the OpenVTI
names, `org.openvti.keyring` and `openvti://`. It runs over shared paths in **both**
repositories, so neither brand ends up in shared code, in two modes:

- **Added lines:** only lines a PR adds on shared paths. Report-only from 7.1,
  required on every PR to VTI `main` from 7.3. This is the check that blocks a leak.
- **Whole files:** every shared file. Report-only until 7.4, because about 1,000
  shared files carry a brand until then (§2); required from 7.4.

A hit names the file, line and denylist entry.

### 3.6 Review

On VTI `main`: no self-approval; approval of the most recent push; stale approvals
dismissed on a new push; CODEOWNERS for `.sync/`, `brand/` and workflows; a review by
an AI tool does not count as a review. Both current maintainers also work on Tessero
Keyring, so the norm of a reviewer from a second organisation cannot be met yet: each
sync PR states that, and adding a maintainer from outside Tessero is a goal (§7.4).

A nightly sync PR's required checks are those of any PR to VTI `main`: the DCO check
(organisation ruleset), and from 7.3 the added-lines leak check. VTI Keyring's own CI
workflows run on it as on any PR, and the job's `audit` result is posted as an
informational check.

## 4. Constraints (cited)

Sources are listed with each finding in the
[2026-12-15 companion](./vti-keyring-sync-plan/2026-12-15-al.md).

- Git runs a per-path merge driver only when both sides changed the path; a one-sided
  change is taken whole (gitattributes documentation; git mailing list).
- The DCO app matches a `Signed-off-by` against the commit author's name and email,
  skips merge commits, and allows remediation commits only when `.github/dco.yml`
  enables them (dcoapp, CNCF DCO2).
- GitHub's API returns at most 65,536 characters of a commit message, so a sign-off
  beyond that is invisible to the DCO app (measured on OpenVTC #4, 2026-12-16; see
  the [2026-12-16 companion](./vti-keyring-sync-plan/2026-12-16-al.md)).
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
**Assumption (A2)** covers the case where this is not agreed.

### 5.2 Brand out of shared files, not merge rules

Rejected: `.gitattributes merge=ours` on brand-bearing files. It is not built in, its
driver lives in each clone's config, and it does not run on a one-sided change, which
is exactly the leak case.

### 5.3 A small script now, Copybara later

Proposed: a Node script and a scheduled workflow, keeping Copybara-compatible data
(plain path lists, an origin line per commit). Copybara fits this job (path globs,
draft-PR destination, author keeping, an origin label) but needs Java 21, publishes
weekly snapshots without compatibility promises, and cannot make the sync clean
while ~1,000 shared files carry a brand. Reconsider after 7.4.

### 5.4 OpenVTC #4 and the DCO ruleset

Decided (Decisions made): remediation commits, enabled in VTI Keyring's
`.github/dco.yml`. The alternative was to squash #4 into one commit signed off by
the person who lands it and push its history to a named branch such as
`history/agent-connect`. Rejected: a ruleset bypass, and rewriting the commits.

### 5.5 Nightly commits keep their authors

Proposed: per-commit `cherry-pick -x -s` and a merge-commit merge (decision 2).
Rejected: one squash commit per batch. Its author would be a bot, which cannot carry
the contributors' sign-offs, so it would need a bot entry in VTI's `.github/dco.yml`
or a human to sign it off; GitHub's squash also drops per-commit lines, so the
baseline would need a separate record. Also rejected: a `.sync/last-synced` file
written by the job, which would need a bot-authored commit in every PR.

## 6. UX: screens, states, copy, accessibility

Not applicable: no screen changes. The brand pack moves existing words and colours;
each app looks the same afterwards (screenshot check in 7.4).

## 7. Steps and acceptance criteria

### 7.0 Tiers, lanes and order

| Tier | Exit criterion | Demo or test |
|---|---|---|
| P0 | One contribution is routed by hand from this repository to VTI Keyring under the rules, with no brand leak | #32 merged in VTI Keyring; the added-lines leak check reports clean on it |
| P1 | A nightly draft PR proposes every untagged and `candidate` shared commit, with no new leak | `vti-sync.mjs audit` passes on three consecutive nights, and the added-lines leak check is green on each nightly PR |
| P2 | Shared paths are identical in both repositories, and the nightly PRs stop conflicting | Drift check reports no difference on shared paths at both tips; the whole-files leak check is green in both |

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
| 2 of 4 | 7.2 | P1 | release/tessero | PR 1; decisions 1 and 2 |
| 3 of 4 | 7.3 | P1 | release/tessero | PR 2 |
| 4 of 4 | 7.4 | P2 | release/tessero | PR 1, PR 3 |

### 7.1 Rules, path lists, leak check and the #32 pilot (P0)

**Owner:** Tessero Keyring maintainer

- Add `.sync/shared-paths.txt` and `.sync/never-sync.txt` (§3.2) and a validator that
  fails on a malformed or unmatched entry.
- Add the brand-leak check (§3.5), both modes, as a script with tests, and run it in
  report-only mode on PRs here and in VTI Keyring.
- Document the `Upstream-Status:` trailer and its order (this plan's §3.3) in
  `docs/UPSTREAM_SYNC.md`. **Assumption (A6):** #27 has merged; otherwise in
  `docs/DEVELOPMENT.md`.
- Measure divergence: replace both product names with a placeholder in a scratch
  copy, diff the shared paths between `release/tessero` and VTI `main`, and record
  the file count in a companion.
- Pilot: once #32 merges here, cherry-pick it with `-x -s` onto a branch from VTI
  `main`, keeping its author. Two of its files exist only on VTI `feat/agent-connect`
  (§1), so the pilot waits for OpenVTC #4 to merge; until then it targets
  `feat/agent-connect` instead. Open a PR, have the added-lines leak check report
  clean, and have a maintainer who is not its author approve and merge it.

**Acceptance:** the path lists validate; the leak check has tests for both brands and
both modes; #32 is merged in VTI Keyring with its author and sign-offs intact; the
divergence count is recorded.

### 7.2 Nightly job (P1)

**Owner:** Tessero Keyring maintainer

Build §3.4 as `scripts/sync/vti-sync.mjs` with tests, runnable on demand first and
then on a schedule. **Assumption (A1):** a GitHub App installation on VTI Keyring
limited to `contents` and `pull_requests`.

**Acceptance:**

- `dry-run` lists the exact commits since the baseline; `run` opens one draft PR with
  the five sections and the `Baseline after merge:` line; a run with nothing new
  opens nothing; a run never force-pushes and never merges.
- Every commit in a sync PR keeps its author and the author's sign-off, the bot
  appears only as committer, and the DCO check passes on the PR without a
  remediation commit or a `dco.yml` change.
- After a sync PR is merged with a merge commit, the next run finds the new
  baseline from the `-x` lines; after a squash merge, it falls back to the PR body
  and lists the squash under "Needs decision".
- `dry-run` and `audit` run on their own nightly schedule against a scratch clone of
  VTI `main`. A red result is reported on the workflow run and in the next sync PR,
  and never blocks a merge.

### 7.3 Required checks and review rules (P1)

**Owner:** Tessero Keyring maintainer

Make the added-lines leak check required on VTI `main`. Enforce the one-concern rule
and the `Upstream-Status:` trailer in this repository's commit checks. Turn on §3.6's
review settings in VTI Keyring.

**Acceptance:** a PR to VTI `main` that adds a Tessero host fails, and one that only
edits a line next to an existing brand name passes; a commit here that touches both
`brand/` and `app/src/` fails; a commit whose `Upstream-Status:` follows its
`Signed-off-by:` fails; the P1 exit (§7.0) holds under these rules.

### 7.4 Brand packs (P2)

**Owner:** Maintainers of both repositories

Add the app-name accessor and the brand-pack loader in shared code. **Assumption
(A3):** move strings, colours, endpoints, legal text and brand screens into
`brand/openvti/` in VTI Keyring first, so the community repository defines the seam.
Then merge that into this repository, where `brand/tessero/` restores Tessero
Keyring. Add the drift check, and make the whole-files leak check required.

**Acceptance:** the whole-files leak check passes on both tips; the drift check
reports no difference on shared paths (everything in `.sync/shared-paths.txt` minus
`.sync/never-sync.txt`); both apps look the same as before, by screenshot comparison
on the onboarding, home, settings and legal screens; the integration legs in §8 pass
in each repository before its 7.4 PR merges.

## 8. Testing

| Claim | Tier | Command or workflow | Negative cases | When |
|---|---|---|---|---|
| Path lists are well formed | unit | `node --test scripts/sync/` | malformed glob, glob matching no file, a path in both lists | every PR here |
| Leak check finds both brands | unit | `node --test scripts/sync/` | one hit per denylist category, per brand; a clean file; an edit next to an existing brand name (added-lines mode passes) | every PR here |
| Job picks the right commits | unit | `node --test scripts/sync/` | `tessero-only` commit, commit already in VTI by patch id, mixed commit, conflicting commit and its dependants, empty run, squash-merged previous PR | every PR here |
| Job works against the real VTI `main` | nightly integration | scheduled `vti-sync.mjs dry-run` and `audit` against a scratch clone | baseline not found; VTI `main` moved since the last run | nightly, report-only |
| Sync PRs pass DCO and carry no new leak | VTI Keyring CI | DCO app; added-lines leak check | a commit whose sign-off differs from its author | every sync PR |
| The brand move changes nothing visible | by hand, then pre-release | screenshots of the four screens in 7.4, before and after | a screen showing the other brand's name or colour | in each 7.4 PR; then once in the pre-release gate before the next store build |
| The brand move keeps endpoints and hosts working | nightly and pre-release integration | `framework-vti-conformance.yml`; the Farm legs of `gate-ci.yml` and `gate-smoke.yml` | a default endpoint or link host lost in the move | before each 7.4 PR merges; then the usual nightly and gate runs |

Only phones prove push delivery and universal links for each brand; the gate's
device legs cover those after 7.4 as they do today.

## 9. Security, privacy, migration and rollout

- The App token can write only contents and pull requests in one repository; it
  cannot merge, because branch protection requires a review.
- The bot is never an author and never signs off for anyone else (§3.4).
- The brand pack holds secret **names** only. Values stay in each repository's CI
  secrets.
- The leak check also covers endpoints and hosts, so a Tessero service address
  cannot reach the community repository by accident.
- Rollout follows the tiers: report-only checks first, then required. Rollback is
  turning the schedule off; nothing the job does changes VTI `main` without a
  maintainer's merge.

## 10. Upstream asks and blocked on whom

| Ask | Id | Blocks (step, tier) | Fallback meanwhile |
|---|---|---|---|

The table is empty: this plan asks nothing of the VTI stack.

Blocked on people:

- Decisions 1 and 2 (Overview), which the maintainers decide; they block 7.2.
- A GitHub App installation on VTI Keyring, which needs an organisation admin; it
  blocks 7.2's scheduled `run` (A1, fallback: a maintainer runs it on demand).
- OpenVTC #4 merging, for the 7.1 pilot to target VTI `main` (fallback: target
  `feat/agent-connect`).
- #27 merging, for `docs/UPSTREAM_SYNC.md` (A6).

## 11. Open questions

- Should berkmancenter/keyring-wallet take shared code from VTI Keyring too, once
  7.4 is done, instead of only feeding this repository? Owner: Alberto Leon.

## 12. Reviews

| Rev | Companion |
|---|---|
| 1 | [2026-12-15 — research: how branded forks stay in sync](./vti-keyring-sync-plan/2026-12-15-al.md) |
| 2 | [2026-12-16 — answers to Brendan Miller's review of revision 1](./vti-keyring-sync-plan/2026-12-16-al.md) |
| 2 | [2026-12-16 — step 7.1 built: the path lists, the leak check, and the divergence count](./vti-keyring-sync-plan/2026-12-16-al-2.md) |
| 2 | [2026-12-17 — step 7.2 built: the sync job, the first catch-up against VTI `main`, and the brand-pack sort for 7.4](./vti-keyring-sync-plan/2026-12-17-al.md) |
