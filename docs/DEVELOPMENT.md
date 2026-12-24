# How development works

The path a change takes, from an idea to testers' phones, for people and agents
alike. Each step links to the document that owns its rules; this page only puts
them in order.

**When this applies.** This workflow is in effect since the one-codebase fold
([`plans/single-codebase-plan.md`](./plans/single-codebase-plan.md)) landed on
`main` on 2026-11-22, folding `keyring-bifold` into this repository at
`bifold/`. There are no paired PRs and no submodule pin.

**Version 1.** This is a first version. We measure it as we use it and cut any
step that costs more than it catches; see
[Measuring this workflow](#measuring-this-workflow).

```mermaid
flowchart TD
    idea[Idea or request] --> hot{Hot fix, quick fix<br/>or small ask?}
    hot -- yes --> hotpr[One PR against the branch it fixes<br/>no plan, no stack; ships by OTA]
    hot -- no --> plan[Feature: a plan in docs/plans/<br/>precision section first, then Overview]
    plan --> review1[Plan review<br/>dated companion records findings]
    review1 --> stack[Feature branch from main<br/>stacked PRs into it, one per plan step]
    stack --> local[Before each PR: lint, prettier, typecheck,<br/>tests related to the change, native build if native changed]
    local --> ci[CI on every PR, stacked ones too]
    hotpr --> ci
    ci --> review2[Code review]
    review2 --> merge[Steps merge into the feature branch in order;<br/>the feature branch merges into main once]
    merge --> done[Feature merged: plan status updated,<br/>deviations in a dated companion]
    merge --> release[Release: OTA for JS-only changes,<br/>Friday store build for native ones]
```

*Every change goes through CI and review; hot fixes, quick fixes and small asks
skip the plan and the stack.*

## 1. Idea → plan

**A plan is a feature.** Every feature starts as a plan in
[`plans/`](./plans/), and the plan is implemented as one feature branch. Read
[`plans/CLAUDE.md`](./plans/CLAUDE.md) first: it sets the two-part structure
(a human Overview, then a numbered precision section, each opened by a marker
and a banner; the precision section is authoritative), the order of work, the
completeness checklist, and the Mermaid and mockup conventions (mockups are
generated from the app's theme by `scripts/plans/mockup-kit`, and reviewed as
the committed contact sheet, `mockups/sheet.png`, which `kit.ts sheet`
regenerates after any mockup or theme change). Start from
[`plans/PLAN_TEMPLATE.md`](./plans/PLAN_TEMPLATE.md). The Overview is written
with the `technical-plan-humanizer` skill
([`../.claude/skills/technical-plan-humanizer/SKILL.md`](../.claude/skills/technical-plan-humanizer/SKILL.md))
only after the precision section has been checked. How plans are proposed and
agreed is in [`plans/README.md`](./plans/README.md).

Before opening the PR, run the structure checker on the plan:
`node --experimental-strip-types scripts/plans/check-plans.ts` (Node 22.6+, or
`bun scripts/plans/check-plans.ts`). It checks plans already in the two-part
format and skips legacy ones; rules in [`plans/CLAUDE.md`](./plans/CLAUDE.md),
"Checking a plan's structure". The Plan structure workflow runs it on PRs that
touch `docs/plans/`. The PR that adds or substantively changes a plan links the
dated companion recording its completeness and correctness check.

Hot fixes, quick fixes and small asks from testers through the Tessero Keyring feedback
channel do not need a plan; see [Hot fixes and quick fixes](#hot-fixes-and-quick-fixes).

## 2. Plan → stacked PRs

A plan is implemented on a **feature branch** cut from `main`
(`feat/<plan-name>`). Each step of the plan is one PR, stacked in the plan's
order, and each major phase (a group of steps the plan names as a phase: a slice of
flows a person can try, screens and logic together) is a PR stacked on top of the previous phase's work so it can be reviewed on its
own. Open the stacked PRs as you go, each when its phase is finished, not all at the
end of the development work. The first step's PR targets the feature branch, and each later one is
based on the previous step's branch. Each links the plan section it implements
and its place in the stack. Steps merge into the feature branch in order, and
when the last one has merged, the feature branch merges into `main` once, as
one reviewed PR. Before opening each PR, lint, format and typecheck must pass
locally, along with the tests related to the files it changes (not the whole
suite) and a native build if it touches native code; if they fail, the PR is
not opened. CI runs the broad checks. (A PR that changes only plans and their assets is
exempt from the app checks and runs the plan checker instead; see
[`plans/CLAUDE.md`](./plans/CLAUDE.md), "A plan-only PR runs no app tests
locally".) The PR template
([`../.github/pull_request_template.md`](../.github/pull_request_template.md))
carries the stack fields (`Stack: n of m. Base: <branch> (#N), at <sha8>`, the
plan section) and that checklist. Code Quality and Commit Requirements run on
every PR in the stack, not only on the one into `main`. Rules, the PR description format, and how to rebase and
retarget when a lower PR merges: [`plans/CLAUDE.md`](./plans/CLAUDE.md),
"Implementing a plan: stacked PRs".

Heavy local runs (whole suites, native builds) follow the rules of the machine
they run on; on a shared machine, run one heavy suite at a time with few
workers, and prefer CI for anything broad.

When the feature branch has merged into `main`, the plan is done only once its
status line says so and a dated companion records any deviations from it
([`plans/CLAUDE.md`](./plans/CLAUDE.md), "When the plan is done").

## 3. Commits

Conventional commits, cryptographically signed, with a `Signed-off-by:`
trailer. Owned by the root [`../CLAUDE.md`](../CLAUDE.md), "Commit
conventions". `bifold/` is part of this repository, so a change to
`bifold/packages/*` goes in the same PR as the rest of the change; there is no
paired PR and no pin to bump.

### Upstream status

Shared code is contributed to VTI Keyring, as the sync plan describes
([`plans/tessero/vti-keyring-sync-plan.md`](./plans/tessero/vti-keyring-sync-plan.md), §3.3).
Every commit that lands on this repository's release branch and touches a
shared path (`.sync/shared-paths.txt` minus `.sync/never-sync.txt`) carries an
`Upstream-Status:` trailer. For a squash-merged PR, it goes in the squash
message. The value is one of:

| Value | Means |
|---|---|
| `candidate` | The default: the nightly sync proposes it. |
| `posted <VTI PR URL>` | It is already up as that VTI Keyring PR. |
| `ported-from <VTI sha>` | It came from VTI Keyring and goes back by merge. |
| `tessero-only: <reason>` | It stays here, for the reason given. |

The trailers go in this order, with `Signed-off-by:` as the last line, since
commitlint rejects anything after it:

```
fix(agents): read the agent's version over the mediator

Upstream-Status: candidate
Co-authored-by: A Person <a.person@example.org>
Signed-off-by: Your Name <you@example.org>
```

A commit with no `Upstream-Status:` is listed in the nightly sync PR under
"Needs decision". One concern per commit: a commit does not touch both a shared
path and a never-sync path. `node scripts/sync/check-paths.mjs` validates the
path lists, and `node scripts/sync/brand-leak.mjs added --base <branch>` reports
any brand word a branch adds on a shared path. Both run on every PR, and the leak
check only reports for now. This section moves to `docs/UPSTREAM_SYNC.md` once
that file exists.

## 4. CI

What runs on a PR, on `main`, on a schedule and by hand, and which checks are
required: [`TESTING.md`](./TESTING.md) (the required-check list and runtimes
are in its "Volatile facts" section, with the commands to re-check them). The test tiers and their local
commands are there too.

## 5. Review

Agents review each PR in the stack in order, and check its unit tests. A person
also reads every PR that crosses a security boundary (grants, revoke, keys,
signing, the purpose a request carries), and the feature branch's PR into
`main`. See [How a change is tested, and where people come in](#how-a-change-is-tested-and-where-people-come-in).

## 6. Merge and release

Merge the stack into the feature branch bottom-up, then the feature branch into
`main` once (see step 2). From `main`, a change reaches testers through OTA
updates (JS-only changes, as `scripts/release/tier.mjs` grades them), the
weekly Friday store build (anything it grades `store`), and the release gate:

- [`plans/release-flow-plan.md`](./plans/release-flow-plan.md): branches,
  `staging`, tags, delivery channels.
- [`RELEASE_GATE.md`](./RELEASE_GATE.md) and
  [`../e2e/gate/README.md`](../e2e/gate/README.md): the per-change smoke and the
  full gate on frozen heads.
- [`TESTING.md`](./TESTING.md): post-release smoke and the OTA brake.

## How a change is tested, and where people come in

We use a scoped, multilevel testing and validation strategy built on extensive
unit and integration tests. Individual PRs are reviewed by agents, their unit
tests are checked, and they are merged into feature branches, sometimes without
a full integration run, in the interest of speed. Nightly and pre-release
integration runs catch and address cross-cutting issues. People test at the
level of major feature groups and releases.

People review and test at these points in the path above; what each involves,
who does it and where it is recorded is in [`TESTING.md`](./TESTING.md), "The
regime, and where people review and test":

1. **Plan sign-off (step 1),** before the build: the plan's stories, flows and
   mockups, read by the maintainers and, where possible, one outside reader.
2. **Security-boundary PRs (step 5):** read by a person, not by agents alone.
3. **Nightly triage,** every working day, of the nightly results. A plan's
   feature branch is added to the nightly run before its build starts; the
   nightly covers `main` only until the maintainers set that up, and each plan
   records the setup as an item with an owner.
4. **Flow tryouts,** each time a flow becomes usable, on an emulator, simulator
   or real device. They block nothing.
5. **Upstream check,** weekly while a plan is built, of upstream `main` for the
   specs and services the plan relies on.
6. **Joint runs** with other parties, when their service or client takes part.
7. **The release gate,** once per plan: the exit demonstration on real devices,
   UAT from a script with one check per user story, the person review of every
   product area and the "fix before release" bar. Real devices are not required
   before it.

A plan ends with a freeze, after which only fixes land in its feature branch,
and then the release candidate and the release gate on it (step 6). A plan has
no intermediate releases, so there is no guaranteed releasable point before the
gate. Each plan
names its own checkpoints and UAT script in its §8
([`plans/CLAUDE.md`](./plans/CLAUDE.md), "The test plan").

## Building a plan with agents in parallel

A plan with an implementation graph is built by several agents at once, and
reviewed by people by area of the app, not PR by PR. The rules are in
[`plans/CLAUDE.md`](./plans/CLAUDE.md), "Building in parallel", and the test
layers in [`TESTING.md`](./TESTING.md), "Layered testing for parallel agent
builds". In short:

1. **Questions are settled when the plan is written.** A plan passes its planning
   gate before any of its work is ready to start.
2. **The graph says what is ready.** Work is taken from a shared backlog, in
   the order that lets a person try each flow soonest; a step that waits only on an agreed contract can start
   before the code behind it merges. Each maintainer keeps only as many steps in
   flight as they can read the evidence for.
3. **Each agent works in its own clone or worktree,** with its own ports,
   environment, lab stack and emulator, so agents never share a device or a
   server.
4. **Agents assume and continue.** A question nobody could have seen at plan time
   gets an assumption, a log entry and more work, not a stop. Only a security
   boundary, a public interface or an irreversible action blocks.
5. **Evidence travels with the PR:** what ran, its result and, for UI, the
   screenshots beside the mocks. An agent reviews every PR; a person reads
   security-boundary PRs before they merge and everything else by review area. A PR
   still red after two CI rounds goes to a person.

## Hot fixes and quick fixes

A **hot fix** (something broken for testers) and a **quick fix** (a small fix,
or a small ask from a tester through the Tessero Keyring feedback channel) need no plan
and no stack: one PR against the branch it fixes.

- **They ship over the air** when `scripts/release/tier.mjs` grades them `ota`
  or `ota-strict`. One it grades `store` (native code, migrations) waits for
  the next Friday store build.
- **They are exempt from heavy testing.** Write the minimal tests that prove the
  fix, with a control that fails without it, and run only those plus the checks
  `main` requires. No full local suite, no release gate run.
- They still need green required CI, review and the commit rules.

## Measuring this workflow

This is version 1. Now that the fold has landed, and again after the first few
features have gone through it, we check:

- how long a stacked PR takes from opening to green, locally and in CI;
- which checks have caught real problems and which have only cost time;
- whether per-PR lint, build and test is still slow now that there is no
  submodule to install and build (the submodule was most of that cost before).

A check that has caught nothing and costs real time is cut or narrowed, and
this page and [`TESTING.md`](./TESTING.md) are updated in the same change.
