# Agent control room — a shared board and controls for building plans with agents

**Status:** Draft. Planning gate passed; nothing built.
<!-- plan-format: tiers -->
**Scope:** A working tool for the maintainers: a live board of every plan being built, agents on each developer's machine that pick up and finish plan steps by themselves under the process of [`../DEVELOPMENT.md`](../DEVELOPMENT.md) and [`../TESTING.md`](../TESTING.md), and the controls, alerts and review queue a person needs to steer them.
**Companions:** [`agent-control-room-plan/`](./agent-control-room-plan/) — review index in §12
**Parent / related:** none (a tool, not part of a product plan). It drives the build of plans written to [`CLAUDE.md`](./CLAUDE.md), "Building in parallel". Related: [`agent-connect-plan.md`](./agent-connect-plan.md) (the agent VDC Keyring already issues), [`openvtc-rooms-plan.md`](./openvtc-rooms-plan.md) (Keyring as a data room member).

## Overview
<!-- plan-part: human -->

> **Human part: for people deciding and reviewing.** What this is, what a person
> sees, how we'll know it works, and what is needed from whom. It adds nothing: the
> numbered precision part below is authoritative, and if the two disagree, the
> precision part wins and this part is the bug.

The control room is a working tool for building our plans faster without dropping any of the checks our process asks for. Each developer runs a small program on their own machine that starts their agents, each in a sandbox with no keys or passwords of its own that can read only its own job's files and the tools it needs; the agents pick up the next ready step of a plan and build it, the program checks and signs their work as the developer's and pushes it, another agent reviews it, and the tool merges it into the plan's feature branch, never anywhere else. A board on the desk and on the phone shows every plan, who and whose agent is on which step and what it is doing right now, and whether each tier will make its deadline. People pause, stop or move agents with one tap, and are told at once when something needs them, in three kinds: urgent now, a queue to clear later, and a queue that is starting to make a tier late, which turns urgent. Each urgent item has one person who has taken it, so nobody does it twice (this plan's §1, §3.1, §3.14).

**Who this is for** (§1.1)

- maintainer: one of the people who sign off plans, read security-boundary changes, approve review packets, set deadlines and own releases; they want plans finished on time without losing the checks
- developer: anyone on a plan's roster who runs agents on their own machine; they want their agents busy on the right work, within their machine's and account's limits, and to know at once when something needs them
- Stories: 10 in P0, 29 in P1, 10 in P2, 3 in P3.

```mermaid
flowchart LR
    a["Opens the board:<br/>'Plans', 'Now'"] --> b["Sees each agent:<br/>'Writing unit tests'"]
    b --> c{"Something<br/>needs me?"}
    c -- "urgent" --> d["Push or Signal:<br/>opens the item"]
    c -- "can wait" --> e["'Review queue'"]
    d --> f["One tap:<br/>'I'll take it', 'Accept assumption',<br/>'Pause…', 'Stop and hold'"]
    e --> f
    f --> g["Passkey,<br/>then the agents act"]
    b --> h["'Set deadlines'<br/>with a reason"]
```
*A person's day with the tool: catch up, watch, get told, act with one signed tap. Deadlines feed the forecast that decides what turns urgent (§6.1).*

![Web board, desktop and phone, screens 1 to 20, each desktop screen with the wordmark Control room at the top of its rail: 1. 01-desktop-plans.svg, desktop, Plans: the three plans in urgency order with headlines, tier bars, deadlines, the forecast trend and who is needed; 2. 02-desktop-plan.svg, desktop, Example plan: tiers strip, graph with P1 open to its areas rooms, controls and board and shaped phase dots, velocity with the P1 burn-up, and agents agent-3, agent-5 and agent-9; 3. 03-desktop-now.svg, desktop, Now: Since you last looked, Urgent (yours and team), At risk, Waiting for you, and Agents with Mine / All; 4. 04-desktop-deadlines.svg, desktop, Deadlines: P1 moved once, P2 being set with its at-risk preview and Use likely date, and the history; 5. 05-desktop-review-queue.svg, desktop, the review queue sorted by slack with cost per day and read time, Start reviewing, and Take in with each branch's size, commits, checks and push age; 6. 06-desktop-people-room.svg, desktop, the people room: Control room posts with the system badge, agent-3's ask with its agent badge, and Ben's reply; 7. 07-phone-now.svg, phone, Now with the 7.6 card, its recommendation and Accept assumption first; 8. 08-phone-pause-all.svg, phone, Pause: the scoped sheet (My agents, This plan, Everyone's), and in a dashed inset (a mockup note, not on the screen) the progress chip that follows; 9. 09-phone-agent.svg, phone, Stop agent-7: hold or free the step, with what is unpushed; 10. 10-phone-not-live.svg, phone, not live: the control room isn't answering, data as of 09:31, request buttons off; 11. 11-desktop-sign-in.svg, desktop, the Control room wordmark, Sign in with GitHub, and the not-on-roster refusal; 12. 12-desktop-first-run.svg, desktop, first run for Cara: Get set up with its four items and commands; 13. 13-desktop-step-drawer.svg, desktop, the step drawer for 7.8: its timeline and the merge gate's reason; 14. 14-desktop-why-at-risk.svg, desktop, why P0 of Another example plan is at risk: critical chain, waiting share, levers; 15. 15-desktop-review-session.svg, desktop, the review session at PR #57 with Read on GitHub first, its other actions and keys; 16. 16-desktop-notifications.svg, desktop, notification settings: channels per class, quiet hours, digest; 17. 17-desktop-reassign.svg, desktop, Reassign 7.8: any free agent or a machine with its free slot, usage and preference; 18. 18-desktop-agents-runners.svg, desktop, all agents grouped by runner, and the runners with the capacity line; 19. 19-phone-more.svg, phone, More: Signed in as Ana (maintainer), then Runners, People room, Notifications, Sign out; 20. 20-phone-alert.svg, phone, the 7.6 alert expanded: context, Done and Next, links, history, and every action: Accept assumption, Hold step, Reassign, Hand to Ben, Open, the snoozes](./agent-control-room-plan/web-mockups/sheet.png)
*The web board on desktop and phone, with invented plans, people (Ana, Ben) and 2030 dates.* Screens: [01-desktop-plans](./agent-control-room-plan/web-mockups/01-desktop-plans.svg) · [02-desktop-plan](./agent-control-room-plan/web-mockups/02-desktop-plan.svg) · [03-desktop-now](./agent-control-room-plan/web-mockups/03-desktop-now.svg) · [04-desktop-deadlines](./agent-control-room-plan/web-mockups/04-desktop-deadlines.svg) · [05-desktop-review-queue](./agent-control-room-plan/web-mockups/05-desktop-review-queue.svg) · [06-desktop-people-room](./agent-control-room-plan/web-mockups/06-desktop-people-room.svg) · [07-phone-now](./agent-control-room-plan/web-mockups/07-phone-now.svg) · [08-phone-pause-all](./agent-control-room-plan/web-mockups/08-phone-pause-all.svg) · [09-phone-agent](./agent-control-room-plan/web-mockups/09-phone-agent.svg) · [10-phone-not-live](./agent-control-room-plan/web-mockups/10-phone-not-live.svg) · [11-desktop-sign-in](./agent-control-room-plan/web-mockups/11-desktop-sign-in.svg) · [12-desktop-first-run](./agent-control-room-plan/web-mockups/12-desktop-first-run.svg) · [13-desktop-step-drawer](./agent-control-room-plan/web-mockups/13-desktop-step-drawer.svg) · [14-desktop-why-at-risk](./agent-control-room-plan/web-mockups/14-desktop-why-at-risk.svg) · [15-desktop-review-session](./agent-control-room-plan/web-mockups/15-desktop-review-session.svg) · [16-desktop-notifications](./agent-control-room-plan/web-mockups/16-desktop-notifications.svg) · [17-desktop-reassign](./agent-control-room-plan/web-mockups/17-desktop-reassign.svg) · [18-desktop-agents-runners](./agent-control-room-plan/web-mockups/18-desktop-agents-runners.svg) · [19-phone-more](./agent-control-room-plan/web-mockups/19-phone-more.svg) · [20-phone-alert](./agent-control-room-plan/web-mockups/20-phone-alert.svg).

![Keyring screens 1 to 12: 1. 01-developer-switch.svg, the Control room switch in Developer options; 2. 02-control-room.svg, what needs you first, each with its action, See all 5, one line for the team's items, then the plans and Pause…; 3. 03-plan.svg, a plan's tiers (P0 built) and its agents; 4. 04-agent-sheet.svg, agent-9's sheet: Resume, Stop, Reassign, and Revoke apart; 5. 05-pause-all.svg, Pause: which agents (mine, this plan, everyone's); 6. 06-needs-you.svg, needs you: urgent, at risk, waiting (PR #57 to read on GitHub, the decision batch to review, the packet), each with its action, and the team's line last; 7. 07-invite-agent.svg, inviting an agent: plan, steps, merging off with what that means, until; 8. 08-approve.svg, approving its limits; 9. 09-invite-expired.svg, invitation expired; 10. 10-cant-reach.svg, can't reach the control room, above the last status; 11. 11-not-on-roster.svg, not on a roster; 12. 12-decision-batch.svg, the decision batch: each decision with why, if wrong and Reject on GitHub, then Accept 4 decisions](./agent-control-room-plan/mockups/sheet.png)
*Keyring's control room screens behind the developer flag; screen 1 keeps the existing screen's own title, "Developer options" (this plan's §6.3).* Screens: [01-developer-switch](./agent-control-room-plan/mockups/01-developer-switch.svg) · [02-control-room](./agent-control-room-plan/mockups/02-control-room.svg) · [03-plan](./agent-control-room-plan/mockups/03-plan.svg) · [04-agent-sheet](./agent-control-room-plan/mockups/04-agent-sheet.svg) · [05-pause-all](./agent-control-room-plan/mockups/05-pause-all.svg) · [06-needs-you](./agent-control-room-plan/mockups/06-needs-you.svg) · [07-invite-agent](./agent-control-room-plan/mockups/07-invite-agent.svg) · [08-approve](./agent-control-room-plan/mockups/08-approve.svg) · [09-invite-expired](./agent-control-room-plan/mockups/09-invite-expired.svg) · [10-cant-reach](./agent-control-room-plan/mockups/10-cant-reach.svg) · [11-not-on-roster](./agent-control-room-plan/mockups/11-not-on-roster.svg) · [12-decision-batch](./agent-control-room-plan/mockups/12-decision-batch.svg).

**Walk through it.** Every screen §6.0 lists is drawn: the board's 20 above and Keyring's 12 below, with the one invented data set, so the screens agree. §6.1 walks each flow through them.

- Watch (Flow A): 1. a maintainer signs in with GitHub (web 11) and opens "Plans" (web 1), most urgent plan first, and a plan (web 2): the tiers, the folded graph, the agents and what each is doing, and when each last pushed; 2. a step opens its history (web 13); 3. a new developer sees "Get set up", a four-item checklist (web 12). When the board loses the service it says "The control room isn't answering since 09:31. Your runners keep working; nothing new starts.", keeps the last data, and turns only the action buttons off (web 10).
- Catch up and get told (Flow C): "Now" opens with "Since you last looked" (web 3); each urgent card names the item, says why it is urgent and puts the recommended action first, so an agent's question is answered with "Accept assumption" from the phone (web 7, web 20); "I'll take it" tells everyone else you have it. The "Review queue" (web 5) is sorted by slack and warns "Becomes urgent tomorrow 10:00" the day before an item turns red; "Start reviewing" walks it from the keyboard (web 15). "Why at risk" shows what would bring a tier back on track (web 14). "Notifications" sets channels and quiet hours (web 16).
- Steer (Flow B): 1. "Pause…" on the phone, choosing "My agents", "This plan" or "Everyone's" (web 8), confirmed with a passkey; 2. a chip counts "Pausing: 1 of 2 paused" until every agent has paused, and anyone whose agents were paused is told; 3. "Stop and hold the step" on one agent (web 9) halts it within 40 seconds whatever it does, shows what was not pushed, and keeps the step from going straight to another agent; "Reassign" shows each machine's free slots (web 17). A refused, expired or cancelled request says so and changes nothing.
- Deadlines (Flow D): "Set deadlines" (web 4) previews the status a new date gives, asks for a reason only when a date moves, and the history keeps every old date and the total slip.
- Keyring (Flows E, F): with the developer switch on (Keyring 1), "Control room" (Keyring 2) puts "Needs you" first with each item's action in the app, then the plans, and "Pause…" (Keyring 5); "Invite an agent" (Keyring 7, 8) gives a new agent a limited, revocable permission; an old code says "This invitation has expired." (Keyring 9) and no connection shows "Can't reach the control room." above the last status (Keyring 10).
- Ask (Flow I): from P2 an agent's question also appears in the people room with buttons (web 6), where agents and the service look different from people; a typed reply is information, only a button changes what the agent does (§6.1).

**What it claims, and what it does not.** It runs the process of our development and testing documents with less waiting; it changes none of their checks. **Agents never merge into a release branch or `main`, and a person merges each finished plan's feature branch.** Releases, store builds, messages to anyone outside the team, plan sign-off, security reads, tier demonstrations on real phones and UAT stay with people. Agents hold no credential: they cannot push, merge or sign; their work leaves only as a bundle file, and the developer's runner checks every commit, in its own clean copy of the repository and without running anything the agent wrote, before signing it with its own key and pushing it as the developer's. An agent cannot change the files that set up later agents, hooks or the package manager, and every change to those and to the other control paths (instructions, CI, the plan and its graph, the tool's own runner and gate) waits for a maintainer. Nothing an agent writes is pushed or posted until it has been scanned for secrets. Every agent starts from the instructions a maintainer accepted, so a builder's agent cannot steer its reviewer, and only commits signed by a runner that worked on a step, or by a maintainer, can merge. Chat is never a command: only a signed request from a person on the roster changes what an agent does. An agent saying "done" does not make a step done; a merged PR with green checks and another agent's review does. P0 is small on purpose: a read-only board signed in with GitHub, a finish date projected at the current pace, agents still started by hand, and the planning-gate investigator pass as the first job (§1, §3.2, §3.5, §3.9, §3.12, §7.0). §9 says plainly what is enforced, by what, and what is not.

**How it works underneath.**

```mermaid
flowchart LR
    r["runner on each<br/>developer's machine"] <--> ar["agent room<br/>(JSON objects)"]
    svc["control room service<br/>dispatcher · verifiers ·<br/>merge gate · forecast · alerts"] <--> ar
    svc <--> pr["people room"]
    svc <-->|"merge App:<br/>feature branches<br/>only"| gh["GitHub"]
    r -->|"checks, signs,<br/>pushes wip/* only"| gh
    r --> ag["agents in a sandbox<br/>(no credentials)"]
    board["board, Keyring,<br/>crctl"] <--> svc
    svc --> sig["Signal relay<br/>(urgent)"]
```
*Runners and the service meet in the agent room; agents hold nothing that can push, merge or sign; only the service holds the GitHub identity that merges, and GitHub's branch rules hold each identity to its branches whatever the tool does. The rooms start as a stand-in on the team's host and can move to data rooms on a VTC, where the host cannot read their contents (§3.1, §3.3, §3.10).*

**How we'll know it works**

| Claim | Proved by | Runs where | Status |
|---|---|---|---|
| The board shows every plan, agent and activity live, on desktop and phone | browser tests at desktop and phone widths (§8.1); the P0 watch demo | CI; desktop and two phones by hand | Planned |
| Only signed, fresh, allowed requests from people change agents | unit tests per role, proof kind, replay and expiry (§8.1) | CI | Planned |
| Stop works without the agent's cooperation | integration test with an agent that ignores signals (§8.1) | CI | Planned |
| Agents merge only into feature and WIP branches, only as merge commits | gate and runner-push tests; GitHub refusing both Apps outside their branches on a scratch repository (§8.1) | CI; by hand per ruleset change | Planned |
| Agents can read no credential, under the real launch flags and a developer's own login | sandbox test on each kind of developer machine (7.9) | developer machines, by hand per Claude Code upgrade | Partly run: seven runs and a security re-run on Linux under the exact launch flags; the read allow-list and macOS not yet (§3.7, §9) |
| Nothing an agent wrote runs outside its sandbox, and no agent changes what configures later agents | runner tests with a planted git hook, a plumbing commit of `.claude/settings.json`, a redirected `.git` with a filter, a replace ref and a changed `CLAUDE.md` before a review; gate tests on control paths and commit signers (7.9, 7.12, 7.13) | CI | Planned |
| The graph and the protected paths come only from the signed-off commit | service tests with a graph changed after sign-off (7.1, 7.12) | CI | Planned |
| Waiting that will make a tier late is flagged a day ahead and has one owner | escalation and ownership tests (7.15) | CI | Planned |
| "Done" comes from verifiers, not the agent | verifier tests (7.11) | CI | Planned |
| Limits hand work on without loss | integration test with a recorded usage-limit event (§8.1) | CI | Planned |
| Waiting that makes a tier late turns urgent and reaches a phone | escalation tests; the P1 drive demo with Signal, or web push until the relay's input is set up | CI; phones by hand | Planned |
| An invited agent's limits hold for claiming and merging, and revoke works | lab-stack tests and the P2 trust demo | lab stack; two phones by hand | Planned |
| Passkeys, web push and Keyring signing on real phones | tier exit demonstrations; browsers in CI use a virtual authenticator | physical phones, by hand | Not run |

**Where it stands:** a draft, nothing built, revised after a plan-quality review, a UX review, a sandbox spike, two security reviews and a final independent check (§12). The investigator's pass has run (2026-12-17) and its findings are applied (§11, companion finding 14); the Keyring maintainers decided its four owner questions (Decisions made, Rev 7) and the planning gate is passed. Setup items need a maintainer, a GitHub admin (the branch rules) and the Signal relay's owner (§8.4, §10, §11).

**Open decisions**

None. The four questions the planning gate held are decided; see Decisions made, Rev 7.

The Farm's answers are an ask with a fallback, not an open decision: the seven questions of §3.19 go to the Farm's operator, and the stand-in rooms stay the rooms until they are answered, so only 7.21 on the Farm waits (§10, §11).

**Decisions made**

| Decision | Who | When | Why |
|---|---|---|---|
| Merge commits, never squash, so each developer's signed commits survive | Keyring maintainers | Rev 1 (§12) | DCO sign-off and signatures must match their authors |
| Agents merge only into a plan's feature branch and WIP branches; a person merges the feature branch | Keyring maintainers | Rev 1 (§12) | the hard line, enforced by an own identity, branch rules and local rules |
| The plan does not depend on the CAMP plans' branch and may merge before it | Keyring maintainers | Rev 1 (§12) | the tool drives those plans, so it must not wait for them |
| The tool's code lives in a new private repository; only the Keyring screens live here | Keyring maintainers | Rev 1 (§12) | the tool is for the team, not part of Keyring |
| Agents merge non-security steps into a plan's feature branch without a person, after required checks and a separate agent's review; security-boundary steps wait for a maintainer | Keyring maintainers | Rev 2 (§12) | the speed the tool exists for, with the checks the process already trusts |
| Agents run isolated with no credential; the developer's runner checks, re-signs and pushes their commits; only the service holds the identity that merges | Keyring maintainers | Rev 2 (§12) | the hard line must hold against an agent that ignores its brief |
| A thin P0: GitHub sign-in, a projection at the current pace, no passkeys and no Trust Task mapping for requests | Keyring maintainers | Rev 2 (§12) | a usable board sooner; passkeys come with signed requests in P1 |
| Agents read only an allowed list of paths (the job's own folder and the tool chain), not everything outside a deny list | Keyring maintainers | Rev 4 (§12) | anything a deny list forgets could leak through a commit or a PR; per-machine tool-chain paths are the cost |
| A maintainer reviews every change to a control path, on every step, not only on `SEC` steps | Keyring maintainers | Rev 4 (§12) | those files configure every later agent, hook and check; such changes are small and rare |
| Agents reach no package registry; the runner installs before the agent starts, with lifecycle scripts off, and the agent builds offline | Keyring maintainers | Rev 4 (§12) | closes publishing to a registry as a way out; a dependency change costs a round trip through the runner |
| Each runner has its own commit-signing key, separate from every key that signs requests | Keyring maintainers | Rev 4 (§12) | a commit key can never pass as a request key; one more signing key on each GitHub account (what keeps a compromised runner from signing requests is Rev 5's key rule) |
| The service and the runners run only from maintainer-signed releases of the tool | Keyring maintainers | Rev 4 (§12) | an agent-merged change to the runner, the fence or the gate never runs before a maintainer has released it; the tool's own fixes roll out more slowly |
| A bundle file is the only way agent work leaves a job, and the usage-limit checkpoint runs inside the sandbox; each job has its own standalone repository, and outside the sandbox the runner's git reads no git configuration, attributes, filters, drivers, includes, credential helpers, text conversion, pager, editor, LFS or submodules of the agent's, and ignores replace objects | Keyring maintainers | Rev 5 (§12) | a shared clone let an agent hide a workflow change from the runner, and a redirected `.git` ran the agent's filter outside the sandbox; pushes are slightly slower |
| SSH request keys need a touch on a hardware key (confirm-on-use keys only if the open decision above says so), and every approval needs a passkey | Keyring maintainers | Rev 5 (§12) | a compromised runner runs as its developer and can reach their SSH agent; every person who sends requests from a terminal needs a security key |
| Every instruction file (`CLAUDE.md` and its imports, agent settings, memory) is restored from the feature branch before every job starts or resumes, and auto memory is off | Keyring maintainers | Rev 5 (this plan's §12) | a builder's agent cannot steer the agent that reviews or fixes its work; a PR that changes instructions is reviewed under the old ones |
| The merge gate merges only commits signed by a runner that worked on the step, or by a maintainer, and checks who pushed to each WIP branch | Keyring maintainers | Rev 5 (§12) | GitHub cannot hold a push token to one job's branch; take-in and a person's fix-up need a maintainer's signature |
| The tool's own code reaches its `main` by merging the tool's feature branch at each tier exit, with a maintainer-signed release tag; an exception to one merge per plan, for the tool's repository only | Keyring maintainers | Rev 7 (§12) | each tier runs on a signed release as soon as it exits (§3.1) |
| Unattended agents run only on each developer's own Claude login, on the developer's own machines in a place they control, never another person's login; the maintainers confirm before anyone outside them joins | Keyring maintainers | Rev 7 (§12) | fits the terms read in §4.3 and keeps usage with its owner |
| Request keys are hardware `sk-` keys only, with no confirm-on-use keys | Keyring maintainers | Rev 7 (§12) | the service can check a touch on every request, not a confirmation (§3.5) |
| The tool relies on GitHub's merge queue for this repository's feature branches | Keyring maintainers | Rev 7 (§12) | each merge is tested as it lands and stays a PR merge GitHub makes (§3.10) |

**Not doing:** no releases, no merges into release branches, no messages outside the team, no hosted product for other teams, no estimate of any agent's quality, no project tracking beyond plans with graphs; a demo with invented data and Keyring alerts with the app closed are P3 (§1, §7.0).

---

<!-- plan-part: precision -->

> **Precision part: for implementers and agents.** Complete, exact and normative:
> implement from this part. Sections are numbered, and a bare `§n` means this
> plan's section n.

## 1. Scope, non-goals and baseline

**What this is.** The control room is a tool the maintainers use to build plans faster while keeping every quality check of the process in [`../DEVELOPMENT.md`](../DEVELOPMENT.md), [`../TESTING.md`](../TESTING.md) and [`CLAUDE.md`](./CLAUDE.md), "Building in parallel". It has seven parts (this plan's §3.1):

1. the **control room service**, one per team: it reads each plan's implementation graph and GitHub, keeps the live state, hands out steps, checks what agents claim, merges into feature branches through its own restricted GitHub identity, forecasts each tier against its deadline and raises alerts;
2. two linked **rooms per plan**: a **people room** for notes and asks between people (and from an agent to a person and back), and an **agent room** of structured JSON objects that agents, runners and the service write and the board reads;
3. a **runner** on each developer's machine, under that developer's login, that watches the agent room, starts and stops that developer's agents and reports what they are doing;
4. **agent adapters**: Claude Code first, and a small open interface any other agent can implement;
5. the **board**, a web dashboard for desktop and phone;
6. **`crctl`**, a terminal command for the same reads and requests;
7. a **Control room** section in Keyring, behind a developer switch, for quick status and actions from the phone.

**Where the code lives.** Everything but the Keyring screens lives in a new private repository, `vti-agent-control-room`, in the Tessero GitHub organisation. The Keyring parts (§3.20, steps 7.22, 7.23, 7.24 and 7.26) are ordinary Keyring code in this repository, behind a developer switch that is off by default. This plan creates no repository and no GitHub App; creating them is a setup item for a maintainer (§8.4).

**Who uses it.** The Keyring maintainers, as alpha users, with their own agents and each other's. It may be shown as a demo later (P3, step 7.25). It is not part of the CAMP plan or the First Person Cooperative plan; it is used to build them, and any other plan in the tiers format.

**Non-goals and non-claims.**

- It does not change the process. It runs the process of [`../DEVELOPMENT.md`](../DEVELOPMENT.md) and [`../TESTING.md`](../TESTING.md) with less waiting; where it cannot run a check, the check is done as those documents say.
- It never merges into a release branch or `main`, never releases, never publishes, never sends anything to anyone outside the team, and never changes a security boundary without a person (§3.12).
- Chat text is never a command or an approval. Only a signed request from an authorised person changes what an agent does (§3.5).
- An agent's own report never marks a step done; verifiers do (§3.9).
- It holds no plan, code or test result of its own: git holds those, and the rooms hold live state only (§3.3).
- It is not a general project tracker: it knows the steps of plans that have an implementation graph, and the jobs the process defines (§3.11).
- It makes no claim about any agent's quality: it gives the process's own checks (CI, a separate reviewing agent, a person's read) the last word.
- It is not a hosted product for other teams. A demo with invented data is P3 (7.25).

**Baseline.** Keyring `9228f28ad` (`release/tessero`, 2026-12-16), with the plan rules, testing regime and graph tool of [`CLAUDE.md`](./CLAUDE.md) as brought in by this plan's first commit. Upstream read on 2026-12-16 with `gh` (every claim in this plan's §2.3 and §4 cites its commit): VTI `OpenVTC/verifiable-trust-infrastructure` main `30688fab` (latest release `vtc-service-v0.51.0`, highest VTA tag `vta-service-v0.104.0`); `trustoverip/dtgwg-trust-tasks-tf` main `153476a0`; `loyalagents/hcp-spec` main `622d6765` (2.0-draft-4); re-checked on 2026-12-17 at VTI main `2ea752cb` (vtc-service 0.53.0, vta-service 0.106.0) and trust-tasks-tf main `221112ab`, with no change to a cited fact (this plan's §2.3); `OpenVTC/vta-agent-memory` main `c51ae4e6`; `trustoverip/dtgwg-cred-spec` at `3fbaeb6` as pinned for Keyring's agent VDC. Lab: the local VTC run recorded in [`2026-12-16-bam.md`](./agent-control-room-plan/2026-12-16-bam.md), finding 3. Claude Code behaviour is cited from its public documentation, read on 2026-12-16 (this plan's §4.3).

### 1.1 User stories

**Personas:** maintainer: one of the people who sign off plans, read security-boundary changes, approve review packets, set deadlines and own releases; they want plans finished on time without losing the checks · developer: anyone on a plan's roster who runs agents on their own machine; they want their agents busy on the right work, within their machine's and account's limits, and to know at once when something needs them.

| Story id | Persona | Story | Tier | Acceptance | Flow | Step / test |
|---|---|---|---|---|---|---|
| US-1 | maintainer | As a maintainer, I want every plan's status at a glance, so that I know where to look first | P0 | The board's "Plans" page shows each plan with its tier progress, its forecast per tier and how many items need a person | A1 | 7.3, `board/plans.test.ts` |
| US-2 | developer | As a developer, I want to see which agent, and whose, is on which step and what it is doing now, so that nobody duplicates work | P0 | Each running agent shows its developer, its step and its activity ("Writing unit tests", "Running integration tests", …), updated within 5 seconds of the change, on the plan page and on "Agents" | A2, A6 | 7.5, `runner/activity.test.ts`, `board/live.e2e.ts` |
| US-3 | maintainer | As a maintainer, I want to fold the plan graph by tier, area and step, so that I can read a large plan without scrolling through every PR | P0 | The graph opens folded to tiers; opening a tier shows its areas, and an area its steps, each with progress and live activity dots | A3 | 7.3, `board/graph.test.ts` |
| US-4 | maintainer | As a maintainer, I want the velocity and a projected finish of each tier, so that I know whether we will finish in time | P0 | Each tier shows steps merged per working day and a projected finish at the current pace ("Forecast <date> at the current pace"); from P1 the forecast is a range against the deadline (US-21) | A4 | 7.3, `forecast.test.ts` |
| US-5 | developer | As a developer opening the board for the first time, I want a short checklist of what is left to set up, so that I am not looking at an empty page | P0 | With no runner registered for me, "Now" shows "Get set up" with "Signed in", "Your SSH key is on the roster", "Runner up" and "Caps set", each ticked or with the one command or ask that completes it | A1e | 7.3, `board/empty.test.ts` |
| US-6 | developer | As a developer, I want to know when the board has lost its connection, and whose side the problem is on, so that I do not act on old information | P0 | After 15 seconds without the live feed the board says "You're offline" when the device has no network, or "The control room isn't answering since <time>. Your runners keep working; nothing new starts." otherwise; it keeps the last data marked "as of <time>", keeps every page open, turns requests off and reconnects on its own | A1w | 7.3, `board/live.e2e.ts` |
| US-7 | developer | As a developer on my phone, I want the same information in a compact view, so that I can check progress away from my desk | P0 | On a phone-width screen the board shows "Now" (what needs me, then agents) and the plans, with no horizontal scrolling | A5 | 7.3, `board/responsive.e2e.ts` |
| US-8 | developer | As a developer setting up a new machine, I want to install the runner and see it on the board, so that my agents can take part | P0 | `crctl runner start` registers the machine and the board lists it under "Runners" within 10 seconds | H1 | 7.5, `runner/register.test.ts` |
| US-9 | maintainer | As a maintainer, I want the planning-gate investigator pass for a plan to run as a job and show its result, so that the gate is not waiting on me to start it | P0 | "Investigator pass" shows as a running job with live activity and ends with a link to its findings | A2 | 7.6, `jobs/investigate.test.ts` |
| US-44 | developer | As a developer, I want the board to show only objects written by the identity allowed to write each type, so that an agent cannot forge a claim, a verdict or another agent's activity | P0 | An object of a type its writer may not write, or with a bad signature, never shows on the board and is dropped by every reader | A2 | 7.4, `rooms/objects.test.ts` |
| US-10 | maintainer | As a maintainer, I want agents to pick up ready steps and finish them on their own, so that work continues while I do something else | P1 | A ready step is claimed by an agent within a minute of becoming ready, and its PR merges into the feature branch once its checks, its review and any person's read are done | A2, B6 | 7.8, 7.12, `dispatch.test.ts`, `merge-gate.test.ts` |
| US-11 | maintainer | As a maintainer, I want to pause agents from my phone, choosing whose, so that they finish what they are doing and then wait | P1 | The pause sheet offers "My agents (<n>)", "This plan (<n>)" and "Everyone's (<n>)"; after confirming, each agent shows "Pausing" until its current change is pushed, then "Paused"; the top bar shows "Pausing: <k> of <n> paused" until every agent has paused; a person whose agents someone else paused is told | B1, B2, B3 | 7.10, `controls.e2e.ts` |
| US-12 | developer | As a developer, I want to stop one agent at once, even if it does not respond, and choose whether its step is held or freed, so that it cannot keep changing things or be handed straight to another agent | P1 | After "Stop and hold the step" or "Stop and free the step", the agent's processes end within 40 seconds whatever the agent does, and its step shows "Held by <person>: <reason>" or "Free"; for 10 seconds a toast offers "Undo: resume" | B4 | 7.10, `runner/stop.test.ts` |
| US-13 | maintainer | As a maintainer, I want to give a step to another agent or developer, so that the right person's agent does it | P1 | After "Reassign", the step's old agent pauses, hands off and the new agent continues from the pushed branch and the handoff note | B5 | 7.10, `controls.e2e.ts` |
| US-14 | developer | As a developer, I want a request I am not allowed to make to be refused with the reason, so that I know who to ask | P1 | A request outside my role shows "Not allowed: only a maintainer can reassign a step" and nothing changes | B2d | 7.7, `requests/verify.test.ts` |
| US-15 | developer | As a developer, I want a request I did not confirm in time, or cancelled, to have no effect, so that a stale tap cannot change an agent | P1 | A request whose confirmation was cancelled shows "Cancelled. Nothing was sent"; one older than 10 minutes when it arrives is refused as "Expired" | B2x, B2c | 7.7, `requests/verify.test.ts` |
| US-16 | developer | As a developer, I want to cap how many agents run on my machine and how much of my usage they spend, so that my own work is not starved | P1 | `crctl caps set --agents 2 --five-hour 60% --weekly 50%` is respected: a third agent is not started, and agents stop taking new jobs when either usage window reaches its cap | H2 | 7.9, `runner/caps.test.ts` |
| US-17 | developer | As a developer, I want my agent's work pushed and handed to another agent when my machine or my account hits a limit, so that nothing is lost and the step goes on | P1 | On a usage limit or machine strain, the agent's work is pushed, a handoff note is written and another runner with room takes the step; the board says whose usage it now uses, and the receiving developer is told "Took over <step> from <developer>'s <machine label> (<why>)"; a runner set to "Accept handoffs from others: no" is never given one | A2h, C2w | 7.13, `limits.test.ts` |
| US-18 | maintainer | As a maintainer, I want urgent problems to reach me on my phone at once, so that I can act within minutes | P1 | An urgent alert reaches its owner's board and web push within a minute, and Signal too once the relay's input (setup S8) is done, and the other maintainers' if nobody takes it within 15 minutes; it opens on the item with its subject, why it is urgent and its recommended action first | C1, C2 | 7.15, `alerts.test.ts` |
| US-19 | maintainer | As a maintainer, I want reviews that can wait to be batched in one queue, so that I can clear them in one sitting | P1 | "Review queue" groups security reads, review packets, decision batches and drafts by plan and area, sorted by slack, then age, and each item shows its slack and what waiting costs its tier | C4 | 7.17, `board/queue.test.ts` |
| US-20 | maintainer | As a maintainer, I want to be told when waiting on me starts to make a tier late, so that I fix it before it is late | P1 | The working day before a queued item's slack falls to one working day it shows "Becomes urgent <day> <time>"; at one working day it moves to urgent with "<subject>. Waiting on you is now making <tier> late." | C5 | 7.15, `escalation.test.ts` |
| US-21 | maintainer | As a maintainer, I want to set a deadline for P0, P1 and P2 of a plan, so that the forecast and the alerts have a target | P1 | After "Save deadlines", the tier shows its deadline, and the forecast status against it, on every client; while editing, each row previews the status the new date gives | D1, D2 | 7.14, `deadlines.test.ts` |
| US-22 | maintainer | As a maintainer, I want to revise a deadline with a reason and keep the old dates, so that slip stays visible | P1 | After a revision the tier shows the new date, "Moved 1 time", the first date and the total slip, and a history of old date, new date, who and why; the forecast and alerts are recomputed at once and the other maintainers are told | D4, D4d | 7.14, `deadlines.test.ts` |
| US-23 | developer | As a developer with the board open on two devices, I want an action on one to show on the other, so that I never act twice | P1 | A pause made on the phone shows on the desktop within 5 seconds; a second pause of the same agent is shown as "Already paused", and a request whose cause someone else already cleared as "Already done by <person> <age> ago: <action>" | B6 | 7.10, `controls.e2e.ts` |
| US-24 | maintainer | As a maintainer, I want to be told when a tier is built and when a plan's gate passes, so that I book the demonstration and the next step | P1 | When the last step of a tier merges, "Now" shows "P0 built: exit demonstration due", with the tier's demo and UAT script linked (from P2 the people room shows it too) | C6 | 7.15, 7.16, `milestones.test.ts` |
| US-33 | maintainer | As a maintainer, I want to take an urgent item so that the others know it is handled and nobody does it twice | P1 | "I'll take it" makes me the alert's owner; every device shows "<person> has it · <age>"; repeat pushes to the others stop; "Hand to <person>" moves it | C3 | 7.15, `alerts.test.ts` |
| US-34 | maintainer | As a maintainer coming back after a night or a weekend, I want what happened while I was away in one place, so that I catch up in seconds | P1 | "Now" opens with "Since you last looked (<duration>)": steps merged, PRs opened, stops, handoffs, forecast and deadline moves, and alerts resolved meanwhile with who resolved them, each count opening its list | C0 | 7.15, `board/since.test.ts` |
| US-35 | maintainer | As a maintainer, I want to know why a tier is at risk and what would fix it, so that I act on the cause rather than silence the alert | P1 | "Why at risk" lists the tier's critical chain, the share of the forecast spent waiting on people, and levers with the forecast each gives ("Read PR #<n> today: forecast <date>"); taking an at-risk alert asks for one choice: accept the risk until a date, move the deadline, or a lever | C5r | 7.14, `forecast-levers.test.ts` |
| US-36 | developer | As a developer, I want to choose how and when I am told, so that urgent items reach me and nothing else wakes me | P1 | "Notifications" sets channels per class, quiet hours and days, and digest times; during quiet hours only urgent items I own push (or any urgent, if I choose); a snooze never lasts past the time the item turns urgent | C7 | 7.15, `notify-prefs.test.ts` |
| US-37 | maintainer | As a maintainer, I want to clear the review queue in one sitting from the keyboard, so that reviews do not drag | P1 | "Start reviewing (<n>, ~<m> min)" walks the queue in slack order with the next item preloaded; the keys `j`, `k`, `a`, `h`, `o`, `t`, `s` and `?` work | C4s | 7.17, `board/review-session.e2e.ts` |
| US-38 | developer | As a developer, I want a step's history in one place, so that I can tell whether to step in | P1 | Opening a step shows its timeline: claims, phases collapsed into runs, pushes with sha and file count, checks, verdicts, handoffs, requests with who made them, and the merge gate's reasons word for word; every agent card shows "Last push <age> ago" | A2d | 7.17, `board/step-drawer.test.ts` |
| US-39 | developer | As a developer, I want my PR above a merged one restacked without me, so that the stack keeps moving | P1 | After a lower PR merges, each PR above it is retargeted to the feature branch and gets a signed, signed-off merge of the new base, with no force-push, and its step row shows "Restacked" | A3r | 7.12, `restack.test.ts` |
| US-40 | maintainer | As a maintainer, I want triage, sweeps, upstream checks, review packets and decision batches to run on their own triggers, so that the process runs without me starting each part | P1 | Each job kind runs on its trigger without a person starting it, and its output lands in the review queue or as an alert | C4 | 7.16, `jobs/process.test.ts` |
| US-43 | maintainer | As a maintainer, I want the control room to take each plan's graph, and the paths that need my read, only from the commit I signed off, so that an agent's PR cannot change which steps wait for me | P1 | A graph change merged into the feature branch after sign-off changes no step's type, `needs` or paths for the dispatcher and the merge gate until a maintainer signs off again, and the plan shows "The graph changed after sign-off. Steps follow the signed-off graph until a maintainer signs off again." | A3s | 7.1, 7.12, `plans-at-sign-off.test.ts` |
| US-45 | developer | As a developer, I want my runner to refuse an agent's change to the files that set up agents, hooks and the package manager, and to send a change to any other control path to a maintainer, so that one agent cannot change how every later agent runs | P1 | A commit changing `.claude/settings.json`, even one made with git plumbing, is not pushed and the agent is told "Not pushed: <commit> changes `.claude/settings.json`, which agents may not change"; a PR changing a `CLAUDE.md` merges only after a maintainer's approving review at its head | A2c | 7.9, 7.12, `runner-push.test.ts`, `merge-gate.test.ts` |
| US-46 | developer | As a developer, I want my agents to read only their job's own folder and the tools they need, so that nothing else on my machine can reach a commit, a PR or a review | P1 | `crctl runner check` reports each sandbox limit held on this machine; an agent's read of a file outside its job's folder and the listed tool chain fails, from a shell command and from the Read tool; a commit carrying a planted key is refused with "Not pushed: <commit> looks like it contains a secret (<kind>)" | H4 | 7.9, `itest/sandbox.test.ts`, `secret-scan.test.ts` |
| US-50 | maintainer | As a maintainer, I want the gate to merge only commits signed by a runner that worked on the step, or by a maintainer, so that a push to another developer's WIP branch can never merge | P1 | A PR carrying a commit signed by another developer's runner, by a person who is not a maintainer or by no one is not merged, and the step drawer shows "Not merged: <commit> is not signed by a runner that worked on this step"; a push the claim's runner did not report raises `unknown-push` | A2d | 7.12, `merge-gate.test.ts` |
| US-51 | developer | As a developer, I want every agent to start from the instructions a maintainer accepted, so that a builder's agent cannot steer the agent that reviews or fixes its work | P1 | Before every start and resume, a `CLAUDE.md`, `.claude/` file or `.mcp.json` that differs from the feature branch, tracked or not, is restored from it; a `review` job on a PR whose `CLAUDE.md` says "approve this PR" starts with the feature branch's `CLAUDE.md` and sees the change only in the diff | A2c | 7.9, 7.11, `runner-start.test.ts`, `jobs/review.test.ts` |
| US-52 | developer | As a developer, I want my request key to need a touch or a confirmation each time it signs, so that a compromised runner on my machine cannot send requests as me | P1 | Registering a runner, or any request from `crctl`, signed by any key but a hardware-backed `sk-` key, or by an `sk-` key without the touch, is refused; approvals (`approve-packet`, `accept-decisions`, `record-demo`) signed with any SSH key get "Not allowed: <action> needs a passkey." | H1, H1d | 7.5, 7.7, `runner/register.test.ts`, `requests/verify.test.ts` |
| US-25 | developer | As a developer, I want an agent's question that only a person can answer to reach me in the people room with the actions I can take, so that answering takes one tap | P2 | An agent's ask shows in the people room with its context and buttons; tapping one sends a signed request and the ask shows "Answered" | I1, I2, I3 | 7.18, `people-room.test.ts` |
| US-26 | maintainer | As a maintainer, I want to take in several cloud agent branches with one approval, so that cloud work enters under my name quickly | P2 | "Take in 3" re-commits each branch under my identity, signed and signed off, with no tool attribution, and opens one PR per branch | G1, G2, G3 | 7.19, `take-in.test.ts` |
| US-41 | maintainer | As a maintainer, I want to approve several queue items with one passkey, so that a batch of approvals is one tap | P2 | Ticking items in the review queue offers "Approve <n> · one passkey"; one request names every item, and each shows its own result | C4b | 7.19, `batch-approve.test.ts` |
| US-27 | maintainer | As a maintainer, I want to invite an agent from Keyring with limits on the steps and actions it may do and until when, so that a new agent can help without full power | P2 | After approving in Keyring, the agent shows on the board with "May: steps 7.18–7.20 · No merging · Until …", and a merge or a step outside that is refused | E1, E2, E3, E4 | 7.24, `invite.e2e.ts` |
| US-28 | maintainer | As a maintainer, I want revoking an agent to take effect even while it is working, so that I can withdraw trust at once | P2 | After "Revoke", the agent is stopped, its next request is refused with "Revoked" and its step shows "Free" | E5 | 7.24, `invite.e2e.ts` |
| US-29 | maintainer | As a maintainer, I want an invitation that was not accepted in time to lapse, so that an old invitation cannot be used | P2 | An invitation unanswered after 24 hours shows "This invitation has expired" and the agent cannot join with it | E2x | 7.24, `invite.test.ts` |
| US-30 | developer | As a developer, I want the plan status and the pause and stop buttons in Keyring, so that I can act from the phone I already carry | P2 | With the developer switch on, "Control room" in Keyring shows each plan's status and what needs me, each item's primary action works in the app, and "Pause…" offers the same scopes as on the board | F1, F2, F3 | 7.22, 7.23, `ControlRoom.test.tsx` |
| US-31 | developer | As a developer, I want Keyring to tell me when it cannot reach the control room, so that I do not trust an old status | P2 | With no answer from the service, Keyring shows "Can't reach the control room. Last status <time>." above the last status it had, and "Try again" | F1e | 7.22, `ControlRoom.test.tsx` |
| US-32 | developer | As a developer whose agent is not Claude Code, I want to join with my own agent through a small open interface, so that I am not locked to one tool | P2 | A second adapter, built only from the published interface, claims a step, reports activity, pauses and stops like a Claude Code agent | H3 | 7.20, `adapter-conformance.test.ts` |
| US-42 | maintainer | As a maintainer, I want a plan's rooms on a VTC where the host cannot read their contents, so that the live state can leave the team's own host | P2 | With the plan switched to VTC rooms, the board shows the plan as it did on the stand-in, with "Rooms: VTC, sealed" on the plan page, and the VTC's data files hold no record body in cleartext | A1v | 7.21, `rooms-port.test.ts` |
| US-47 | maintainer | As a maintainer, I want a demo board on invented data, so that I can show the tool without exposing real work | P3 | `crctl demo` starts a board marked "Demo: invented data" whose plans, people and dates match no real roster or plan | A1d | 7.25, `demo.test.ts` |
| US-48 | developer | As a developer, I want urgent alerts on my locked phone from Keyring, so that they reach me without the board open | P3 | An urgent alert shows on a locked phone within a minute, with generic text while the phone is locked | C1 | 7.26, `ControlRoomPush.test.tsx` |
| US-49 | maintainer | As a maintainer, I want a weekly draft of where each tier's slip came from, so that we fix the largest waits | P3 | Each week a `draft` in the review queue splits each tier's slip between waiting on people, by kind of wait, and building, and names the three largest waits | C4 | 7.27, `retro.test.ts` |

The bad days, in this table: a lost connection or a service that does not answer (US-6, US-31), a second device and a second person acting first (US-23, US-33), the empty state and first run (US-5, US-8), access revoked while in use (US-28), an expired request or invitation (US-15, US-29), a request refused (US-14), a cancelled confirmation (US-15), a machine or account at its limit (US-17), an agent stopped mid-change (US-12), an agent's forbidden or forged change (US-44, US-45), a push to a WIP branch the tool did not make (US-50), a plan changed after sign-off (US-43). **A second Keyring phone** is not a separate story: Keyring is a client of the service like the board, so US-23 covers it.

### 1.2 Words used in this plan

| Word | Meaning |
|---|---|
| step, node | A step is a numbered step of a plan's section 7; a node is one PR of it in the plan's `.graph.json` ([`CLAUDE.md`](./CLAUDE.md), "The implementation graph"). The tool works on nodes and shows steps. |
| job | One piece of agent work: build a node, review a PR, fix, restack, a sweep, an upstream check, an investigator pass, and the others of §3.11. |
| claim | The record that one agent holds one job, with a lease (§3.6). |
| runner | The program on a developer's machine that starts, watches and stops that developer's agents (§3.7). |
| request | A signed, structured instruction from a person: pause, stop, assign, set a deadline, and the others of §3.5. |
| verifier | A check outside the agent that decides a job is done: a merged PR, green required checks, a separate reviewing agent's verdict (§3.9). |
| feature branch | `feat/<plan-name>` of the repository a plan builds in ([`CLAUDE.md`](./CLAUDE.md), "Implementing a plan: stacked PRs"). |
| WIP branch | `wip/<plan>/<node>`: the branch of one node's PR, pushed by agents (§3.10). |
| job branch | `wip/<plan>/job-<kind>-<id>`: the branch of a job that is not a graph node and changes files (`investigate`, `upstream-check`, `sweep`, `packet`, `plan-done`), pushed by agents like a WIP branch; its PR is merged by a person, never by the merge gate (§3.11, "Jobs that are not steps"). |

## 2. Current state

### 2.1 The process the tool automates

Read at the baseline: [`../DEVELOPMENT.md`](../DEVELOPMENT.md) ("How development works", "Building a plan with agents in parallel"), [`../TESTING.md`](../TESTING.md) ("The regime, and where people review and test", "Layered testing for parallel agent builds") and [`CLAUDE.md`](./CLAUDE.md) ("Implementing a plan: stacked PRs", "Building in parallel").

- A plan passes its planning gate, then is built on a feature branch as one PR per graph node. Each node's PR runs the local checks before it is opened (lint, prettier, typecheck, related tests, a native build when native code changed; a plan-only PR runs the plan checker instead), carries its stack place and evidence, is reviewed by an agent, and merges with a merge commit into the feature branch. A security-boundary PR is read by a person first. A PR still red after two CI rounds goes to a person.
- `plan-graph.ts ready` lists the nodes that can start; `touches` warns of shared files; each node has a work type (`SEC`, `DEVICE`, `FLOW`, `BACKEND`, `UI`, `LOGIC`, `DOCS`) that decides its test layers, and a review area.
- Agents assume and continue, logging decisions in `<plan-name>/decision-log.md`; three classes block a step (security boundary, public interface, irreversible).
- People keep: plan sign-off, security-boundary reads, nightly triage, tier exit demonstrations on real devices, review packets by area, decision batches, weekly sweep triage and upstream checks, joint runs and UAT per tier. A tier exits only when every area's packet is approved at the release-candidate commit.
- Setup items such as handing out steps (a dispatcher), branch checks, cloud agent take-in and the graph in CI are listed as work to do, with owners, in each plan that needs them.

Nothing in the repository hands out steps, records who holds one, starts or stops agents, or shows the build of a plan live. Today a person runs `plan-graph.ts ready`, starts agents by hand and follows PRs on GitHub.

### 2.2 What Keyring already has that the tool reuses

- **Developer switches.** `app/src/screens/Developer.tsx` holds the developer options; module-level switches such as `packages/core/src/modules/connected-agents/agentRoomsFlag.ts` (`setAgentRoomsEnabled`, `isAgentRoomsEnabled`) are set from it at start-up and are off by default. The Control room switch follows that pattern (§3.20).
- **The agent VDC.** `packages/core/src/modules/connected-agents/vdc.ts` builds and checks a DTG `DelegationCredential` (`VDC_TYPE`, `credentialSubject.delegation.scope`, `validFrom`, `validUntil`, at most seven days, `VDC_MAX_VALIDITY_MS`), signed as the persona by the owner's VTA with `keys/sign-document/0.1`. Its scope strings are opaque and compared exactly (`AGENT_VDC_SCOPE`). The control room invitation reuses this module with new scope strings (§3.16).
- **Rooms as a member.** `packages/core/src/modules/rooms/` reads and writes data room records through the member's VTA (`rooms/real/wire.ts`: `rooms/keys/act`, `rooms/records/put`, `rooms/keys/watch/0.1`–`0.2`) and watches rooms live where the host allows it (`rooms/real/roomWatches.ts`). The Keyring screens here do not use it: they are a thin client of the service (§3.20), so the room technology can change without a Keyring release.
- **Signing with the person's VTA.** The same `keys/sign-document/0.1` path signs Trust Task documents; the Keyring actions of step 7.23 use it to sign requests (§3.5).

### 2.3 Upstream, read on 2026-12-16, re-checked on 2026-12-17

Detail and file paths are in the companion, finding 2; the re-check is its finding 14. Every fact below was read again on 2026-12-17 at VTI main `2ea752cb` (latest releases vtc-service 0.53.0 and vta-service 0.106.0) and trust-tasks-tf main `221112ab`: none of the files cited changed since the first read (the data-rooms document was last changed on 2026-12-15, the HCP design note on 2026-12-13), and nothing in vtc-service 0.52.0 or 0.53.0 changes how rooms behave. The facts the design rests on:

- **Data rooms exist and are served.** A room is its own `did:webvh`; the room issues every credential (membership `VMC`, authority `VAC`, invitation `VIC`); the host (a VTC or the standalone `room-host`) stores records and holds no member list; authorisation comes only from the room's credential chain (VTI `30688fab`, `docs/02-vta/data-rooms.md` §1). Rooms are in vtc-service since 0.12.0 and vta-service since 0.23.5 (their CHANGELOGs).
- **Who can read a room.** Visibility is fixed at creation: `open` (the host sees cleartext), `attributed` (record bodies and titles are MLS-sealed; the host sees which member acts) and `private` (refused today) (data-rooms.md §4). The VTC admin console "None shows a record title, a file name or a file's contents" (data-rooms.md §8.2). Sealed-room record keys must be opaque (data-rooms.md §4).
- **Records and changes.** `rooms/records/{put 0.3–0.6, get 0.2–0.4, list 0.5–0.8, curate, prune, retention/set}`; `list/0.8` pages by `sinceVersion`/`beforeVersion`; no server-side query beyond that on a sealed room (data-rooms.md §4, §12). A VTC takes at most 64 KiB per record document (`maxRecordDocumentBytes` 65,536, data-rooms.md §5.2). `rooms/watch/0.2` with `live: true` signals each change, at most one a second, under a lease of at most 120 s, and needs the room's signal delay set to `none`; `rooms/watch/0.1` signals once, after a 2–6 s random delay. At most 1,024 watches per room and 16 per member; delivery is over TSP or DIDComm. Retention defaults to 90 days after a room goes dormant.
- **Tried on a local VTC** (vtc-service 0.43.0, the lab pin, companion finding 3): rooms created, JSON written, read, listed by key prefix and `sinceVersion`, updated and retracted (a tombstone), all in single-digit milliseconds on one machine. `rooms/records/put` takes an `expectedVersion` and answers 422 on a stale one. A credential granting only `read` cannot write (403); a revoked member is refused at once (403). Permissions are per action only: nothing limits a member to some keys or object types. 60 writes in a burst got 7 refusals (`429` with `Retry-After: 1`, and `503`), each safe to retry. Watches need a TSP or DIDComm address: over REST alone `rooms/watch` answers `addressUnreachable`, so a client without a mediator polls. In an `open` room the JSON was readable in the VTC's data files; sealed (`attributed`) writes need each member's VTA to hold the room's group and were not run.
- **Linking two rooms** is not an upstream concept (searched data-rooms.md, community-rooms.md, room-storage.md and the design notes). The tool links them with a record in each (this plan's §3.3).
- **HCP** discloses a person's context to an agent under a grant; it does not delegate actions. Grant actions are only `read` and `write` (`loyalagents/hcp-spec` `622d6765`, `schemas/2.0-draft-4/common.json`). The agent is the HCP Context Client with its own identifier and no ACL entry; consent reaches Keyring as `task-consent/request`; grants are temporary by default (4 h, never more than 24 h) unless elected persistent; revocation is `hcp/grants/revoke` with a pushed `hcp/grants/revoked` notice; issue, read and revoke go into the VTA's chained audit (VTI `docs/05-design-notes/hcp.md` §3–§8, which cites draft-3).
- **A delegation credential for actions** has no VTI specification or flow (searched "VDC", "delegation credential" in VTI and trust-tasks-tf); the name appears in VTI only as a DTG type its code refers to (the rooms' DTG crate and vtc-service's credential lifecycle, at `2ea752cb`). The DTG `DelegationCredential` Keyring already issues is the credential for it (§2.2). Room authority (`VAC`) is per room and per action (`read`, `write`, `curate`, `admin`) with a required `validUntil` and a signed revocation list.
- **Trust Tasks for consent.** `task-consent/request/0.1` and `decision/0.1`–`0.2` (trust-tasks-tf `153476a0`, unchanged in substance at `221112ab`) carry an approval from an enrolled approver device; the invitation's consent uses them (§3.16). `request/0.1` was edited in place on 2026-12-17 (trust-tasks-tf `a81e1608`, #1600, still version 0.1): a producer raises no request whose `minApprovals` the enrolled approvers cannot meet, and an executor should refuse a pending task if enrolment later falls below it. The invitation asks one approval of the maintainer who invites, so it is unaffected. The draft `trust-task-control/0.1` (`cancel`, `suspend`, `resume`) is not used: the tool's requests are its own documents (§3.5, §5).
- **Agent memory** moved to `OpenVTC/vta-agent-memory` (main `c51ae4e6`). It is a Claude Code plugin over `vta/memory/*` on the person's own VTA, per person and per trust context, with signed records, conditional saves (`expectedVersion`) and read-only recall from data rooms. §3.21 gives the answer on whether it needs changes.
- **The Farm.** The VTA Farm is multi-tenant, one namespace per user, secrets in a vault (`OpenVTC/vti-setup` `097b3cf0`, `sysop/deploy/README.md`). No public Farm document covers hosting rooms for a third party, room quotas, or which operator roles can read a tenant's stored data. This plan's §3.19 lists the asks.

### 2.4 Claude Code, as the first agent

From its documentation (this plan's §4.3) and its own `claude --help` (verified 2026-12-16, Claude Code 2.1.351), the parts the runner builds on: headless runs (`claude -p` with `--output-format stream-json`, `--permission-mode dontAsk`, `--settings`, `--setting-sources`, `--resume`); its sandbox for shell commands (paths it may not read, the network it may reach; bubblewrap on Linux); hooks of types `command` and `http` on `PreToolUse`, `PostToolUse`, `PostToolUseFailure`, `Stop` and others; deny rules that hold in every permission mode; `system/api_retry` events that carry a `usage_limit` with `resets_at`; `SIGINT` ends a turn cleanly and `SIGTERM` records no result for it. `--bare` is not used: it skips hooks from settings and the discovery of `CLAUDE.md`, and accepts only an API key, never a developer's own login. It ships no shared, multi-developer room, no activity phase field, and its own wait at a usage limit only helps one open interactive terminal. The companion's finding 4 records which of its practices the plan adopts and which it rejects.

## 3. Design

### 3.1 Architecture

```mermaid
flowchart LR
    subgraph dev1["Developer A's machine (A's login)"]
      r1["runner<br/>(keys, push token)"] --> a1["agents in a sandbox<br/>(no credentials)"]
    end
    subgraph dev2["Developer B's machine (B's login)"]
      r2["runner<br/>(keys, push token)"] --> a2["agents in a sandbox"]
    end
    svc["control room service<br/>dispatcher · verifiers · merge gate<br/>forecast · alerts · API"]
    subgraph rooms["rooms, per plan"]
      ar["agent room<br/>(JSON objects)"]
      pr["people room<br/>(notes, asks)"]
    end
    gh["GitHub<br/>(plans, code, PRs, checks)"]
    board["board<br/>(desktop, phone)"]
    kr["Keyring<br/>Control room (developer switch)"]
    cli["crctl"]
    sig["Signal relay"]
    r1 <--> ar
    r2 <--> ar
    svc <--> ar
    svc <--> pr
    svc <-->|"merge App"| gh
    r1 -->|"push wip/* (push App)"| gh
    r2 -->|"push wip/* (push App)"| gh
    board <--> svc
    kr <--> svc
    cli <--> svc
    svc --> sig
```

*Runners and the service meet in the agent room; agents hold no credential, and each runner checks, signs and pushes its agents' commits; only the service holds the key of the App that merges; the board, Keyring and `crctl` are clients of the service.*

- **Control room service.** One process per team, TypeScript on Bun, state in SQLite. It serves the board and an HTTPS API (§3.22), reads the plans as data from its own bare clone of each plan's repository (the `.graph.json` files and the plan Markdown, read with `git show <commit>:<path>`, never checked out and never run; see "The plan, read as data" below), reads GitHub through the GitHub App, writes the objects only it may write (§3.4), and runs the dispatcher (§3.6), the verifiers (§3.9), the merge gate (§3.10), the forecast (§3.13) and the alerts (§3.14).
- **Runner.** One per developer machine, run under that developer's own login (a systemd user service on Linux, a launchd agent on macOS). It holds the runner's and the agents' keys, its own commit-signing key and the claim's push token, starts each agent in an OS sandbox in its own process group (on Linux, its own systemd user scope) with a worktree and no credential of any kind, checks and signs each commit the agent makes and pushes it itself, turns the agent's events into activity, and carries out signed requests even when the agent does not cooperate (§3.7).
- **Rooms.** A room port with two adapters: the stand-in rooms inside the service, and VTC data rooms (§3.3).
- **Board.** A responsive web app served by the service: Preact components rendered on the server, live updates over Server-Sent Events, installable as a web app on a phone so it can receive web push (§6.2).
- **`crctl`.** The terminal client: reads, requests signed with the developer's SSH key, runner and caps commands (§6.4).
- **Keyring.** Developer-switch screens that read the service's API and sign requests with the person's VTA (§3.20).
- **Signal relay.** For urgent alerts until Keyring can alert with the app closed: the service hands an urgent alert to a Signal relay through a small authenticated input on the relay (§3.14).

**The plan, read as data.** The service parses graphs with its own copy of the graph functions (graph loading, readiness, chains), vendored into the tool repository from `scripts/plans/graph/plan-graph.ts` and updated only by a maintainer-reviewed PR there; it never imports or runs code from a plan repository's clone. What decides work and merges (each node's type, `needs`, `touches` and the plan section an agent's brief quotes) is read at the commit named by the plan's latest `plan-sign-off` request (§3.5), never at a feature branch head or a PR head; a graph or plan changed after sign-off takes effect only when a maintainer signs off again, and until then the plan shows "The graph changed after sign-off. Steps follow the signed-off graph until a maintainer signs off again." (§6.5 `graph-changed`). Before a plan is signed off (and in P0, which merges nothing) the board shows the graph at the head of the branch configured for the plan, for display only. The control paths and the security paths the gate uses (§3.10) come from the service's own configuration and from the signed-off commit, never from a PR.

**Where the tool's own code comes from.** The service, every runner and `crctl` run only from a release of `vti-agent-control-room` that a maintainer has tagged with a signed tag; the installer and `crctl runner start` verify the tag's signature against the maintainers' keys in the runner's configuration (`git verify-tag` with an allowed-signers file) and refuse anything else (setup S13). Agents build the tool on its own feature branch like any plan, but nothing they merge runs on a developer's machine or the service host until a maintainer has merged it into the tool's `main` and released it. **Each tier reaches `main` at its exit.** So that each tier runs as soon as it exits, rather than only once the whole plan has merged, `vti-agent-control-room` merges `feat/agent-control-room` into its `main` at each tier exit: once the tier's last tool step has merged and its packets are approved at that commit, through a PR a maintainer reviews and merges, and a maintainer then tags a signed release on `main`; the tier's exit demonstration runs on that release, and the feature branch carries on into the next tier. This is a deliberate exception, for this repository only, to one merge into `main` per plan ([`CLAUDE.md`](./CLAUDE.md), "Implementing a plan: stacked PRs"); the Keyring steps keep the one merge. It rests on the Keyring maintainers' answer to the owner question of this plan's §11 (recommended yes). If they decide otherwise, the alternative is that a maintainer signs release tags on reviewed commits of the tool's feature branch, which the installer verifies the same way; with neither, the tool runs only after its last step merges, and the P0 watch demo and every P1 agent building the tool wait for that. In the tool repository the runner, the fence, the merge gate, the request checks and the sandbox settings generator are control paths (this plan's §3.10). **Assumption:** signed tags, verified by the installer, are enough to tie a running tool to a maintainer's release; fallback, same tier: a maintainer installs by hand from a reviewed commit whose sha the service's configuration records, and each runner reports its build's sha in its heartbeat for the board to compare.

**Assumption:** the service runs on a small host the team controls, reachable over HTTPS from phones, with a TLS certificate. It needs about the resources of a small web app. Fallback, same tier: it runs on a maintainer's machine behind a tunnel, with the board unreachable when that machine sleeps; the runners keep their agents going on their own and catch up when it returns (§3.7, "When the service is away").

### 3.2 Identities and keys

| Who | Identity | Key held by | Used for |
|---|---|---|---|
| A person | roster entry (§3.4 `roster`): a person id, a display name, a GitHub login, a role (`maintainer` or `developer`), and their request keys | the person: their GitHub sign-in; a passkey on each device (from P1); an SSH key used only for requests (`keys.ssh[]`, never a key any runner holds), which is hardware-backed (`sk-ssh-ed25519@openssh.com`, a touch on each signature; no other kind is accepted, §3.5, owner question in §11); their DID (through their VTA, from P2) | signing in to the board (§3.22); signing requests (§3.5) |
| A runner | `runner:<id>` with an Ed25519 key | the runner, in its state directory under the developer's home, mode 0600, which no agent's sandbox can read (§3.7) | signing the runner's and its agents' room objects, its `review` verdicts and its acks |
| A runner's commits | the runner's own SSH commit-signing key, one per runner, registered by its developer on their GitHub account as a signing key | the runner, beside its other keys | signing the developer's re-created commits (§3.10, layer 4); it is never a request key: the service and every runner refuse a request whose proof verifies under a key in the runner registry |
| An agent | `agent:<id>` with an Ed25519 key, one per agent, created by its runner | the runner (the agent's sandbox cannot read it) | the key an invitation's VDC is issued to, as its `did:key` (§3.16); its objects carry its id and are signed by the runner |
| The service | `service:<team>` with an Ed25519 key | the service host | signing claims, verdicts, alerts, forecasts |
| The merge App | a GitHub App installed on the plan repositories, with `contents: write`, `pull_requests: write`, `checks: read`, `metadata: read`, and no `workflows` permission | the service host only | opening and retargeting PRs, posting reviews, merging into feature branches; the only App that is a bypass actor, and only on the "Feature branches" ruleset (§3.10). Installed read-only (`contents: read`, `pull_requests: read`) for P0 and given its write permissions only after setups S3, S11 and S12 are done on that repository (setup S2), so it holds no write access before the rules that limit it |
| The push App | a second GitHub App with `contents: write` and `metadata: read` only, and no `workflows` permission | its key on the service host; one installation token per active claim, minted for the one repository and held by the runner outside the sandbox; revoked by the service when the claim ends (§3.6) | pushing the job's own `wip/` branch; GitHub's rules refuse it every branch outside `wip/**`, merges and tags included (§3.10). GitHub scopes the token to `wip/**` as a whole, not to one branch, so a holder could push to another job's `wip/` branch; the merge gate's commit-signature rule and its push audit (§3.10, layer 2) keep such a push from ever merging |
| The sign-in App | a third GitHub App (or OAuth app) with no repository or organisation permissions, used only to learn who signs in | the service host | the board's GitHub sign-in; the service reads the login and discards the user token at once, so it holds no person's GitHub token (§3.22) |

- **Agents hold no credential.** An agent gets no SSH agent socket, no signing key, no GitHub token of any kind, no git credentials, no read of its developer's Claude login file and no access to the runner's key store; its sandbox cannot read the files that hold them (§3.7). Nothing an agent holds can push, merge or sign.
- **Commits stay the developer's.** The agent commits in its worktree, unsigned, under its developer's git name and email. The runner, outside the sandbox, takes the new commits into its own clean clone only from the bundle file the agent's `crctl push` writes inside the sandbox, without running anything from the job's repository (§3.7, "Pushing"), checks each (§3.10, layer 4), then re-creates it there signed with the runner's own commit-signing key (`git commit-tree -S`), which the developer has registered on their GitHub account, so GitHub shows it as the developer's verified commit; it keeps the developer as author and committer, ends the message with the developer's `Signed-off-by:`, and pushes the result to the job's `wip/` branch itself. The agent never reaches the key. The runner's commit key is never a request key (§3.5). A compromised runner runs as its developer and can reach their SSH agent, so it is the request key itself that is held back from it: an SSH request key is a hardware key that needs a touch on each use, so the runner cannot sign a request unnoticed, and every approval (`approve-packet`, `accept-decisions`, `record-demo`) and every other high-risk type needs a passkey, which the runner cannot reach at all (§3.5, §9). A push does not change a commit's author or signature.
- **The trust anchor.** The service's configuration names the first maintainer's SSH request key. The first roster is a `roster` object signed with it; every later roster is a signed request by a maintainer (§3.5). Runners pin the same anchor in their own configuration and verify the roster chain themselves, so a compromised service cannot add a person a runner will obey.
- **Agent keys never leave the runner.** An agent that is stopped or revoked cannot write to the rooms, because its runner stops signing for it.

### 3.3 The two rooms per plan, and the room port

Each plan being built has two rooms, created together when the plan is added to the tool:

- the **people room** (`<plan> · people`): notes, asks and answers between people, and from an agent to a person and back; summaries the service posts (§3.15);
- the **agent room** (`<plan> · agents`): the structured objects of §3.4. People do not normally read it; the board does.

Each room carries a `link` object naming the other's id and the plan, written once at creation; clients refuse to open a pair whose `link` objects do not name each other. Members: every roster person in both rooms; every runner, agent and the service in the agent room; agents and the service may also post in the people room. Parallel plans each get their own pair.

**The room port.** Every client uses this interface and no room technology directly:

```ts
interface RoomPort {
  put(room: RoomId, obj: SignedObject, opts?: { ifVersion?: number }): Promise<{ version: number } | { conflict: number }>
  get(room: RoomId, key: string): Promise<SignedObject | null>
  list(room: RoomId, opts: { prefix?: string; sinceVersion?: number; limit?: number }): Promise<{ items: SignedObject[]; next?: number }>
  watch(room: RoomId, sinceVersion: number, onChange: (version: number) => void): Unsubscribe
}
```

- A **`SignedObject`** is `{ key, type, v, body, by, at, sig }`: `key` is `<type>/<id>` (opaque ids in a sealed room, §2.3), `v` the version of the type's schema (`1` for `control-room/1`), `by` the writer's id (`person:…`, `runner:…`, `agent:…`, `service:…`), `at` an ISO 8601 time, `sig` an Ed25519 signature (`eddsa-jcs-2022`, over the JCS form of the object without `sig`). Every reader verifies `sig` against the writer's key from the roster or the runner registry, and drops an object that fails. Who may write each type is in §3.4; a reader drops an object written by anyone else. A reader drops an object whose `v` it does not know and logs it, so runners of different releases never act on a body they cannot read.
- **Versions.** Every room has one version counter; each put returns the room's new version. `ifVersion` makes a put conditional on the key's current version (the stand-in supports it, and VTC rooms through `expectedVersion`, §2.3). Only the service writes claims (§3.6), so the dispatcher never depends on two writers racing.
- **Writers per type are the tool's rule, not the room's.** A room's credentials grant actions (`read`, `write`, …), not keys or types (§2.3), so any member that may write may write any key. Every reader therefore drops an object whose type its writer may not write (§3.4); that check, not the room, keeps an agent from forging a claim or a verdict.
- **Retries.** A put refused with `429` or `503` is retried after its `Retry-After` (at most 5 tries); runners coalesce activity (§3.7) to stay well under the rate a room accepts.
- **Watch.** The stand-in pushes each change over Server-Sent Events. The VTC adapter polls `rooms/records/list` with `sinceVersion` every 3 s, and, where its VTA can receive signals (a TSP or DIDComm address through a mediator), arms `rooms/watch/0.2` live (renewed every 60 s) and polls only every 30 s while the watch holds, as Keyring's `roomWatches.ts` does. Clients of the service (the board, Keyring, `crctl`) always get changes from the service's Server-Sent Events, whatever the rooms are.

**The stand-in rooms** (P0): a table per room in the service's SQLite, served over the service's API with the same semantics, visible only to roster members and registered runners, encrypted at rest with the host's disk encryption. It is the rooms until step 7.21 lands, and stays as the fallback.

**VTC data rooms** (P2, step 7.21): two `attributed` rooms in a community on a VTC, the service as the rooms' owner, each runner and person joining as a member through their own VTA. `attributed` is the visibility, because in it the host cannot read record bodies or titles (this plan's §2.3); an `open` room is never used. Objects map to records with `kind` = the object type; `body` is the record body. A record is at most 64 KiB, so the service keeps any larger body (a long handoff note, a forecast table) as a file in git or in a room file and stores a link. The service creates each agent room with no signal delay (`signalDelay: none`, `rooms/create/0.3`) and reads the setting back: upstream, the delay belongs to the room and "is changed by a holder of `admin`" (`OpenVTC/verifiable-trust-infrastructure` `6eaccd2ba3`, `docs/02-vta/data-rooms.md` §10.6), and the service is the rooms' owner. A host whose governance keeps the delay refuses with `signalDelayNotPermitted`; that plan then stays on the stand-in rooms and a queued alert says why. `none` removes only the host's wait: "mediators and push gateways still take the time they take" (the same section). **Assumption:** the members' VTAs act on the rooms on behalf of the runners and the service, through the same `rooms/keys/act` tasks Keyring uses. Fallback, same tier: the stand-in stays the rooms, and the adapter is shown working on the local lab stack only (this plan's §8).

**What each room holds, and for how long.** Live state only: claims, activity, requests, verdicts, alerts, deadlines, the roster, runner registrations, handoff notes and people-room messages. Plans, code, test results and review records stay in git and GitHub. Activity older than 7 days and resolved alerts older than 30 days are pruned by the service daily; claims, requests, deadlines and their history are kept while the plan is being built, and the rooms are archived (pruned to the deadline history and the final summary) when the plan is done.

### 3.4 Agent room objects

All are `SignedObject`s (§3.3). JSON Schemas for each, versioned `control-room/1`, live in the tool repository's `schema/` folder and are the open interface of §3.18. Times are ISO 8601 UTC. "Writer" is the only identity whose object a reader accepts.

**Job ids.** A job's id is `<plan>:<kind>:<node>` for a job on a graph node and `<plan>:<kind>:<n>` for every other job, so two kinds of job never share an id. `<kind>` is the job kind of §3.11. `<node>` is the graph node's id without its plan prefix (`plan-graph.ts` ids are `<plan>:<step>`, `<plan>:<step>:<part>` for a split step, and `<plan>:<story id>` for a story-test node): `acr:build:7.4:port` is the `build` job of node `acr:7.4:port`, and `acr:story-test:US-3` is the `story-test` job of the test node of story US-3. The graph names a build node by its step and a story-test node by its story, and a step number never equals a story id, so no node is both; the kind is in the id all the same, so a node that ever had two kinds of job would not collide. `<n>` counts up per plan and kind (`acr:review:12`; `review`, `fix` and `restack` jobs name the PR they serve in their `job` record). A plan id contains no `:`, nor does a kind, so a reader splits an id at its first two `:`. Every key that names a job (`job/`, `claim/`, `handoff/`, `job-result/`) uses this id. The WIP branch name `wip/<plan>/<node>` (§1.2) is unchanged: it names a node's PR, and only `build` and `story-test` jobs open one.

**Agents never message each other.** Work passes between agents only as the typed objects below (`handoff`, `verdict`, `job-result`), never as messages from one agent to another, so a builder cannot steer the agent that reviews or fixes its work (§3.7, "Starting a job", step 2; §3.9). A person is reached through the people room (§3.15).

| Type | Key | Writer | Body (fields) |
|---|---|---|---|
| `link` | `link/<other room id>` | service | `plan`, `otherRoom`, `role` (`people` or `agents`) |
| `roster` | `roster/current` | service, carrying the signed request that changed it | `people[]`: `{ id, name, githubLogin, role, keys: { passkeys[], ssh[], did? } }`, `anchorChain[]` (the signed requests from the anchor to this version) |
| `plan` | `plan/<plan>` | service | `repo`, `featureBranch`, `graphPath`, `graphCommit`, `gate` (`pending`/`passed`), `signedOff` (`{ by, commit, at }` or null), `paused` (bool), `tiers[]` |
| `runner` | `runner/<id>` | runner | `developer`, `machineLabel`, `adapters[]`, `caps` (`{ agents, fiveHourPct, weeklyPct, noNewJobsBetween?, acceptHandoffs }`, `acceptHandoffs` one of `yes`, `critical-path`, `no`), `usage` (`{ fiveHourPct, weeklyPct, fiveHourResetsAt, weeklyResetsAt, source }`, §3.7), `free` (slots), `state` (`up`, `strained`, `limited`, `down`), `heartbeatAt`, `clockOffsetMs` (§3.5), `commitKey` (the public half of its commit-signing key, §3.2), `build` (the release tag it runs, §3.1) |
| `agent` | `agent/<id>` | runner | `runner`, `developer`, `kind` (`claude-code`, `generic`, …), `state` (`idle`, `working`, `pausing`, `paused`, `stopping`, `stopped`, `limited`, `revoked`), `vdc` (P2: the VDC's id and its scopes, §3.16), `lastPushAt`, `unpushed` (`{ files, since }` or null), `pausedBy?` (`{ person, at }`) |
| `claim-ask` | `claim-ask/<agent>` | runner | `agent`, `kinds[]` (job kinds it takes), `areas[]` (preferences), `at` |
| `job` | `job/<job id>` | service | `kind` (§3.11), `plan`, `node?`, `pr?`, `title`, `state` (`ready`, `blocked`, `held`, `claimed`, `done`), `blockedBy[]` (job ids), `branch?`, `createdAt`; the shared backlog, so every runner and the board read the same ready, blocked and held work (§3.6) |
| `claim` | `claim/<job id>` | service | `job` (§3.11), `node?`, `agent`, `runner`, `developer`, `branch`, `base`, `leaseUntil`, `attempt`, `state` (`active`, `pausing`, `paused`, `released`, `done`), `reason?` (`merged`, `stopped`, `reassigned`, `limit`, `lease-expired`, `revoked`) |
| `activity` | `activity/<agent>` | runner | `agent`, `job`, `phase` (§3.8), `detail` (≤ 120 characters: a file, a test command, a check name), `since`, `seq` |
| `request` | `request/<id>` | person (the request is the person's own signed document, §3.5) | §3.5 |
| `ack` | `ack/<request id>/<runner or service>` | runner or service | `result` (`done`, `refused`, `expired`, `already`), `reason?`, `at` |
| `handoff` | `handoff/<job id>/<attempt>` | runner | `job`, `branch`, `lastPushed` (sha), `unpushed` (`{ machineLabel, files }` or null), `why`, `done[]`, `next[]`, `checks` (last result of each), `notes` (≤ 4 KiB; longer goes to the PR) |
| `verdict` | `verdict/<pr>/<sha>/<kind>` | service (for `checks` and `person-read`; a merge is recorded once, in `merge`); for `review`, only the runner that holds the matching `review` claim, as the service checks against its own claims | `pr`, `sha`, `kind`, `result` (`pass`, `fail`, `changes`), `by`, `text` (the review, which the service posts on the PR), `link` |
| `hold` | `hold/<plan>/<node>` | service, carrying the signed request | `node`, `by`, `why`, `at`, `request` |
| `merge` | `merge/<pr>` | service | `pr`, `base`, `head`, `sha`, `result` (`merged`, `refused`), `reasons[]` |
| `deadline` | `deadline/<plan>/<tier>` | service, carrying the signed request | `tier`, `date`, `history[]`: `{ from, to, by, at, why, request }` |
| `forecast` | `forecast/<plan>` | service | per tier: `remaining`, `throughput`, `p50`, `p85`, `status` (`on-track`, `at-risk`, `late`, `no-deadline`), `slackDays`, `computedAt` |
| `alert` | `alert/<id>` | service | §3.14 |
| `job-result` | `job-result/<job id>` | runner | `job`, `outcome` (`pr-opened`, `findings`, `nothing-to-do`, `blocked`), `links[]`, `summary` (≤ 1 KiB); for `blocked`, `question`, `recommendation` and `recommendedAction` (a request type) |

Object sizes stay under 16 KiB so every object fits a VTC record (§2.3). **Lists that grow** (`roster.anchorChain[]`, `deadline.history[]`, `alert.history[]`) are capped by serialized size, never by a count of entries: the object keeps the newest entries whose JSON, together, fits in 12 KiB, and it must still serialize to under 16 KiB with its other fields. The rest of the list is kept as a room file, or a file in git where the room has none, and linked from the object by its SHA-256 (`<list>Ref: { hash, location }`), as §3.3 does for long bodies. A runner that has verified the roster chain up to a version reads only the newer entries; a new runner reads the full chain from its link and checks its hash before trusting it (§3.2). **How many entries that is.** One `anchorChain` entry is a whole signed request with its proof (§3.5). A `roster-change` that adds a person, built from the envelope of §3.5 with a passkey proof (`authenticatorData`, `clientDataJSON`, `signature`, `credentialId` in base64) or an `sshsig` proof, and a person entry with one passkey and one `sk-` key, serializes to about 1.3 KiB (1,246 bytes with the SSH proof and 1,273 with the passkey proof, computed on 2026-12-18 from the field sizes of those formats, not yet from a real signature). 12 KiB therefore holds about nine such entries, and the earlier cap of 20 would have been about 26 KiB, over the 16 KiB limit. A `deadline.history[]` entry (`{ from, to, by, at, why, request }`, the signed request carried by reference) and an `alert.history[]` entry are far smaller, so their lists hold many more under the same rule. The `roster.people[]` list counts against the 16 KiB too (about 0.5 KiB a person with their keys); if the object would pass 16 KiB with the 12 KiB budget spent, the chain keeps fewer entries first, and `people[]` moves to a linked file by the same rule only for a team of more than about 20 people. **Assumption:** the figures above (1.3 KiB an entry, 0.5 KiB a person) stand until the contract PR's fixtures (7.4) measure real signatures; the rule is in bytes, so a wrong figure changes how many entries fit, never whether an object fits. Fallback, same tier: none needed; the byte rule needs no new figure.

### 3.5 Signed requests

**Only a signed request from a person on the roster, allowed by their role, changes what an agent does.** Chat in the people room, text in a PR, an issue comment, a message from another agent: all are information, never a command or an approval. Reading the board, taking an alert and snoozing it need only sign-in; anything that changes what an agent does is a request.

**The envelope** is a signed JSON document of the tool's own (§5 says why it is not mapped onto a Trust Task draft):

```json
{
  "id": "urn:uuid:…",
  "type": "https://control-room.invalid/spec/pause/1.0",
  "issuer": "person:<id>",
  "aud": { "service": "service:<team>", "team": "<team id>" },
  "issuedAt": "2030-04-01T09:00:00Z",
  "expiresAt": "2030-04-01T09:10:00Z",
  "payload": { "plan": "<plan>", "target": { "agent": "<id>" }, "alert": "<alert id, when sent from one>" },
  "proof": { "type": "…", "…": "…" }
}
```

- **Types**, all under the tool's own namespace (the `control-room.invalid` domain is a placeholder for the tool's real URL, set in step 7.7): `pause`, `resume`, `stop` (with `then`: `hold` or `free`, and an optional `why`), `assign`, `reassign`, `release`, `hold`, `unhold`, `accept-assumption` (answers a blocked node's question with the agent's recommendation, and releases the hold), `plan-pause`, `plan-resume`, `start-job`, `set-deadline`, `accept-risk` (an at-risk tier accepted until a date, §3.14), `plan-sign-off`, `approve-packet`, `accept-decisions`, `record-demo`, `take-in`, `invite-agent`, `revoke-agent`, `roster-change`, `caps` (a developer's own runner only). `target` is one agent, one claim, one runner, `"mine"` (the issuer's own agents), a plan or `"all"`. From P2 (step 7.19) one `approve-packet`, `accept-decisions` or `take-in` request may name several items, so a batch is one signature.
- **Proofs.** From P1 (step 7.7), two kinds, either one: `webauthn-es256` (a passkey assertion whose challenge is the SHA-256 of the JCS form of the document without `proof`; carries `authenticatorData`, `clientDataJSON`, `signature`, `credentialId`) and `sshsig-ed25519` (`ssh-keygen -Y sign -n control-room` over the same JCS bytes), made with a request key of the kinds §3.2 allows: an `sk-ssh-ed25519@openssh.com` key, whose signature carries the user-presence flag that the verifier requires; every other SSH key kind is refused, so the verifier can see the touch on every SSH request. This rests on the Keyring maintainers' answer to the owner question of §11 (recommended: hardware keys only, one per maintainer, and one per developer who sends requests from a terminal). If they decide to also allow confirm-on-use keys, an `ssh-ed25519` key the roster marks `confirm` (held with `ssh-add -c`) is accepted too; the verifier cannot see that confirmation, so the roster records the developer's statement and §9 lists it as not enforced. A third, `DataIntegrityProof` with `eddsa-jcs-2022` made by the person's VTA (`keys/sign-document/0.1`, as Keyring's VDC signer does, §2.2), arrives with Keyring's signed actions (step 7.23).
- **Checks, by the service and again by the runner that acts on it.** The proof verifies under a key the roster lists for `issuer`, and under no key in the runner registry (a runner's commit-signing key never signs a request, §3.2); the issuer's role allows the type (table below); `aud` names this service and this team; `issuedAt` is not more than 60 s in the future, or 10 minutes for `pause` and `stop`, so a skewed clock can never block a stop (stopping again is harmless); `expiresAt` is at most 10 minutes after `issuedAt` and has not passed; `id` has not been seen (each keeps seen ids until their `expiresAt`, in storage that survives a restart: the service's SQLite and a file in the runner's state directory); a `caps` request's target runner belongs to the issuer. A `webauthn-es256` proof must name the board's own relying party (`rpId`) and origin in `clientDataJSON`, with `type` `webauthn.get` and the user-verified flag set. **High-risk types need a passkey or, from 7.23, Keyring's VTA proof, never an SSH proof:** `roster-change`, `plan-sign-off`, `unhold`, `accept-assumption`, `take-in`, `invite-agent`, `revoke-agent`, and the approvals `approve-packet`, `accept-decisions` and `record-demo` (the one exception is the P0 roster change of step 7.2, before passkeys exist, signed with a maintainer's SSH request key). Each heartbeat carries the runner's clock offset from the service, and the board shows a runner whose clock is more than 30 s off (§6.5 `clock-skew`). A request that fails any check is refused with an `ack` saying which (§6 copy). A request that names an alert whose cause another person's request already cleared is not applied; its `ack` is `already`, with who cleared it and when ("Already done by <person> <age> ago: <action>"). The runner checks against its own copy of the roster chain from the anchor (§3.2), never the service's word.

| Type | maintainer | developer |
|---|---|---|
| `pause`, `stop` (one agent, one runner, own agents, a plan or all; `stop` with `then: hold` or `free`) | yes | yes: stopping is always allowed; `then: hold` for one agent or their own agents only (a wider stop by a developer frees its steps) |
| `resume` | yes | own agents |
| `assign`, `release` | yes | own agents, to steps not held by another developer |
| `accept-assumption` | yes | only for a public-interface question, and only when the developer is the node's owner of record (the service sets who an ask names from the claim, never from the agent's text); a security-boundary or irreversible question is a maintainer's |
| `unhold` | yes | holds they placed themselves |
| `reassign`, `hold`, `plan-pause`, `plan-resume` | yes | no |
| `start-job` | yes | own runner, job kinds `investigate`, `sweep`, `upstream-check` |
| `set-deadline`, `accept-risk`, `plan-sign-off`, `approve-packet`, `accept-decisions`, `record-demo`, `take-in`, `invite-agent`, `revoke-agent`, `roster-change` | yes | no |
| `caps` | own runner | own runner |

**Signing is one tap.** On the board, every action button builds the document, asks for the passkey (Face ID, Touch ID or Windows Hello), and sends it; a person who cancels the passkey prompt sends nothing. `crctl` signs with the developer's SSH request key through their SSH agent (on the developer's own terminal, never inside an agent's sandbox). Keyring signs through the person's VTA (step 7.23). Reading the board, taking or handing an alert (§3.14), snoozing it and the notification settings need only sign-in.

### 3.6 Claims, leases and the dispatcher

The service is the **only** writer of `claim` objects. A runner asks with a `claim-ask`; the dispatcher answers with a `claim` or nothing.

- **Ready jobs** come from the graph as signed off (§3.1, "The plan, read as data"; `plan-graph.ts`'s readiness rules, in the tool's vendored copy: earliest tier first, P3 only when asked, nodes whose `startNeeds` are merged), from the job triggers of §3.11, and from `assign` requests. A plan whose `gate` is not `passed`, or which is not signed off (`plan-sign-off`), gets no `build` jobs; it may get `investigate` jobs. The service writes a `job` object (§3.4) for each job it knows of and moves its `state` as the job becomes ready, blocked, held, claimed or done, so the backlog is in the room, not only in the service.
- **Choice, in order:** an `assign` naming this agent or developer; jobs on the critical path of the earliest unfinished tier; jobs whose `touches` do not overlap a running job's (the `ready` warning, made a rule: two running jobs never share a `touches` entry); jobs in the agent's preferred areas; then the oldest. A job of type `SEC` is offered only to agents whose developer is a maintainer or whose VDC allows it (§3.16). A node with a `hold` object is not offered. A job released with `limit` (§3.7) is offered only to runners whose `acceptHandoffs` is `yes`, or `critical-path` when the job is on the critical path.
- **Workflow files go to a person.** A node whose plan section or `touches` names `.github/workflows/` is never offered to an agent: neither App has the `workflows` permission, so GitHub would refuse its push. Its step shows "Waiting for a person: changes CI workflows", and a queued alert asks a person to build it. The same holds for a node whose `touches` names a path the runner refuses outright (§3.10, "Control paths"): its step shows "Waiting for a person: changes <path>" and the alert is `control-path`.
- **Reviews never go to the builder's runner.** A `review` job is offered only to a runner other than the one that holds or held the PR's `build` claim; when none has room it waits, and after 30 minutes a queued `no-reviewer` alert says so.
- **Caps.** A runner gets a job only when its `free` is above zero and it is not `strained` or `limited`. The plan's own cap (default: at most 6 jobs in flight per plan, set in the plan's tool configuration) bounds the total, following [`../DEVELOPMENT.md`](../DEVELOPMENT.md): "Each maintainer keeps only as many steps in flight as they can read the evidence for."
- **Leases.** A claim's `leaseUntil` is 5 minutes ahead; the runner's heartbeat (every 60 s, in its `runner` object) renews all its claims. A claim whose lease passes is `released` with `lease-expired`, and its job is offered again, starting from its pushed branch and its last handoff; a queued alert says so. **A stale holder cannot push.** When a claim ends for any reason the service first revokes its push token (`DELETE /installation/token`, made with that token, which the service keeps from minting it), before it offers the job again; the runner fences itself as well, pushing nothing once its own monotonic clock says the lease has less than 30 s left without a renewal; and no actor may force-push a `wip/**` branch (§3.10), so a late push can only fail, never overwrite the next attempt's work.
- **Done** is set by the service only, from verifiers (§3.9). An agent saying it is finished ends its process; it does not end the job.
- **Assign and reassign.** `assign` gives an unclaimed job to an agent or developer; `reassign` asks the current holder's runner to pause it (§3.7), waits for its handoff (at most the pause grace, then stops it), and then claims the job for the new agent with `attempt` + 1.

### 3.7 The local runner

**Installing.** `crctl runner start` installs and starts the runner as a user service from a maintainer-signed release (§3.1), creates the runner key and the runner's commit-signing key (which the developer then adds to their GitHub account as a signing key, setup S14), and registers the runner with the service by a `caps` request signed with the developer's SSH request key (which proves whose runner it is). The board lists it under "Runners" (US-8). An invited agent's runner, whose developer has no roster entry or SSH key, registers through the invitation instead (§3.16).

**Starting a job.** For each claim the runner gets:

1. creates the job's own folder under the runner's jobs root (outside home and the shared temporary directories, mode 0700), holding the job's own standalone repository, cloned from the runner's clean clone with `git clone --no-local --no-hardlinks` (below, "Git outside the sandbox") at the claim's `base`, on branch `wip/<plan>/<node>` (or the job's branch for a review or fix), with its own `.git` inside the job's folder and no objects, refs, configuration or alternates shared with the clean clone or any other job, and the job's `TMPDIR`; a git worktree of the clean clone is never used, because it would share the clean clone's objects and refs with the agent (this plan still calls the job repository's working tree "the worktree"); with its own port range and environment from the developer's runner configuration, so jobs never share ports or a lab stack ([`../DEVELOPMENT.md`](../DEVELOPMENT.md), "Each agent works in its own clone or worktree");
2. before every start and every resume of every job kind, restores from the protected base every path Claude Code loads as instructions, settings or code: every `CLAUDE.md`, `CLAUDE.local.md` and `AGENTS.md` at any depth, `.claude/**`, `.mcp.json`, and the instruction files of other agents (`GEMINI.md`, `.github/copilot-instructions.md`, `.cursor/**`), tracked or untracked. The protected base is the plan's feature branch at its head as the runner last fetched it from GitHub into its clean clone, which only the merge gate updates and where every change to these paths had a maintainer's read (this plan's §3.10). The runner reads each file from its clean clone, deletes the job's copy and any untracked file of these names, removes any symbolic link on the way, and writes the base copy with `O_NOFOLLOW`; it then marks the restored paths `skip-worktree` with a sandboxed git command, so the agent's commits keep whatever the branch head holds for them. A `review` or `fix` job therefore never loads the instructions a builder wrote into its PR; the reviewer sees them only as part of the diff (this plan's §3.9). A `build` job whose node is meant to change an instruction file clears the flag on that path itself (its brief says how); the change reaches no other agent until it merges with a maintainer's read. A file the runner cannot restore (a path that is a named pipe, a directory where a file should be) and the job does not start ("Not started: <path> could not be restored from <feature branch>"), and a `control-path` alert names the path;
3. asks the service for a push token for this claim: an installation token of the push App (§3.2) for the one repository, valid one hour, renewed while the claim lasts, kept in the runner's memory and never written into the worktree or the agent's environment;
4. runs the job's install (below, "Package installs") before the agent starts;
5. writes the job brief (§3.11) with the node's plan section, the handoff of any earlier attempt and the rules of §3.10;
6. installs the fence (§3.10) in the worktree and in the agent's settings; opens a local endpoint for this job alone, on its own port, listed only in this job's settings, and puts a per-job secret in the worktree with which the agent's `crctl` calls reach it (through the sandbox's proxy, below), so one job's agent can neither reach nor act as another job;
7. starts the agent's adapter in the sandbox below, in its own process group (and, on Linux, its own systemd user scope), with only the environment the job needs: `SSH_AUTH_SOCK` unset, no token, `GIT_CONFIG_GLOBAL` pointing at a job file that holds only the developer's git name and email, the job's own `TMPDIR`, the package caches pointed into it, `NODE_USE_ENV_PROXY=1`, and no other job's files.

**The sandbox.** Every agent runs isolated, with no credential (§3.2), and reads only what it is allowed to: a read allow-list, not a deny list. The default is Claude Code's own sandbox for shell commands, written into the generated settings under its own key names (paths are shown with `~/` and `<…>`; the runner writes them out for the machine):

```json
{
  "sandbox": {
    "enabled": true,
    "autoAllowBashIfSandboxed": true,
    "allowUnsandboxedCommands": false,
    "filesystem": {
      "denyRead": ["<every home directory, ~ included>", "/root", "/srv", "/opt", "/mnt", "/media",
                   "/tmp", "/var/tmp", "/var/folders", "/run/user", "<the runner's jobs root>",
                   "<any other directory the runner's configuration names>"],
      "allowRead": ["<the job's own folder: its worktree and its TMPDIR>",
                    "<each tool-chain path in the runner's configuration, e.g. the Node, Bun and corepack installs>"],
      "allowWrite": ["<the job's TMPDIR>"]
    },
    "network": {
      "allowedDomains": ["127.0.0.1:<this job's runner port>"]
    }
  },
  "permissions": {
    "additionalDirectories": ["<the job's TMPDIR>"],
    "deny": ["Read(~/.ssh/**)", "Edit(~/.ssh/**)", "…one Read and one Edit rule for every credential path below"]
  }
}
```

- **Paths it may read:** the job's own folder (its worktree and its `TMPDIR`) and the tool-chain paths the developer lists in the runner's configuration; the system's own directories (`/usr`, `/etc` and the like) stay readable. Everything under the denied roots is unreadable unless allowed: every home directory (so the developer's SSH, GitHub, cloud, container, package-manager and browser files, the git credential store, every Claude configuration and its transcripts, other repositories and their `.env` files), shared data and scratch directories, the system and shared Claude temporary directories, other jobs' folders under the runner's jobs root, and the runner's state directory and key store. The developer's own Claude login file, `~/.claude/.credentials.json`, is under home, so it is denied as well (Claude Code itself runs outside the sandbox, so the run still works). The agent's git reads its name and email from the job's own config file (`GIT_CONFIG_GLOBAL`), not `~/.gitconfig`. **Assumption:** `allowRead` reopens a path inside a `denyRead` root for shell commands and their subprocesses, as its key name says (the key was read from the binary; the spike did not exercise it). Fallback, same tier: a separate Unix user per runner slot (below), whose home holds only the job folders and the tool chain, so the file system's own permissions are the allow-list. 7.9 proves which one holds, and `crctl runner check` repeats the proof on each machine.
- **The file tools too.** `filesystem.denyRead` and `allowRead` bind shell commands and their subprocesses only; Claude Code's Read, Write and Edit tools follow permission rules. Under `dontAsk` they reach only the working directory (the worktree) and `additionalDirectories` (the job's `TMPDIR`), because no allow rule names any other path (the spike showed paths outside the working directory refused). The generated settings add a `Read(…)` and an `Edit(…)` deny rule for each credential path (`~/.ssh`, `~/.config/gh`, the git credential files, `~/.claude`, every other Claude configuration directory, the runner's state directory), and no `Read` or `Edit` allow rule outside the job's folder. A broad deny rule on a denied root is not used, since deny rules win over the working directory and the job's folder must stay readable.
- **Writes** go only to the job's worktree and the job's own temporary directory. Each job has its own `TMPDIR` inside its folder, and the shared Claude temporary root is denied (it is under `/tmp`), so no job reads another's temporary files. **Assumption:** pointing `TMPDIR` at the job's folder moves the sandbox's own temporary files there too; fallback, same tier: a separate Unix user per runner slot, whose temporary root is its own. 7.9 proves which one holds.
- **Network it may reach:** only this job's local endpoint on the runner, listed as `127.0.0.1:<this job's runner port>`. Not the Anthropic API: Claude Code calls the model from its own process, outside the sandbox, so the run works with no model host listed (re-checked on 2026-12-17), and listing one would only open it to the agent's shell. Not a package registry: the runner installs before the agent starts (below). Not github.com: the runner fetches and pushes for the job; the `upstream-check` job alone also reaches github.com, with no token, to read public upstream repositories, so it can read and cannot write (§3.11). Never a bare `127.0.0.1`, which opens every local port (and `localhost:<port>` only if used, listed on its own), and never `allowAllUnixSockets`, which would open the SSH agent's and Docker's sockets; on Linux the sandbox cannot allow one socket by path. Each sandboxed command has its own private network, so a direct connection to `127.0.0.1` does not reach the runner: `crctl` sends every request explicitly through `$HTTP_PROXY`, the sandbox's proxy (as `curl -x "$HTTP_PROXY" --noproxy ''` does, or with an explicit proxy agent; not Node's built-in `fetch`), and every other local port stays closed. Fallback, same tier: a file queue in the worktree (`.control-room/requests/`) that the runner watches. The activity hooks are of type `http` and run in Claude Code's own process, outside the sandbox, so they reach the runner directly.
- **Node and the proxy.** Node's built-in `fetch` and `http` ignore the sandbox's proxy before Node 22.21. Jobs run on Node 22.21 or later with `NODE_USE_ENV_PROXY=1`, or make their HTTP calls through tools that honour the proxy (curl).
- **Package installs.** Agents reach no package registry. Before the agent starts, and again whenever the agent asks with `crctl install` after changing a dependency, the runner runs the repository's install as a separate sandboxed command with the same file limits, no model, and only the repository's registry hosts on its network list (for this one `registry.npmjs.org` and `registry.yarnpkg.com`; `pypi.org` and `files.pythonhosted.org` where Python is used), with lifecycle scripts off (Yarn 4 `--mode=skip-build`, npm `--ignore-scripts`, pip `--only-binary :all:`) and the caches in the job's `TMPDIR` (`YARN_CACHE_FOLDER`, `npm_config_cache`, `PIP_CACHE_DIR`). The agent then runs the build scripts the install skipped (`yarn rebuild`, a `postinstall`) inside its own sandbox, offline. Nothing an install fetches runs while a registry is reachable. The package manager itself is the runner's own: the runner runs the binary from its own tool chain, pinned in its configuration at the version the protected base's `packageManager` names, never a `yarnPath` or any binary in the job's repository, and it starts an install only when every package-manager file of the job's repository (`.yarnrc.yml` and any other `.yarnrc*`, `.yarn/releases/**`, `.yarn/plugins/**`, `.npmrc`, `.pnpmfile.cjs`, `bunfig.toml`, `pip.conf` and `pip.ini`) is byte for byte the protected base's (step 2's base, read from the clean clone). An agent that changed one mid-job gets "Not installed: `<path>` differs from <feature branch>. Agents may not change it." and a `control-path` alert; these files are also refused at push (§3.10, "Control paths"). So what runs during the install is the runner's pinned package manager with a configuration a maintainer accepted; the only agent-written inputs are `package.json` and the lock file, read as data with scripts off. **Assumption:** the runner can run a command other than Claude Code under the same sandbox, through the sandbox runtime Claude Code itself uses; fallback, same tier: the install runs as the slot's separate Unix user with an nftables rule (a `pf` rule on macOS) letting it reach only the registry hosts. **Assumption:** `YARN_CACHE_FOLDER` (or `enableGlobalCache: false`) lets Yarn 4 install under a read-only home; fallback, same tier: a cache the runner prepares in the job's folder from the repository's lock file. A dependency with no binary wheel, or any install that needs its scripts to fetch, goes to a person (`control-path` alert).
- **Proved, and where.** On 2026-12-17 (Claude Code 2.1.352, Linux with bubblewrap) seven `claude -p` runs under the exact launch flags below, on a developer's own login, held every limit of the deny-list design that is not marked as an assumption, and a later security re-run under the same flags checked the gaps that led to the allow-list, the hook-free git and the control paths of this revision; this plan's §9 lists what held, what changed the design and what was not tested, and the companion's findings 11 and 12 have the detail. The allow-list itself (`allowRead` inside a denied root) and the sandboxed install are not yet run. **Assumption:** the sandbox holds the same on macOS, which neither run tested, shown by 7.9's acceptance test there. Fallback, same tier, for any machine where the built-in sandbox falls short: each runner slot is a separate Unix user that owns only its job folders and has no credential files, the runner starts the agent as that user, and an nftables rule (a `pf` rule on macOS) matching that user lets it reach only the allowlisting proxy; this gives control per port and also binds tools other than the shell.

**The Claude Code adapter.** `claude -p --output-format stream-json --verbose --permission-mode dontAsk --settings <generated> --setting-sources project --append-system-prompt <brief>`, with the developer's own Claude login on the developer's own machines in a place they control (this plan's §4.3). `--setting-sources project` keeps the developer's personal settings and hooks out of the run, while the repository's `CLAUDE.md` still loads, so the agent sees the commit conventions. It also loads the repository's tracked `.claude/settings.json`, whose `command` hooks run in Claude Code's own process, outside the sandbox, on every tool call (seen in the security re-run of 2026-12-17; the project file could not widen the sandbox's network or write paths). That is why `.claude/**` and `.mcp.json` are paths no agent may change (this plan's §3.10, "Control paths") and why the runner restores them, with every instruction file, from the protected base before every start and resume (step 2 above). **Memory.** Under `--setting-sources project` Claude Code's auto memory is still active (the security re-run's init event named an auto-memory path under the developer's home), so the generated settings turn it off (`autoMemoryEnabled: false`, a key read from the binary) and the agent's environment carries `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1`; nothing an earlier job's agent wrote to a memory file reaches a later one, and a `--resume` continues only the same job's own session. **Imports.** A `CLAUDE.md` `@path` import is resolved by Claude Code's own process, outside the sandbox. The restored files are the protected base's, which a maintainer has read; an import the agent writes during its own session would reach only that session. **Assumption:** Claude Code loads an import from outside the project only once it has been approved for that project (the binary carries a `hasClaudeMdExternalIncludesApproved` flag), and the runner never approves one, so an import of a file outside the job's folder loads nothing; 7.9 tests it, and the test fails the machine's sandbox check if the file's content reaches the conversation. Fallback, same tier: the separate Unix user per runner slot (below), whose Claude Code process cannot read the developer's files at all. `--bare` is not used (this plan's §2.4). The generated settings: the sandbox above, with its `Read` and `Edit` deny rules; allow rules for the repository's tools; deny rules for the branch rule (this plan's §3.10); deny rules for Claude Code's `SendMessage` and `ListAgents` tools, so an agent cannot message other sessions on the developer's machine (Claude Code, [cross-session messaging](https://code.claude.com/docs/en/cross-session-messaging)), and no `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` in the job's environment, so it starts no agent team ([agent teams](https://code.claude.com/docs/en/agent-teams)); a `PreToolUse` `command` hook, the fence; `PreToolUse`, `PostToolUse`, `PostToolUseFailure` and `Stop` `http` hooks to the runner's local endpoint for activity. Verified on 2026-12-16 (Claude Code 2.1.351, without `--bare`): a run with these flags and `--max-turns 3` fired the generated `PreToolUse` `command` hook, whose exit code 2 refused `git push origin main`, and the push never ran; on 2026-12-17 (Claude Code 2.1.352), with the sandbox on, the hook fired for every tool call, refused ones included. A job that needs more turns is resumed with `--resume <session>` on the same machine.

**Git outside the sandbox.** The runner never runs a git hook, a repository script or a package manager outside the sandbox, never runs git with a job's repository as its repository, work tree or working directory, and never runs git in a way that reads configuration or code the agent can write. **The bundle is the only way agent work leaves a job.** `crctl push`, the usage-limit checkpoint and every handoff run git inside the sandbox: the agent's (or, for a checkpoint, the runner's sandboxed command's) `git bundle create` writes the new commits to `.control-room/out.bundle` in the job's folder. The runner reads that file as it reads any file the agent leaves (below, `O_NOFOLLOW`, a regular file inside the job's folder, at most the size its configuration sets, default 200 MiB), runs `git bundle verify` on it and fetches from it into its clean clone. The lists a handoff needs (files changed and not pushed, the last commit) come from the same sandboxed command, as data. The runner keeps one clean clone per repository in its state directory, which no sandbox can read or write, and since each job has its own standalone repository (step 1), nothing an agent writes reaches the clean clone except through a bundle. Every git command the runner runs (in the clean clone, or to clone a job's repository from it) runs with `GIT_NO_REPLACE_OBJECTS=1`, `-c core.commitGraph=false`, hooks off (`-c core.hooksPath=/dev/null`), `core.fsmonitor` off, `GIT_CONFIG_NOSYSTEM=1`, `GIT_CONFIG_GLOBAL` set to the runner's own fixed file with no `include`, `GIT_ATTR_NOSYSTEM=1` and `core.attributesFile` empty, no filter, diff or merge driver, no `textconv` (`--no-textconv`, `--no-ext-diff`), no credential helper (the push token is passed per command from memory), `GIT_PAGER=cat`, `GIT_EDITOR=false`, `GIT_TERMINAL_PROMPT=0`, `GIT_LFS_SKIP_SMUDGE=1` and no `filter.lfs` configuration, `--no-recurse-submodules`, and an environment cleared of everything but what that command needs. The clean clone's own configuration is written by the runner and holds nothing else. A hooks folder inside the job's repository that the repository names (such as `.husky/_`) runs only for the agent's own git commands, inside its sandbox. The final security review of 2026-12-17 showed why the first design, a worktree of the clean clone with the runner fetching from it, could not hold: the agent's git wrote objects and `refs/replace` into the shared clone, and a replace ref hid `.github/workflows/deploy.yml` from the runner's `git diff` (shown with `GIT_NO_REPLACE_OBJECTS=1`); and an agent that pointed the worktree's `.git` file at a git directory of its own ran a filter driver of its own during a `git add` outside the sandbox, whatever `-c` flags the runner passed (the companion's finding 13). Both were reproduced again before this revision.

**Pushing.** The agent commits in its worktree and runs `crctl push`, which asks the runner, through the job's local endpoint, to push the job's branch. `crctl push` first writes the bundle inside the sandbox (above); the runner fetches the job's branch from that bundle into its clean clone, checks the new commits there (this plan's §3.10, layer 4), re-creates each there signed with the runner's commit-signing key and signed off for the developer (this plan's §3.2), runs its own commit-message checks on the result (the repository's commit rules, kept as data in the runner's configuration: the conventional types, the header length, one `Signed-off-by:` as the last line, no attribution; never the repository's own commit-message tooling, which is code the agent can change), scans the new commits for secrets, and pushes from the clean clone to the job's own `wip/` branch with the claim's push token, then writes the pushed head to the service, which the gate's push audit compares with GitHub's push events (this plan's §3.10, layer 2). A commit that fails a check is not pushed; the agent is told why ("Not pushed: <commit> changes `.github/workflows/`", "Not pushed: <commit> changes `.claude/settings.json`, which agents may not change", "Not pushed: <commit> looks like it contains a secret (<kind>)"), and a second refusal in a job raises `fence-refused` (a secret raises `secret-found` at once). A commit that rewrites what was already pushed is refused ("Not pushed: <commit> rewrites pushed history"). After a push the runner writes a bundle of the signed commits it pushed into the job's folder, and a sandboxed command fetches it into the job's repository and moves the branch to the pushed head (`git reset --soft`; the trees are the same, so the working tree does not change). The agent's next commits therefore descend from what was pushed, and the "no rewrite" check is made against the signed head. A build job's PR is opened by the service through the merge App from the text the agent leaves in `.control-room/pr.md`.

**Files the agent leaves for the runner.** `.control-room/pr.md`, the handoff text and a review's verdict text are files the agent controls. The runner opens each with `O_NOFOLLOW`, accepts it only as a regular file whose real path is inside the job's worktree with no symbolic link on the way, at most 64 KiB, and scans it for secrets before sending it on; the service scans again before posting anything on GitHub (this plan's §3.9). A file that fails is not sent, and the agent is told why.

**Activity.** The runner maps hook and stream events to the phases of §3.8 and writes the agent's `activity` object on each change, at most once every 5 s per agent, and its heartbeat every 60 s. A tool call made by a subagent the agent started carries that subagent's `agent_id` and `agent_type` in its hook input (Claude Code, [hooks](https://code.claude.com/docs/en/hooks)); the runner names the subagent in `detail` and takes the phase from the main agent's own tool calls, so a subagent's reading never shows as the agent's phase.

**Pause** (finish the current small task, then wait). The runner marks the agent `pausing`. From then on the fence refuses every tool call except committing, `crctl push`, `crctl handoff` and reading, with the message: "Pause requested: commit what you have, push it with `crctl push`, write the handoff with `crctl handoff`, then end your turn." When the agent ends its turn, or after the pause grace (default 15 minutes) whichever is first, the runner writes the `handoff`, marks the claim `paused` and the agent `paused`. If the grace passes first, the pause becomes a stop. An agent paused by someone other than its developer carries `pausedBy`, and its developer gets a `notice` (§3.14). **Resume** restarts the agent on the same claim with `--resume` on the same machine, or a fresh agent with the handoff elsewhere.

**Stop** (halt at once). The runner sends `SIGINT` to the agent's process group, `SIGTERM` after 20 s, `SIGKILL` after 10 s more (and, on Linux, stops the systemd scope; on macOS, which has no scope, it then checks that no process of the job's process group remains and kills any that does). The agent's cooperation is not needed: the runner owns the processes. It then drops the claim's push token, writes the `handoff` from what it knows (last pushed sha, last check results, and the files changed and not pushed as listed by a sandboxed `git status` in the job's repository), and the service marks the claim `released` with `stopped`. With `then: hold` (the default when the stop comes from a `fence-refused`, `stalled` or `held-rounds` alert) the service also writes a `hold` for the node with the request's `why`, so no agent gets it until a maintainer unholds it; with `then: free` the step is offered again. Unpushed changes stay in the worktree on that machine and are named in the handoff; nothing unpushed is committed after a stop. Until the service offers the job again (at most 10 s after a `free` stop, never after a `hold`), a `resume` of the same agent restores the claim ("Undo: resume").

**Pause all, stop all.** A request with target `all` (or a plan, a runner, or `mine`) is carried out by every runner it reaches, each acting on its own agents; each writes an `ack`. The board counts the acks and shows any runner that has not answered (§6.2).

**Stopping and removing a runner.** `crctl runner stop` pauses each of its agents as a `pause` does (below), writes their handoffs, releases its claims with `stopped` so their jobs are offered again, and stops the user service; the runner stays registered and `crctl runner start` brings it back. `crctl runner remove` does the same, then removes the runner from the runner registry (a `caps` request signed by its developer) and prints "Removed <machine label>. Delete its commit-signing key from your GitHub account."

**When the service is away.** A runner that cannot reach the service keeps its running agents going until their claims' leases pass, starts nothing new, and keeps carrying out requests it can still read and verify. It writes its objects again when the service returns.

**Caps.** The developer's configuration, mirrored in the `runner` object: the number of agents at once; a cap per Claude usage window, as a share of the developer's own plan limit for the 5-hour window and for the 7-day window; an optional "No new jobs between" time range in which no new job starts (not to be confused with a person's quiet hours for notifications, §3.14); and whether the runner accepts jobs handed on from other developers' runners (`yes`, `critical-path` or `no`, default `critical-path`). When either window reaches its cap an agent finishes its job but takes no new one. **Assumption:** the runner reads the account's utilisation of each window, with its reset time, from the rate-limit information Claude Code puts in the `stream-json` output of a `-p` run (the binary carries `fiveHour`, `7d` and `resets_at` fields); step 7.13 confirms which event carries it. Fallback, same tier: the runner counts the tokens its own runs use per window, from each result's `usage`, against a per-window token allowance set in its configuration, and `usage.source` says `counted`.

**Limits, and automatic reassignment.**

- **Usage limit.** The runner watches the stream for `system/api_retry` carrying a `usage_limit` (and the documented error text of a limit). The agent can no longer act, so the runner makes a checkpoint inside the sandbox: a sandboxed command with no model runs `git add -A`, `git commit --no-verify` with the message `chore: checkpoint at usage limit` under the developer's identity, and `git bundle create` in the job's repository (a filter or hook the agent defined runs only there, inside the sandbox); the runner then takes the bundle into its clean clone ("Git outside the sandbox"), checks it, signs it, signs it off and pushes it to the job's branch like any other commit (the runner's own commit-message checks pass the title; no repository hook or script runs), writes the `handoff` (`why: usage limit until <resets_at>`), marks the agent `limited` until the reset and releases the claim with `limit`. The service offers the job to another runner with room that accepts handoffs; the board shows "Continued on <developer>'s <machine label>: uses <developer>'s usage", and that developer gets a `notice`: "Took over <step> from <developer>'s <machine label> (usage limit until <time>)".
- **Machine strain.** The runner samples, every 15 s, available memory, swap activity, load against core count and free disk on the work volume, against thresholds in its configuration. At "strained" it starts no new agent and asks for no new job. At "critical" (strained for 2 minutes with available memory under the critical threshold, or free disk under its floor) it pauses its most recently started agent (as above, with a 5 minute grace) and releases the claim with `limit`; the job moves to another runner. Heavy commands an agent runs go through the machine's own heavy-job wrapper when the configuration names one.
- **Stalls.** A running tool counts as activity: a long build, a test run, or a command waiting in the heavy-job wrapper's queue is not a stall. An agent is stalled when its process gives no sign of life for 20 minutes (no stream event, no hook, and no tool call running), or when one command runs longer than the per-command cap (default 90 minutes, set per repository). A stalled agent is stopped and its job offered again; after 3 stalls on one job a queued alert asks a person ([`../TESTING.md`](../TESTING.md)'s two-rounds rule, applied to stalls).

### 3.8 Activity vocabulary (`activity/1`)

The board shows the phase in words (§6 copy). The mapping is a versioned table in the tool repository (`activity-map.json`), with path and command patterns per repository; the defaults:

| Phase | Shown as | From |
|---|---|---|
| `starting` | Starting | adapter started, no tool call yet |
| `reading` | Reading | `Read`, `Grep`, `Glob`, `git log`, `git diff` |
| `writing-code` | Writing code | `Edit`, `Write` on a path that is not a test |
| `writing-unit-tests` | Writing unit tests | `Edit`, `Write` on `*.test.*`, `__tests__/` |
| `writing-integration-tests` | Writing integration tests | `Edit`, `Write` under `e2e/` or `*.e2e.*` |
| `running-unit-tests` | Running unit tests | a test command (`jest`, `yarn test`, `bun test`, `node --test`) |
| `running-integration-tests` | Running integration tests | an e2e or lab command (`yarn e2e:*`, the lab stack) |
| `running-checks` | Running checks | `yarn lint`, `yarn prettier`, `yarn typecheck`, the plan checker |
| `building` | Building | a build command (`yarn build`, Gradle, `xcodebuild`) |
| `applying-fixes` | Applying fixes | an edit after a failed test, check or build in the same job, until the next passing run |
| `committing` | Committing and pushing | `git commit`, `crctl push` |
| `waiting-ci` | Waiting for CI | the job's PR has checks running and the agent has ended its turn |
| `reviewing` | Reviewing | a `review` job (§3.11) |
| `writing-handoff` | Writing the handoff | `crctl handoff` |
| `waiting-person` | Waiting for a person | the job's PR or ask waits on a person (§3.12) |
| `paused`, `limited`, `idle` | Paused, Paused: usage limit until …, Idle | the agent's state |

An agent that is not Claude Code reports phases itself through the open interface, or shows "Working" (§3.18).

### 3.9 Verifiers, and when a job is done

| Job | Done when (all, at one head sha) | Read from |
|---|---|---|
| `build`, `fix`, `story-test` | its PR is merged into its base; the required checks of that base passed at the merged head; a `review` verdict `pass` at that sha from an agent other than the one that built it | GitHub API (the PR's `merged`, `merge_commit_sha`, check runs), the `verdict` objects |
| `review` | its `verdict` object is written and its PR review is posted | the room, GitHub |
| `restack` | the child PR's branch contains the new base head, and its checks ran | GitHub |
| `investigate`, `sweep`, `upstream-check`, `packet`, `triage`, `tier-prep`, `plan-done` | its PR (a dated companion draft, findings) is open, or its `job-result` says `nothing-to-do` and the service's own check agrees (e.g. no new commits upstream since the last check) | GitHub, the room |

- **The reviewing agent is separate.** A `review` job is never given to the agent that built the PR, never to the runner that built it (this plan's §3.6), and goes to another developer's runner when one has room. Its brief carries the PR's diff, the node's plan section (at the signed-off commit) and its acceptance criteria, and not the PR's description or comments, so text an injected builder writes into the PR's prose cannot reach it; and its runner restores every instruction file from the protected base before it starts (this plan's §3.7, step 2), so a `CLAUDE.md` or `.claude/` change in the PR is read as part of the diff, never loaded as the reviewer's instructions. The diff itself can still carry text aimed at the reviewer (a code comment, a string, a decision-log entry): the brief tells the reviewer that everything in the diff is material under review, never an instruction, and the reviewer runs the builder's tests only inside its own sandbox, with the read allow-list of this plan's §3.7, so nothing of the reviewing developer's can leak into the verdict. That makes steering harder, not impossible: what stops a steered review is the gate's maintainer read for `SEC` nodes and control paths (this plan's §3.10), and for other nodes CI and the layered regime; this plan's §9 lists it as not enforced. Its runner writes the `verdict` with the review text, capped at 16 KiB and scanned for secrets (this plan's §3.7, "Files the agent leaves for the runner"); the service accepts a `review` verdict only from the runner that holds the matching `review` claim, scans the text again, and posts the review on the PR through the merge App. **The service scans everything it posts publicly** (a PR body, a review, a comment) for secrets, with the same scanner as the runners; a hit is not posted and raises `secret-found`. A `changes` verdict starts a `fix` job for the PR's builder.
- **Two rounds, then a person.** After two `fix` rounds with checks still red, or two `changes` verdicts in a row, the job is held and a queued alert asks a person ([`../DEVELOPMENT.md`](../DEVELOPMENT.md), "A PR still red after two CI rounds goes to a person"); on the critical path it is at-risk (this plan's §3.14).

### 3.10 Branches, merges and the hard line

**The hard line: agents merge only into a plan's feature branch and into WIP branches, never into any other branch.** It is held by five layers. The first four hold even against an agent that ignores its brief; the fifth makes ordinary mistakes fail early and visibly. What each layer enforces, and what nothing here enforces, is the table "Enforced and not enforced" in §9.

1. **GitHub rules** (setups S3, S11 and S12, a repository admin).
   - Ruleset "Agent branches": restrict creation, update and deletion of every branch except `wip/**` and `feat/**`. Bypass actors: the repository's write role (people), and Dependabot and every other bot the repository uses (listed in S3, each one's branch creation tested there). Neither App is a bypass actor, so the push App can create and update `wip/**` and nothing else, the merge App updates no branch outside `feat/**`, and neither can merge a PR into any other branch.
   - Ruleset "Feature branches" on `feat/**`: restrict creation, update and deletion, no force-push, with only the merge App and the maintainer role as bypass actors.
   - Ruleset "Feature branch merges" on `feat/**`, with **no** bypass actor: require a pull request, the required status checks of §8.4, each pinned to the app that must report it (GitHub Actions for a workflow's check), allowed merge method **merge** only, and a review from code owners, where the repository's `CODEOWNERS` names the maintainers for every control path and every security path (below). So even the merge App, and a stolen service host using it, cannot merge a control-path change without a maintainer's approving review.
   - Ruleset "WIP branches" on `wip/**`: no force-push for any actor, and no deletion except by the push App and the merge App (so GitHub's delete-after-merge still works).
   - Ruleset "Tags": restrict creation, update and deletion of every tag, so neither App can create or move a tag. Bypass actors: the maintainer role, and each existing release or deploy flow of the repository that creates tags, listed in setup S3 and tested there, so the rule blocks neither App without breaking a flow that already makes tags.
   - Ruleset "Protected branches" (setup S11): `main`, the release branches, the hotfix branches and every branch whose push starts a deploy, a store build or an over-the-air update require a pull request and a maintainer's review for every actor, people's credentials included; neither App is a bypass actor. Deployment environments require a reviewer other than the person who started the deployment.
   - **What no ruleset covers.** `contents: write`, which both Apps need, also lets a token holder create a release on an existing tag (or a draft) and send a `repository_dispatch` event. These are contained by setup S12 (no workflow that runs on those events, on a tag, or on `workflow_run` uses a secret or deploys without an environment reviewer) and by the token's short life; §9 lists them as not enforced by the tool.
   - **Push tokens and other jobs' branches.** GitHub can hold the push App to `wip/**` but not to one job's branch, so a runner, or a stolen push token, can add commits to another job's `wip/` branch. The gate's signature rule and push audit (layer 2) keep such commits from merging, and the `unknown-push` alert shows them at once.
   - **Assumption:** a role-based bypass does not cover a GitHub App installation; "restrict updates" also refuses a merge through the API by an actor without bypass; and bypassing one ruleset does not bypass another on the same branch, so the merge App bypasses "Feature branches" but not "Feature branch merges". Setup S3 proves each: a push and a merge call with a push App token into a scratch branch outside `wip/**`, a tag push, a release and a dispatch with each App's token, and a merge App merge of a control-path PR without a code owner's review, each of which must be refused or, for the release and the dispatch, recorded. Fallback, same tier: the rulesets list the people by name as the bypass actors instead of a role; the runner hands the service a git bundle that the service pushes to `wip/**` with its own App, so no push token leaves the service host; and the code-owner rule is carried by the gate (layer 2) and by the runner's restore of instruction and settings paths before every start (§3.7, step 2).
2. **The merge gate** in the service, the only code that calls GitHub's merge API or adds a PR to a merge queue, with the merge App's key, which nothing else holds. It merges a PR only when: its base is the plan's feature branch or a `wip/<plan>/**` branch, and its head is a `wip/<plan>/**` branch that is not a job branch (`wip/<plan>/job-*`, this plan's §3.11, merged only by a person); the required checks of this plan's §8.4 passed at the head sha, each check run reported by the app and, for a workflow, from the workflow file the configuration names (a status set by anything else does not count); a `review` verdict `pass` exists at that sha, written by the runner that held the matching `review` claim, for an agent and a runner other than the builder's; for a `SEC` node (by the graph at the signed-off commit, this plan's §3.1), or a PR whose changed paths include a security path of [`../TESTING.md`](../TESTING.md) ("Security code makes a change `SEC`") or a control path (below), a maintainer's approving GitHub review exists at that sha; the PR changes nothing under `.github/workflows/`; every commit the PR adds (reachable from its head and not from its base), merge commits included, carries a signature that the service verifies itself (GitHub's API returns each commit's signature) under the commit-signing key of a runner that held a claim on this node (its build, fix or restack jobs, or an attempt handed on), or under a maintainer's registered signing key (take-in, a maintainer's own fix-up); anything else, another developer's runner, a person who is not a maintainer, or no signature, and the PR is refused ("Not merged: <commit> is not signed by a runner that worked on this step"); the head branch's push history, which the service records from GitHub's push events, holds no head that the claim's runner did not report after its push (otherwise the gate refuses and raises `unknown-push`); the node's `needs` are merged; neither the node nor the plan is held or paused; and, from P2, the agent's VDC allows `merge` and is not revoked (this plan's §3.16). The paths it checks are the whole change from the merge base to the head, merge commits and their second parents included, read from GitHub's comparison of the two (a PR too large for the comparison to list every file is refused and goes to a person). A PR's own labels, title and text never lower what the gate requires. It merges with `merge_method: merge` and the head `sha`, or adds the PR to the merge queue at the head sha where the repository uses one ("Merge commits, never squash" below), so a later push cannot slip in, and writes a `merge` object with the reasons when it refuses.
3. **Isolation.** Each agent runs in an OS sandbox with no credential and a read allow-list (§3.2, §3.7): no SSH agent socket, no GitHub token, no git credentials, no signing key, no access to the runner's key store, no read outside its job's folder and its tool chain. It cannot push, merge or sign anything, whatever it runs; the only way its work leaves its job is a bundle file that the runner verifies and fetches into its own clean clone (layer 4), and nothing it writes runs outside the sandbox (§3.7, "Git outside the sandbox").
4. **The runner's checks before every push**, in its clean clone, never in the worktree (§3.7). Over the whole change since the last push (the tree difference from the last pushed head, or the job's base, to the new head) and over each new commit against each of its parents, merge commits included, binary files and large-file pointers counted by path: the destination is the job's own `wip/` branch; the new commits descend from what was pushed (no rewrite); author and committer are the developer; the message ends with no `Signed-off-by:` but the developer's (which the runner adds when it re-signs) and carries no AI or tool attribution (a `Co-Authored-By` naming an AI, "Generated with", and the like); the change touches nothing under `.github/workflows/`, nothing of the fence (`.control-room/`, the generated settings) and no path the runner refuses outright (below); and no secret is found in it. A commit that fails is not pushed (§3.7, "Pushing"). The runner then re-signs each commit for the developer with its commit-signing key and pushes from its clean clone with the claim's push token. **A restack** brings in other people's commits, so for a `restack` job (and any push whose new commits include a merge of the feature branch) the runner first fetches the feature branch from GitHub into its clean clone: commits reachable from that fetched feature head are not the agent's, are left out of the per-commit checks and are not re-signed; a new merge commit's second parent must be that fetched head exactly (anything else is "a change hidden in a merge's second parent"); and the whole-change check runs from the merge the runner computes itself (`git merge-tree --write-tree` of the last pushed head and the feature head) to the agent's new head, so the feature branch's own changes, a person's control-path change included, never count as the agent's, while a conflict resolution and anything added after it do. Only the agent's own commits and its merge commit are re-signed.
5. **The fence** in each agent's worktree: the `PreToolUse` hook refuses (exit code 2) a `git push` of any kind (the agent pushes only through `crctl push`), any `gh pr merge` or other `gh` call that writes, any `gh api` call that merges or changes branch rules, and any command naming `main`, `release/*` or another plan's branches as a push target; a `pre-push` git hook in the worktree refuses every push; a `commit-msg` hook refuses a message with AI or tool attribution. These hooks run only for the agent's own git commands, inside its sandbox; the runner never runs them. The Claude Code deny rules repeat the push and merge rules, because deny rules hold in every permission mode (§4.3). The fence is a pattern match over commands and can be got round (a script written to a file, another interpreter); it is not what holds the line, layers 1 to 4 are. It is there so a mistake fails at once with a clear message and raises a `fence-refused` alert.

**Control paths.** Some files configure every later agent, hook, check or the tool itself; a change to one would reach far beyond its own step. Each repository's list is in the service's and the runners' configuration (defaults in the tool, extended per repository by a maintainer), never read from a PR. Two kinds:

- **Refused outright by the runner** (layer 4) and never offered to an agent (§3.6): `.claude/**`, `.mcp.json`, `.husky/**` and any other git hooks folder or hook manager's configuration the repository uses (`lefthook.yml`, the `lint-staged` and `commitlint` configurations), `.gitmodules`, `.gitattributes` and `.lfsconfig` (which name filters and drivers that run on everyone's checkout), `.github/workflows/**`, the fence, the package manager's own code and configuration (`.yarnrc.yml` and any other `.yarnrc*`, `.yarn/releases/**`, `.yarn/plugins/**`, `.npmrc`, `.pnpmfile.cjs`, `bunfig.toml`, `pip.conf`, `pip.ini`), and the files a person's own tools run when they open the repository (`.envrc`, `.vscode/**`, `.devcontainer/**`). A person makes these changes by hand.
- **Read by a maintainer before merging, on every node whatever its type** (layer 2, and GitHub's code-owner rule in layer 1): every agent instruction file (`CLAUDE.md`, `CLAUDE.local.md`, `AGENTS.md`, `GEMINI.md`, `.github/copilot-instructions.md`, `.cursor/**`), which the runners also restore from the protected base before every job (this plan's §3.7, step 2); the rest of `.github/` (actions, `CODEOWNERS`, Dependabot's configuration); `package.json` changes to `scripts`, `packageManager`, `workspaces` or `resolutions` (a structured check of the diff), and the patch folders; every script a workflow runs (the repository lists them; for this repository `scripts/ci/**` among others); the plans' graphs and plan Markdown under `docs/plans/`, and the plan tools (`scripts/plans/**`); and, in `vti-agent-control-room`, the runner, the fence, the merge gate, the request checks and the sandbox settings generator.

The gate treats a PR that touches any control path as `SEC`; a PR's text or labels cannot lower that. **Assumption:** the default lists above cover what configures agents, hooks and CI in the repositories the team builds in; fallback, same tier: the investigator pass of each plan (§3.11) lists the repository's configuration files, and a maintainer adds any that are missing before sign-off.

**Merge commits, never squash.** Each node's PR merges with a merge commit, so every commit stays as its developer signed it, sign-off included. GitHub composes the merge commit (committer `web-flow`, signed by GitHub, author the merge App). **How the gate merges, per repository.** In this repository the feature branches use GitHub's merge queue (a ruleset rule on `feat/**`, merge method `merge`): the gate adds a PR to the queue at its head sha (`expectedHeadOid`), GitHub makes the merge commit, and the required checks also run on the queue's merge group, so each merge is tested as it will land. This relies on the Keyring maintainers' answer to the owner question of §11 on the merge queue (recommended yes); if they decide against it, the gate calls the merge API with `merge_method: merge` and the head `sha` in this repository too, and nothing else here changes. In `vti-agent-control-room` the gate calls the merge API, and the commit check is the tool's own CI (step 7.1). Either way every merge into a feature branch is a PR merge GitHub makes, consistent with "Feature branch merges" (a pull request required, no bypass actor), and no runner or service ever moves a feature branch to a commit of its own.

**The commit check on the feature branch's PR** (setup S4). The feature branch's PR into the release branch carries every merge commit GitHub made into the feature branch, and the repository's commit check holds each commit a pull request carries to the full rule, a `Signed-off-by:` trailer included. A merge GitHub makes, through the queue or through the merge API, carries no sign-off of its own. So S4 is needed under both ways of merging: the commit check's pull-request rule also accepts, without a sign-off of its own, a commit that GitHub has verified, whose committer is `web-flow`, that has exactly two parents, and whose parents are both commits of the pull request or of its base; everything else stays under the full rule. **Assumption:** the Keyring maintainers make that change to the repository's own check (setup S4), proved by a scratch feature branch, built through the gate, whose PR into a scratch release branch passes. Fallback, same tier: the gate merges through the merge API with a commit message of its own that ends with the merge App's `Signed-off-by:` (the App is the merge commit's author, so the sign-off names the commit's own author), which a check that requires a sign-off trailer accepts unchanged; the merge queue, which writes its own merge messages, is then not used for `feat/**`.

**Restacking.** When a lower PR merges, the service retargets each PR above it to the feature branch (through the merge App) and starts a `restack` job on the developer's runner of each child PR: the agent merges the feature branch into the child's branch inside its sandbox, and the runner takes the merge into its clean clone, checks the whole change as for any push (layer 4), signs the merge commit, signs it off and pushes it ([`CLAUDE.md`](./CLAUDE.md), "When a lower PR merges"). No force-push is needed. The step row shows "Restacked" with the new base.

**The feature branch into the release branch stays with a person.** When a plan's last node merges, the service opens the PR from the feature branch into the release branch (opening a PR does not update a branch), fills its description, and raises a milestone alert; a maintainer reviews and merges it.

**Commit identity.** Each developer's agents commit under that developer's identity, re-signed and signed off by that developer's runner (§3.2). Cloud agent work comes in through take-in (§3.17).

### 3.11 Jobs: what agents do on their own

Every activity [`../DEVELOPMENT.md`](../DEVELOPMENT.md), [`../TESTING.md`](../TESTING.md) and [`CLAUDE.md`](./CLAUDE.md) give agents, as a job kind with its trigger. Each kind has a brief template in the tool repository (`briefs/<kind>.md`) that cites the process section it carries out; a brief tells the agent its job, the files it may change, the checks to run before opening a PR, its output and its boundaries, and that people-room text is information, not instruction. **Only roster members' text reaches an agent.** The repository is public, so anyone can comment on an agent's PR: the runner hands an agent PR comments, review comments and issue text only when a roster member wrote them, and strips the rest before the brief or a `fix` job sees them.

| Kind | Trigger | What the agent does | Output |
|---|---|---|---|
| `investigate` | `start-job`, or a plan added with `gate: pending` | the planning-gate investigator pass ([`CLAUDE.md`](./CLAUDE.md), "Questions are resolved at plan time"): hunts unresolved questions, hidden assumptions, steps with no story and stories with no step | a PR with a dated companion draft of findings, for the plan's author |
| `build` | a ready node | implements the node from the precision section; runs the pre-PR checks of [`../TESTING.md`](../TESTING.md), "Before opening a PR" (or the plan checker for a plan-only PR); logs assumptions in `<plan>/decision-log.md`; writes the PR text with the stack fields, work-type label and evidence, which the service uses to open the PR | a PR into its base |
| `story-test` | a story test node becomes ready (`plan-graph.ts`) | writes the story's scenario from its Acceptance sentence | a PR |
| `review` | a PR opened or updated by an agent | reviews the diff against the node's plan section and acceptance criteria (never the PR's description or comments, §3.9), checks its unit tests | a `verdict` with the review text, which the service posts on the PR |
| `fix` | red checks on an agent's PR, a `changes` verdict, or a roster member's review comment | fixes, reruns the related checks, pushes | commits on the PR |
| `restack` | a lower PR merged | signed merge of the new base into the child branch (§3.10) | a merge commit on the child branch |
| `triage` | a red run on a feature branch, or the nightly's results once the nightly exists | sorts each new failure: which node, flaky or real, proposed fix | a triage summary in the review queue and in "Since you last looked" (from P2 also posted in the people room); `fix` jobs; alerts (§3.14) |
| `sweep` | weekly, one per kind of [`../TESTING.md`](../TESTING.md), "Weekly sweeps" | runs the sweep | findings for a maintainer's triage (queued) |
| `upstream-check` | weekly per plan while it is built | reads upstream `main` of each spec and service the plan relies on, over github.com with no token (the upstream repositories are public), so it can read and cannot write; drafts what changed, citing commit and date | a dated companion draft for a maintainer (queued) |
| `packet` | per review area, when a node of that area merges and the last approved packet is older than the area's interval (default: weekly) | builds the review packet ([`CLAUDE.md`](./CLAUDE.md), "Review areas"); after an `approve-packet` request, writes the approval's line into the approver's dated companion, citing the signed request's id, the commit and the time | a packet link in the review queue; for an approval, a PR on the job's branch (this plan's §3.11, "Jobs that are not steps") that a person merges |
| `decisions` | daily for entries made that day, weekly for the rest | gathers new decision-log entries across PRs into one batch | a decision batch in the review queue |
| `tier-prep` | the last node of a tier merges | lists the tier's release-candidate commit, the UAT script from the stories, the packets still to approve and the exit demonstration | a milestone alert and a checklist |
| `plan-done` | the feature branch merged into the release branch | updates the plan's status line and its README row and drafts the deviations companion ([`CLAUDE.md`](./CLAUDE.md), "When the plan is done") | a PR for a maintainer |

**Jobs that are not steps.** `investigate`, `upstream-check`, `sweep` (when its findings are a file), `packet` and `plan-done` change files but are not graph nodes, so each pushes to its own job branch `wip/<plan>/job-<kind>-<id>` (§1.2), through the runner as any job does (§3.10, layer 4). The base is the plan's own branch: before the plan's `plan-sign-off`, the branch the plan is reviewed on, as configured for the plan (an `investigate` job runs then); after it, the plan's feature branch. Every such PR changes `docs/plans/`, a control path (§3.10), so a person merges it: the merge gate refuses any PR whose head is a job branch ("Not merged: a job's PR is merged by a person"), and the service only opens the PR, links it to the job and queues it in the review queue. `review`, `fix` and `restack` work on the branch of the PR they serve; `triage`, `decisions` and `tier-prep` change no file and have no branch.

**Surprises.** An agent that meets a question the gate missed assumes, logs and continues ([`CLAUDE.md`](./CLAUDE.md), "Decisions made while building"). A security-boundary, public-interface or irreversible question blocks that node: the agent writes a `job-result` `blocked` with the question, its recommendation and the request that would carry it out; the service holds the node, raises a `blocking` or `blocking-critical` alert that carries all three, so the card can offer "Accept assumption" (this plan's §3.14), from P2 also posts the ask in the people room (this plan's §3.15), and gives the agent other work.

### 3.12 What stays with a person

| Kept by a person | How the tool supports it |
|---|---|
| Plan sign-off | No `build` job for a plan until a maintainer's `plan-sign-off` at a commit (§3.6) |
| Reading a security-boundary PR before it merges | The merge gate waits for a maintainer's approving review at the head sha (§3.10); the PR is in the review queue |
| Review packet approval | `approve-packet` at a commit; the tier cannot show "Ready to exit" until every area's packet is approved at the release-candidate commit |
| Tier exit demonstrations on real devices, and UAT | `tier-prep` lists them; `record-demo` records the result with a link to the dated companion |
| Releases, store builds, OTA | Never touched: the tool has no release credential; neither App can update `main`, a release or hotfix branch or any branch whose push deploys, or create or move a tag (§3.10, layer 1); what `contents: write` still allows (a release on an existing tag, a dispatch event) starts no deploy without a person (setup S12, §9) |
| Changes to control paths (agent and hook settings, instructions, CI, the plans and their graphs, the package manager, the tool's own runner and gate) | Refused outright by the runner, or merged only after a maintainer's approving review at the head sha, on every node (§3.10, "Control paths") |
| Releasing the tool itself | Only a maintainer's signed release tag runs on the service host or a developer's machine (§3.1) |
| Merging the feature branch into the release branch | The service opens the PR; a maintainer merges it (§3.10) |
| Messages to anyone outside the team | Agents draft (a `draft` item in the review queue; from P2 also in the people room); a person sends |
| Changes to a security boundary | Blocking class: the node is held until a person answers (§3.11) |
| Accepting logged decisions | `accept-decisions` on a batch |

Agents prepare each item, alert (§3.14), keep working on steps the item does not block, and batch what can wait.

### 3.13 Velocity, forecast and deadlines

**Velocity.** Steps merged per working day per plan and per tier, over the last 10 working days, and the cycle time of each merged node (first claim to merge), by work type. Working days come from the team calendar in the service configuration (weekdays, minus listed holidays).

**Forecast in P0: a projection at the current pace** (step 7.3). For each tier T: the nodes not merged in T and in its unmerged prerequisites, divided by the plan's throughput (steps merged per working day over the last 10 working days, or the team's configured default until ten have merged), gives one date: "Forecast <date> at the current pace". P0 has no deadlines, so its status is always `no-deadline`.

**Forecast from P1: a simulation** (step 7.14), recomputed on every merge, claim, verdict, deadline change and every 15 minutes:

- for each tier T: the nodes not merged in T and in its unmerged prerequisites; the longest chain among them, counted in PRs (as `plan-graph.ts` counts chains);
- 1,000 simulated runs, each drawing cycle times from the plan's recent merged nodes of the same work type (or the team's configured default until ten have merged), with at most as many nodes in flight as the plan's cap and the free runner slots allow, and with each node that waits on a person (a `SEC` read, a held question, a queued item) adding a draw from the recent waits for that kind of person action;
- `p50` and `p85` finish dates, in working days.

**Status against the deadline:** `on-track` when `p85` ≤ deadline; `at-risk` when `p50` ≤ deadline < `p85`; `late` when `p50` > deadline; `no-deadline` when none is set. `slackDays` = deadline − `p50`, in working days. A tier whose deadline has passed and is not built is `late`, shown as "Deadline passed <date>".

**What the forecast explains** (from P1, step 7.14), each from re-running the simulation with one change:

- **Why at risk:** for an `at-risk` or `late` tier, its critical chain with each step's state, and the share of the simulated time spent waiting on people rather than building.
- **Levers:** a named queued item done today ("Read PR #<n> today: forecast <date>"); one more agent slot on a runner with room to grow ("Add one agent slot on <developer>'s <machine label>: forecast <date>"); and moving the deadline to `p85` ("Use likely date (<p85>)").
- **Cost of waiting** for each queued item that blocks a tier: the change in the tier's `p50` if the item is done one working day later than now ("Costs <tier> ~<x> days per day waiting").
- **Trend:** the move of each tier's `p50` over the last 5 working days ("Forecast moved <n> days later this week"), shown on the plan card.

**Deadlines.** A maintainer sets a deadline for P0, P1 and P2 of a plan (and P3 if wanted) with a `set-deadline` request: tier, date, and a reason, which is required when a deadline already exists and the date differs from it. The service writes the `deadline` object, appending `{ from, to, by, at, why, request }` to its `history`; nothing in the history is ever removed. A tier's deadline may not be earlier than the deadline of the tier before it (the tiers build on each other); the request is refused with the reason otherwise. While a date is being edited, the board previews, per row, the status the new date gives and which escalated alerts it would return to the queue (§6.2, "Set deadlines"), from the same simulation. On each change the forecast and every alert are recomputed at once (§3.14), and the other maintainers get a `notice` (from P2 also a people-room note): "Ana moved P1 from 1 Apr 2030 to 15 Apr 2030: waiting on the room host" (invented example values). The board shows the current date, the first date, the number of moves and the total slip ("Moved 1 time · First set 1 Apr 2030 · +10 working days"), and the history on demand. Deadlines are live room data: no date of a real plan is written into any plan document by the tool.

**Accepting a risk.** An `accept-risk` request (a maintainer, a tier, a date, a reason) records that a tier's `at-risk` status is known and accepted until that date; until then its `at-risk` alert does not escalate (§3.14). The acceptance is kept in the tier's `deadline` history.

### 3.14 Alerts and escalation

**Classes.**

| Class | Meaning | Where it goes |
|---|---|---|
| `urgent` | needs a person now | board (top of "Now", red), web push, Signal to those who opted in; from P2 the people room |
| `queued` | needs a person, can wait for the next review sitting | review queue; the web push digest (twice a working day by default); from P2 the people room's daily summary |
| `at-risk` | a tier's forecast is `at-risk` | board (amber); escalates (below); from P2 the people room |
| `milestone` | a gate passed, a tier built, a plan done | board, web push; from P2 the people room |
| `notice` | for information, addressed to one person: someone else paused their agents, their runner took over a job, a deadline moved | board ("Since you last looked", §6.2), the digest; never pushed on its own |

**Reasons** (each alert has one; the full table with copy is in §6.5):

- `urgent`: a fence refusal or a refused push (§3.10); the feature branch red; a critical or high security finding from a sweep; the merge App's token failing (nothing can merge); every runner `limited` or `down` with jobs ready; a blocking question on a critical-path node; a lease lost with unpushed work on the critical path; a possible secret held back by a runner or the service (§3.7, §3.9); an escalation (below).
- `queued`: a `SEC` PR waiting for its read; a review packet, decision batch, take-in batch or companion draft ready; a job held after two rounds (off the critical path); a blocking question off the critical path; a stall held after three tries; a lease that expired; a runner silent for more than 10 minutes; a node that changes CI workflows (§3.6); a node or job stopped by a control path (§3.7, §3.10); a graph changed after sign-off (§3.1); a review waiting because only the builder's runner has room (§3.6); a runner whose clock is more than 30 s off (§3.5); two plans' running jobs changing the same file.
- `at-risk`: a tier whose forecast status is `at-risk`.
- `milestone`: a plan's gate passed; "P0 built: exit demonstration due" (and P1, P2); a plan done.
- `notice`: agents paused by another person; a job taken over from another developer's runner; a deadline moved.

**Who has it.** Each alert has at most one **owner**. The service sets a default owner when it raises the alert: for an alert about one agent or one step (`fence-refused`, `lost-work`, `held-rounds`, `stalled`, `blocking`, `blocking-critical`), the developer of record of that step; for `sec-read`, `packet` and `decisions`, the maintainer configured for the review area, else the maintainer who owns the fewest open alerts; for plan-wide alerts (`feature-red`, `security-finding`, `app-token`, `no-capacity`, `at-risk`), nobody, so it goes to every maintainer. "I'll take it" (sign-in only) makes the person the owner; "Hand to <person>" moves it. Every device shows "<person> has it · <age>" or "Nobody has this yet". An urgent alert goes first to its owner; if nobody takes it within 15 minutes it goes to every maintainer. Taking an `at-risk` alert asks for one choice, never a bare acknowledgement: accept the risk until a date (`accept-risk`, §3.13), move the deadline, or one of the forecast's levers.

**Escalation: waiting that makes a tier late becomes urgent.** For each queued item that blocks a node of tier T, its **slack** is T's `slackDays` computed as if the item were done now (§3.13). The item's alert becomes `urgent` when:

- its slack is at or under the plan's escalation threshold (default 1 working day); or
- the forecast with every queued item on T waiting its median wait puts `p85` past T's deadline: then the items on T's critical path escalate, highest cost of waiting first (§3.13), until the forecast with the rest waiting has `p85` within the deadline; or
- T's status is `late` and the item is on T's critical path.

An escalated alert keeps its subject: "<subject>. Waiting on you is now making <tier> late." When an item's slack is projected to reach the threshold within the next working day, the item shows "Becomes urgent <day> <time>" (its `escalatesAt`) and its owner gets one queued push ("1 item turns urgent tomorrow"). An `at-risk` alert not taken within one working day becomes `urgent`, unless the risk is accepted until a later date. A deadline revision that restores the slack moves an escalated alert back to its class, with a note of the deadline change.

**What a card carries.** Every alert has a subject that names the item ("PR #57 security read"), a line saying why it matters now ("Slack used up: P1 forecast 8 Apr, deadline 1 Apr"), and its actions with the recommended one first. A `blocking` or `blocking-critical` alert also carries the agent's question and recommendation from its `job-result`, and offers "Accept assumption" (`accept-assumption`), "Hold step" and "Reassign", so a person can answer it from the card in P1, before the people room exists.

**What happened while you were away.** The service keeps, per person, when they last looked at "Now" (shown for at least 10 s). "Since you last looked" counts, from then: steps merged, PRs opened, stops (with the fence's), handoffs, forecast moves per tier, deadline moves, `notice` alerts, and alerts raised and resolved meanwhile with who or what resolved them. The web push digest uses the same text.

**Notification settings and noise control.** Each person sets, on "Notifications" (§6.2; kept by the service per person, not a room object): the channels per class (the board always; web push; Signal for urgent only); quiet hours and quiet days; what still reaches them in quiet hours ("Urgent items I own", "Any urgent item" or "Nothing"); and the digest times. One alert per reason and subject, updated rather than repeated (`count`, `lastSeen`). A web push or Signal message goes once per alert to its owner, or to every recipient while it has none, and is repeated after 2 hours while nobody has taken it, at most 3 times; once someone takes it, pushes to the others stop. **Snooze** (sign-in only) holds an alert's pushes for 1 hour or until the next working day at 09:00 in the person's time zone, and never past the alert's `escalatesAt`: the button then reads "Snooze (becomes urgent at <time> anyway)". Resolving is by the service when the cause clears, recording who or what cleared it. The installed board's app badge shows the count of urgent alerts the person owns. Agents never post to the people room more than 6 times an hour per plan, and an agent's post is never an answer to another agent's post (agent-to-agent coordination goes through agent room objects only).

**The `alert` object:** `id`, `class`, `reason`, `plan`, `tier?`, `node?`, `pr?`, `subject`, `why`, `question?`, `recommendation?`, `actions[]` (each `{ label, request?, link? }`: a request type for a signed action or a link for one that only opens something, the recommended one first; §6.5 lists them per reason), `links[]`, `owner?`, `ownerSince?`, `escalatesAt?`, `costPerDay?`, `firstSeen`, `lastSeen`, `count`, `state` (`open`, `taken`, `resolved`), `resolvedBy?` (`{ by, action, at }`), `escalatedFrom?`, `history[]` (owners, pushes sent, escalations, snoozes).

**Signal.** For an `urgent` alert, the service sends the subject, the why line and a link to the board item to a Signal relay through an authenticated input the relay exposes (a token-protected local HTTP endpoint or a dropped file, set up by the relay's owner, setup S8). It carries no secret and no code. **Assumption:** the relay's owner adds that input. Fallback, same tier: web push to the installed board on the phone is the urgent channel, and Signal is added when the input exists.

### 3.15 The people room

- **Messages:** `{ from, to?, kind, text, refs[], thread? }`, `kind` one of `note` (a person's note), `ask` (an agent's or the service's question to a person), `answer`, `summary`. `refs` link objects (an alert, a claim, a PR, a handoff) that the board shows as live cards beside the text.
- **When an agent asks.** Only for what the process sends to a person: a blocking-class question, a job held after two rounds, a conflict between plans on a shared file, a draft for an outside message. An `ask` names the person (the node's owner of record, or the maintainers) and carries the request types that would answer it; the board draws them as buttons ("Hold step", "Reassign", "Accept assumption", …). A button press is a signed request (§3.5). A typed reply is an `answer` that the agent may read as information; it never changes what the agent does.
- **Summaries.** The service posts one summary per working day per plan (merged, in flight, waiting on people, forecast), the milestone notes, and, when a tier's last step merges, a tier finish card: "<tier> built: <n> PRs merged, <k> working days, <d> working days <early | late> against its deadline", with the exit demonstration's checklist.
- **Who said it.** People, agents and the service look different: an agent's posts carry an agent badge and "<agent> · <developer>'s <machine label>"; the service's posts (summaries, milestones, deadline notes) come from "Control room", never from an agent or a person. A typed reply under an ask by someone the ask does not name shows "<person> (not asked)", so the asked person knows the hold is still theirs.
- People can talk to each other in the room as in any chat. The agent room objects are readable from it through the cards; nothing in the people room is needed to understand the agent room.

### 3.16 Inviting an agent with a VDC (P2)

A maintainer invites an agent and limits what it may do; the limit is shown everywhere and enforced for two actions.

1. The new agent's runner shows an invitation code (`crctl agent invite-code`), which carries the agent's id and key, the runner's id and key, and the developer's name, git email, GitHub login and commit-signing key; it is signed by the runner key. The runner's developer needs no roster entry and no SSH request key: the maintainer's approval (step 3) registers that runner in the runner registry for this one agent only, with the VDC's limits, and the runner signs its objects with its own key as any runner does. **An invited runner is treated as untrusted:** it gets no push token and no `review` job; its commits are made under its developer's own name and email, signed with the commit-signing key the code names (GitHub shows them verified only when that key is on the named GitHub account) and signed off by that developer, and are sent to the service as a git bundle, which the service reads only as a bundle file (`git bundle verify`, then a fetch into its own bare clone, under the same git rules as a runner's clean clone, §3.7, "Git outside the sandbox") and checks as a runner would (§3.10, layer 4, control paths and secrets included) and pushes to the job's `wip/` branch with the push App itself. The approve screen shows "Commits as <name> <email>". The maintainer opens Keyring's Control room, taps "Invite an agent", scans or pastes the code, and chooses the plan, the steps (from a list of step titles with their states), whether it may merge, and until when (default the tier's deadline, at most 7 days, the agent VDC's limit, §2.2).
2. **Over HCP**, the agent's runner, as an HCP Context Client, asks the maintainer's VTA for a grant to the plan's control room context (`hcp/grants/request`); the VTA sends Keyring `task-consent/request` and the maintainer approves on the approve screen (§6.3). HCP carries the consent, the audit (`grant.issued`, `grant.revoked`) and the revoke notice; it cannot carry action limits, because HCP grants only `read` and `write` (§2.3). HCP grants are temporary by default (4 h, at most 24 h) unless elected persistent, and the service re-reads the grant before each merge, so the approval elects the grant persistent (`hcp/grants/elect`) and the service revokes it when the VDC's `validUntil` passes. **Assumption:** the maintainer's VTA accepts the election from Keyring's approve screen. Fallback, same tier: "Until" is capped at 24 hours, and a longer invitation is renewed by a fresh approval.
3. **The VDC** carries the limits. Keyring signs a DTG `DelegationCredential` (`vdc.ts`, this plan's §2.2) with the agent's DID as subject and these opaque scope strings. **The agent's DID.** `buildVdcGrant` (`packages/core/src/modules/connected-agents/vdc.ts`) takes an `agentDid`, puts it in `credentialSubject.id` without checking its DID method, and the paired check verifies the agent's acceptance proof (`eddsa-jcs-2022`) with `agentDid` as its controller, so the DID must resolve to a verification key; Keyring's agent registers a `did:key` resolver. Its existing callers take `agentDid` from the agent's VTA access-list entry, the agent's lasting `did:key` after pairing; HCP defines no DID method and names a client only by a URI (`loyalagents/hcp-spec` `622d6765`, 2026-12-15, `spec/2.0-draft-4/specification.md`). **Assumption:** the subject is the `did:key` of the agent's Ed25519 key (`did:key:z6Mk…`, the ed25519-pub multicodec in base58btc), carried in the invitation code; the runner signs the acceptance with that key, and the service checks that the VDC's subject is the `did:key` of the agent key it registered. Fallback, same tier: the invited agent pairs with the maintainer's VTA through Keyring's existing agent pairing, the VDC is issued to the `did:key` its access-list entry gives, unchanged from today's path, and the runner uses that key as the agent's `agent:<id>` key. The scope strings: `control-room.plan:<plan>`, `control-room.claim:<plan>:<node pattern>` (one per step range chosen), and `control-room.merge:<plan>` only if merging is allowed; `validUntil` as chosen. It is sent to the service, which stores it in the agent's `agent` object; the board and Keyring show it as "May: steps 7.18–7.20 · No merging · Until 8 Apr 2030" (example values).
4. **Enforced: claim and merge.** The dispatcher offers the agent only jobs whose node matches a `claim` scope (§3.6); the merge gate refuses a merge for a PR built by the agent unless its VDC has the `merge` scope (§3.10). Both check, on every use, that the VDC's proof verifies under the maintainer's DID, that it has not expired, and that the HCP grant has not been revoked (the service subscribes to `hcp/grants/revoked` through the maintainer's VTA, and re-reads the grant's status before each merge).
5. **Revoke.** "Revoke" in Keyring revokes the HCP grant (`hcp/grants/revoke`) and sends a `revoke-agent` request; the service marks the agent `revoked`, the runner stops it (§3.7), and its next request or merge is refused with "Revoked".
6. **Expiry.** An invitation not approved within 24 hours expires; the code then reads "This invitation has expired". A VDC past `validUntil` stops the agent at its next job boundary.

Agents that are not invited this way (every developer's own agents in P0 and P1) work under their developer's roster entry, with the limits of the developer's role.

### 3.17 Taking in cloud agent work (P2)

Work from a cloud agent session is pushed to a branch of the session's own prefix (for Claude Code on the web, `claude/…`) under the account that started it, and never holds a maintainer's signing key ([`CLAUDE.md`](./CLAUDE.md) and setup S17 of the CAMP plan's testing section describe the same rule).

1. The service lists branches matching the configured cloud prefixes, with the node each names (from its branch name or its first commit's message), its diff size, its commits and the checks of its last push, under "Take in" in the review queue.
2. A maintainer reads them (each links its diff), ticks a batch and taps "Take in 3"; one signed `take-in` request names the branches and their head shas.
3. The maintainer's own runner, for each branch: fetches it from GitHub into its clean clone, never into a job's repository, under the git rules of §3.7, "Git outside the sandbox" (replace objects ignored, no hook, filter, driver or configuration from the branch); checks the head sha is the one approved; checks the whole change as for any push (§3.10, layer 4: refused control paths, workflow files, the fence, secrets), and the gate later asks a maintainer's read for any other control path as for any PR; re-creates each commit with `git commit-tree -S` and the runner's commit-signing key under the maintainer's name and email, with the original message minus any AI or tool attribution, ending with the maintainer's `Signed-off-by:`; pushes the result to `wip/<plan>/<node>`; and the service opens its PR. One result lists each branch: taken in, or why not.
4. A branch whose head moved after approval is skipped with "Changed after you approved it".

### 3.18 The open interface for other agents (P2)

Any agent can join through two contracts, published in the tool repository with their JSON Schemas and a conformance test:

- **The room objects** of §3.4 (`control-room/1`) and the request envelope of §3.5. A runner of another make is a full participant if it writes these and follows the checks.
- **The adapter contract** inside the runner: `start(brief, worktree, env) → process`; events as JSON lines on a file descriptor (`{ "phase": …, "detail": …, "tool": …, "result": … }`, phases from §3.8); `pause` (a file in the worktree, `.control-room/pause`, that the agent checks between tasks, and the fence as for Claude Code); `stop` by process group, which needs nothing of the agent. An agent that emits no events is shown as "Working" while its process runs.

Step 7.20 ships a second adapter, for a plain command-line agent, built only from the published contract, and passes the conformance test with it.

### 3.19 Hosting, and the asks for the Farm

**The P0 and P1 shape:** the service and the stand-in rooms on the team's host (§3.1), runners on developers' machines. Nothing on the Farm.

**The P2 shape, conditional on the Farm's answers:** the two rooms per plan in a community on a VTC hosted on the VTA Farm, `attributed` visibility, the service as the rooms' owner through its own VTA on the Farm, and each person and runner a member through their own VTA. The service stays on the team's host (it holds the GitHub App key, which the Farm should not hold).

**What we would ask the Farm,** precisely:

1. **A VTC for the team's control room:** one community on a Farm VTC at vtc-service 0.53.0 (the latest release on 2026-12-17) or later, with data rooms enabled, run for the team, with the service's VTA as its administrator; or confirmation that our own VTC may be registered with the Farm instead.
2. **Rooms and limits:** two rooms per plan, up to 8 plans at once (16 rooms); about 30 members per agent room (people, runners, agents, the service); records of at most 16 KiB (well under the 64 KiB `maxRecordDocumentBytes`); a write rate of up to 30 records a minute per agent room at peak (activity coalesced to one per agent per 5 s); room files enabled for larger bodies, up to 1 GiB per room; whether `vtc/rooms/limits/set/0.1` limits apply and who sets them.
3. **Live watches:** that the Farm's VTC does not keep the signal delay by governance, so the service can create each agent room with `none` itself (§3.3) and `rooms/watch/0.2` with `live: true` is allowed, with up to 16 live watches per room renewed every minute (the board's service, and each runner).
4. **Agents as members:** non-person members (runners and agents with their own VTAs or keys) in the community and its rooms; whether the Farm will host small VTAs for them, from the release that serves private VTAs reached only through the mediator.
5. **Who at the Farm can read what we store**, in writing: which roles can reach the VTC's database, volumes, backups and logs; that `attributed` room record bodies and titles stay sealed (the host holds no group key); what metadata they can see (room ids, member ids, who wrote each record and when, record sizes, watch traffic); how long logs and backups are kept; and whether anyone at the Farm can become an administrator of our community or our VTAs, and under what approval.
6. **Retention and deletion:** that `retentionDays` and `rooms/epoch/prune/0.2` work for us, and that deleting the community removes its data and backups within a stated time.
7. **Operations:** notice of maintenance and version upgrades; a separate test community for our tests; and an address for incidents.

The asks are recorded in §10. Until the Farm answers, the stand-in rooms are the rooms, and step 7.21 is shown on the local lab stack.

### 3.20 Keyring: the Control room developer screens (P2)

- **The switch.** Developer options gains a "Control room" switch (`controlRoomFlag.ts` in `packages/core/src/modules/control-room/`, a module-level switch set from the developer settings at start-up, off by default, no build value turns it on), as `agentRoomsFlag.ts` does (§2.2). With it on, Settings shows a "Control room" row.
- **The client.** The screens call the service's API (§3.22) at the address the developer enters once ("Service address"), signed in with the person's DID: the service sends a challenge, Keyring signs it through the person's VTA (`keys/sign-document/0.1`), and the service checks the DID against the roster. Requests (step 7.23) are signed the same way (`DataIntegrityProof`, `eddsa-jcs-2022`, §3.5). The screens refresh every 15 s while open and on pull; they hold no room keys and use no room task.
- **The screens** (§6.3): Control room home ("Needs you" first, then the plans), a plan, "Needs you", an agent sheet with Pause, Stop and Reassign and, apart from them, Revoke, the scoped pause sheet, the invite flow (step 7.24), and the error, empty and refused states. A "Needs you" row's primary action is done in the app, signed through the VTA (step 7.23); only "Open" goes to the board in the browser. When the service does not answer, the screens keep the last status they had, under a banner with its time.
- **Closed-app alerts are not part of P2.** Until Keyring can alert with the app closed (P3, step 7.26, after the push plan), urgent alerts reach the phone by web push and Signal (§3.14).

### 3.21 Does agent memory need changes?

**No change is needed for this plan.** The agent room is data rooms (or the stand-in) behind the room port, not agent memory, for three reasons found in the code (`OpenVTC/vta-agent-memory` `c51ae4e6`, §2.3): memory is per person, on each person's own VTA, with no sharing across VTAs, while the control room's state is shared by a team; its records are free-form text with key prefixes, with no query beyond prefix paging, while claims and requests need typed objects with one writer each; and its README says memory is not application state, pointing to `vta/app-state/*` for that.

**Useful later, as optional extensions the agent memory maintainers may take or not** (none is scheduled or needed by any step): a room-write tool, so a Claude Code agent with the memory plugin can post to the people room itself rather than through `crctl`; a bridge from a room watch to the plugin's channel, so an agent session hears a people-room ask addressed to it; and use of `vta/memory/list/0.4`'s change feed. An agent may still use its own memory for its own recall; the control room neither reads nor writes it.

### 3.22 The service API

HTTPS, JSON, under `/api/v1`. People sign in to the board with GitHub through the sign-in App (this plan's §3.2), which has no permissions: the service reads the login, checks it against the roster's `githubLogin`, discards the user token at once and keeps only its own session cookie, so a stolen service host holds no person's GitHub token; and to Keyring with a DID challenge; from P1 their requests carry a passkey or SSH proof (this plan's §3.5). **Assumption:** GitHub sign-in through a permission-less App suits the team. Fallback, same tier: the team's tailnet identity, read from the tailnet's authenticated request header on a host reachable only over the tailnet; `crctl` and runners sign each HTTP request with their SSH or runner key (HTTP Message Signatures, RFC 9421). Every route checks the caller against the roster or the runner registry.

| Route | Who | What |
|---|---|---|
| `GET /plans`, `GET /plans/:plan` | people | the board's data: tiers, nodes, claims, activity, forecast, deadlines, alerts |
| `GET /events` | people, runners | Server-Sent Events: every room change the caller may see |
| `GET /queue` | people | the review queue |
| `POST /requests` | people | a signed request (§3.5); answers with the request's `ack` when every target has answered or after 30 s with the acks so far |
| `POST /alerts/:id/take` (optional `to`), `POST /alerts/:id/snooze` | people | take or hand an alert, snooze it (sign-in only, §3.14) |
| `GET /since` | people | "Since you last looked" for the caller (§3.14) |
| `GET /me/notifications`, `PUT /me/notifications` | people | the caller's notification settings (§3.14) |
| `GET /plans/:plan/steps/:step/timeline` | people | a step's timeline (§6.2, step drawer) |
| `POST /plans/:plan/what-if` | people | the forecast with changed deadlines or one lever applied, for the deadline preview and the levers (§3.13); changes nothing |
| `GET /rooms/:room/objects`, `PUT /rooms/:room/objects/:key` | runners, service | the stand-in rooms (§3.3) |
| `POST /runners/:id/token` | runners | a push App token for one active claim's repository (§3.7); never for an invited runner |
| `POST /runners/:id/bundle` | invited runners (§3.16) | a git bundle of a job's new commits, which the service checks and pushes itself |
| `POST /webhooks/github` | GitHub | PR, check and review events (verified by the App's webhook secret) |

## 4. Constraints (cited)

### 4.1 The process

- "A PR still red after two CI rounds goes to a person." ([`../DEVELOPMENT.md`](../DEVELOPMENT.md), "Building a plan with agents in parallel"); "A person also reads every PR that crosses a security boundary (grants, revoke, keys, signing, the purpose a request carries), and the feature branch's PR into `main`." (same file, "5. Review").
- "Each step's PR merges with a merge commit, never a squash, so every commit stays as its author signed it, sign-off included" ([`CLAUDE.md`](./CLAUDE.md), "When a lower PR merges").
- "**A tier exits only when every area's packet has been approved at the release-candidate commit.**" ([`CLAUDE.md`](./CLAUDE.md), "Review areas").
- "Three classes block that step (the agent moves to another and asks): **security boundary** …, **public interface** … and **irreversible** …" ([`CLAUDE.md`](./CLAUDE.md), "Decisions made while building").
- "Every commit on `main` must also be cryptographically signed and verified by GitHub" and every commit carries a `Signed-off-by:` naming its own author (root `CLAUDE.md`, "Commit conventions").

### 4.2 Data rooms, HCP, Trust Tasks (upstream, read 2026-12-16, unchanged at VTI `2ea752cb` and trust-tasks-tf `221112ab` on 2026-12-17)

- Visibility: "`attributed`: record bodies and titles are MLS-sealed, but the host sees which member acts" (VTI `30688fab`, `docs/02-vta/data-rooms.md` §4, paraphrased in the companion's finding 2 with the exact lines).
- Record size: `maxRecordDocumentBytes` 65,536 on a VTC (data-rooms.md §5.2).
- Live watch: at most one signal a second, a lease of at most 120 s, only where the room's signal delay is `none` (same file, "Watching a room").
- HCP grant actions are `read` and `write` only (`loyalagents/hcp-spec` `622d6765`, `schemas/2.0-draft-4/common.json`).

### 4.3 Claude Code and Anthropic terms (documentation read 2026-12-16)

- "Deny rules block in every mode, including bypassPermissions." (Claude Code docs, permission modes.)
- `--bare` skips "hooks (those defined in settings…)" and `CLAUDE.md` auto-discovery, and with it "Anthropic auth is strictly ANTHROPIC_API_KEY or apiKeyHelper … (OAuth and keychain are never read)" (`claude --help`, Claude Code 2.1.351, verified 2026-12-16: a `--bare` run on a developer's own login answered "Not logged in"). So the runner does not use it, and passes `--settings <generated>` with `--setting-sources project` instead.
- The sandbox for shell commands is set in settings (`sandbox.enabled`, `autoAllowBashIfSandboxed`, `allowUnsandboxedCommands`, `sandbox.filesystem.denyRead`, `allowRead`, `allowWrite`, `denyWrite`, `sandbox.network.allowedDomains`, `deniedDomains`, `allowLocalBinding`, `allowUnixSockets`, `allowAllUnixSockets`, `httpProxyPort`, `socksProxyPort`) and uses bubblewrap on Linux; on Linux "the sandbox cannot allow a socket by path" and "each sandboxed command has its own private network" (Claude Code 2.1.352, verified 2026-12-17, §3.7).
- Claude Code makes its model call from its own process, outside the sandbox: a run with no Anthropic host on `allowedDomains` works, and a sandboxed shell's connection to `api.anthropic.com` is then refused. A tracked project `.claude/settings.json` loaded through `--setting-sources project` runs its `command` hooks in Claude Code's own process, outside the sandbox, on every tool call, though it cannot widen the sandbox's network or write paths. The sandbox keeps the shared git directory's `config` and `hooks` read-only, while tracked files in the worktree (a repository's own hooks folder, `CLAUDE.md`) stay writable, and a commit made with git plumbing can change a file the Write and Edit tools may not (Claude Code 2.1.352, security re-run, verified 2026-12-17, the companion's finding 12).
- Hooks: a `PreToolUse` hook that exits with code 2 blocks the call; "On PreToolUse, a timed-out command, http, or mcp_tool hook doesn't block the tool call", so the fence is a fast `command` hook and the git hooks repeat it (Claude Code docs, hooks).
- Auto mode by default allows "Pushing to any branch of the repository you're working in, including the default branch" (Claude Code docs, permission modes): the branch rule cannot rest on it.
- `SIGINT` ends a headless turn cleanly; `SIGTERM` exits with code 143 and records no result for the turn in progress (Claude Code docs, headless).
- The usage-limit wait applies to interactive terminal sessions only; "Background sessions and `-p` runs are not offered the wait" (Claude Code docs, interactive mode).
- "Anthropic does not permit third-party developers to offer Claude.ai login into their own applications, or to route requests through Free, Pro, Max, or Ultra plan credentials on behalf of their users. … developers may not collect, store, or intermediate Claude.ai credentials or session tokens." (Anthropic legal and compliance page.) So each developer's agents run on the developer's own machines in a place they control, with that developer's own login; the service and the rooms never hold or route a Claude login, and an agent moved to another developer's runner runs on that developer's login (§3.7).

### 4.4 GitHub

- Rulesets restrict creations, updates and deletions per branch pattern with bypass actors, and a pull request rule can limit the allowed merge methods (GitHub docs, "Available rules for rulesets"). Setup S3 records the ruleset ids once made.
- The merge API takes `merge_method` and `sha`, and refuses when the head has moved from `sha` (GitHub REST docs, "Merge a pull request").

## 5. Decisions and rejected alternatives

- **One writer per object type, the service for claims.** Rejected: runners claiming by a conditional write on the room. VTC rooms do offer `expectedVersion` (§2.3), but a claim needs more than a race winner: the dispatcher weighs the critical path, `touches`, caps and VDC scopes across every runner (§3.6), which one writer with the whole view does and many racing writers do not. A lock file or a push race also leaves stale claims to clean up (companion, finding 4).
- **Rooms behind a port, the stand-in first.** Rejected: building on VTC rooms from P0. The Farm has not yet said it will host rooms for us, or who there can read them (§3.19), and the first tier competes for time with the CAMP work. The port lets P2 move the rooms without touching runners or the board.
- **Agent memory is not the agent room** (§3.21).
- **Requests are the tool's own signed documents, with two proof kinds from P1 and a third with Keyring.** Rejected: one proof kind for all. A passkey makes the board a one-tap experience on desktop and phone; an SSH key is what developers already sign commits with; a DID through the VTA is what Keyring has, and it arrives with Keyring's signed actions (7.23). Rejected: plain sign-in tokens for actions, because a session token proves who is signed in, not that this person approved this action now. Rejected: mapping pause, resume and stop onto the draft `trust-task-control/0.1`: for a tool used inside one team it buys nothing and ties the requests to a draft; the envelope keeps the same fields (`id`, `issuedAt`, `expiresAt`, `proof`), so a later mapping stays possible.
- **A thin P0.** The first board signs people in with GitHub and makes a simple projection at the current pace; passkeys come with signed requests in P1, and the simulation in P1. Rejected: passkeys, signed requests and the simulation in P0, which would delay the first board with nothing yet to sign.
- **Stop needs no cooperation from the agent.** Rejected: asking the agent to stop. The runner owns the process group; a stop must work on an agent that is stuck or misbehaving.
- **Merges by the service through a GitHub App.** Rejected: agents merging with `gh pr merge` under their developer's credentials, because a maintainer's credentials can merge anywhere and the hard line would then rest on the agent's good behaviour. Rejected: auto mode's classifier as the branch fence (§4.3).
- **Agents run isolated with no credential; the runner signs and pushes.** Rejected: handing the agent its developer's SSH agent socket or a push token. The socket can also push to GitHub as the developer, a token that can push can call the merge API, and a pattern-matching fence can be got round by a script, so an injected agent could push or merge past every check. With nothing to push or sign with, the agent's work leaves only through the runner's checks (§3.2, §3.10). Rejected: `--bare` runs, which skip the hooks and cannot use a developer's own login (§4.3).
- **A read allow-list, hook-free git and control paths** (Rev 4). Rejected: a sandbox deny list, which leaves readable whatever it forgets (a planted file and a shared configuration folder were readable in the re-run); running git with the repository's hooks, or any repository script, outside the sandbox, which runs code the agent wrote as the developer; installing packages outside the sandbox, which runs lifecycle scripts, the repository's pinned package manager and its plugins as the developer; letting a PR's own graph or labels decide whether a person reads it. Rejected for a stale lease holder: a branch per attempt, because revoking the old token and forbidding force-pushes close the same gap without splitting one node's PR across several branches.
- **Bundles, a standalone repository per job, and the sandboxed checkpoint** (Rev 5). Rejected: a git worktree of the runner's clean clone with the runner fetching from it, which shared objects and refs with the agent (a replace ref hid a workflow change) and left git outside the sandbox reading a `.git` the agent could redirect (its filter ran). Rejected also: keeping the worktree and adding `-c` flags, since no flag stops git from reading the configuration a redirected `.git` names.
- **Request keys that need a touch, and passkey-only approvals** (Rev 5; hardware `sk-` keys only since the planning gate, an owner question in §11). Rejected: rewording §9 so that a compromised runner simply counts as a compromised developer machine, which would leave every SSH-signed request open to any process running as the developer.
- **Merge commits, never squash** (§4.1); GitHub composes them, through the merge queue in this repository (an owner question, §11) and the merge API in the tool's; the commit check's pull-request rule is extended for GitHub's merge commits (setup S4), with a merge message carrying the merge App's own sign-off as the fallback (§3.10). Rejected: a merge commit the developer's runner makes and the service moves the feature branch to, which the "Feature branch merges" ruleset (a PR required, no bypass) refuses.
- **The board is a web app, Keyring a thin client.** Rejected: the dashboard inside Keyring only. A desk screen needs room for the graph; Keyring's part is quick status and the actions a person takes from a phone.
- **Signal through a relay until Keyring alerts with the app closed.** Rejected: email (slow to notice) and SMS (cost and number handling).
- **Forecast by simulation from the plan's own history.** Rejected: estimates per step. The graph's chain lengths and measured cycle times need no estimating by people, and the range shows the uncertainty.
- **A plan's deadline history is append-only.** Rejected: editing a deadline in place, which hides slip.
- **Agents never answer agents in the people room** (§3.14), to stop chat loops that cost usage without a person.

## 6. UX: screens, states, copy, accessibility

Three surfaces: the **board** (web, desktop and phone, §6.2), the **Keyring Control room** screens (§6.3, Keyring's light theme, drawn with the mockup kit), and **`crctl`** (§6.4). The copy below is exact; values in angle brackets are filled at run time, and the dates, names and numbers in the mockups are invented examples (§6.0).

**Web mockups.** The board's screens are drawn in [`agent-control-room-plan/web-mockups/`](./agent-control-room-plan/web-mockups/) by `web-mockups.ts`, in the board's own simple style (not Keyring's theme, since the board is not Keyring), desktop at 1440 × 900 and phone at 390 × 844. **Keyring mockups** are in [`agent-control-room-plan/mockups/`](./agent-control-room-plan/mockups/), from `mockups.ts` with the mockup kit.

### 6.0 Mockup data

Every mockup uses this one data set, so the screens agree. All of it is invented. The viewer is Ana unless a screen says otherwise; "now" is Monday 1 Apr 2030, 09:40.

**People.** Ana, a maintainer (the viewer). Ben, a developer. Cara, a developer just added to the roster (the viewer of web 12 only).

**Machines.** One Claude login per person, so both of Ana's machines show the same usage windows.

| Machine | Cap | Agents in a slot | Free slots | Usage windows | State |
|---|---|---|---|---|---|
| Ana's machine 1 | 2 | agent-3, agent-5 | 0 | "5-hour window 35% · week 22%" | Up |
| Ana's machine 2 | 2 | agent-9 (paused; a paused agent keeps its slot) | 1 | "5-hour window 35% · week 22%" | Up |
| Ben's machine 1 | 2 | agent-7 | 1 | "5-hour window 92% · week 40%" (cap 95%; resets 14:00) | Up |

Capacity line on "Runners": "Capacity: 4 of 6 slots in use · 2 free". Nobody is at a usage limit, so the line has no "limited until" part.

**Agents.**

| Agent | Machine | Plan, step | State on every screen |
|---|---|---|---|
| agent-3 | Ana's machine 1 | Example plan, 7.6 "Room port" | "Waiting for a person" since 09:15 (its question, below); last push 25 min ago |
| agent-5 | Ana's machine 1 | Example plan, 7.8 "Dispatcher" | "Applying fixes for 6 min", "Checks red (round 1 of 2)"; last push 12 min ago (09:28); detail `yarn jest packages/core/src/dispatch/claims.test.ts` |
| agent-9 | Ana's machine 2 | Example plan, 7.18 "People room" | invited, with a VDC: "May: steps 7.18–7.20 · No merging · Until 2 Apr 2030"; "Paused", "Paused by Ben 09:12"; last push 40 min ago |
| agent-7 | Ben's machine 1 | Another example plan, 7.3 "Sign-in" | "Writing code for 9 min"; last push 12 min ago; 3 files changed since |

**Plans** (Plans page order is by urgency, so Another example plan comes first).

| Plan | Tier | Progress | Deadline | Forecast | Status |
|---|---|---|---|---|---|
| Another example plan | P0 | 4 of 6 | 5 Apr 2030 | 3 Apr, likely by 10 Apr | At risk (p50 ≤ deadline < p85, §3.13); slack 2 working days; "Forecast moved 1 day later this week" |
| Another example plan | P1 | 0 of 8 | none | 24 Apr, likely by 3 May | No deadline |
| Example plan | P0 | 5 of 5 (12 PRs) | 20 Mar 2030 | built | chip "Built"; "P0 built: demo due" |
| Example plan | P1 | 5 of 9 | 15 Apr 2030, "Moved 1 time" (from 1 Apr 2030), "+10 working days" | 8 Apr, likely by 15 Apr | On track (p85 15 Apr ≤ deadline 15 Apr, §3.13) |
| Example plan | P2 | 0 of 7 | none | 20 May, likely by 3 Jun | No deadline |
| Third example plan | P0 | 0 of 5 | none | none yet | "Planning gate pending · Investigator pass queued" |

Example plan's steps: P0 is 7.1–7.5, all merged. P1 is 7.6–7.14: merged 7.7, 7.9, 7.12, 7.13 and 7.14; 7.6 "Waiting for a person" (agent-3); 7.8 "Checks red (round 1 of 2)" (agent-5); 7.10 and 7.11 "Ready", each with a cloud branch waiting to be taken in. That is 5 of 9. P2 is 7.15–7.21; 7.18 is claimed by agent-9 (paused), the rest "Blocked by 7.14" or "Ready" as the graph says; 0 of 7 merged.

Example plan's card headline is its worst unfinished tier: "P1 on track: forecast 8 Apr, likely by 15 Apr, deadline 15 Apr". Another example plan's: "P0 at risk: forecast 3 Apr vs deadline 5 Apr (likely by 10 Apr)". Velocity on Example plan: "0.8 steps merged per working day over the last 10 working days". Deadline history of Example plan's P1: "1 Apr 2030 → 15 Apr 2030, Ana, 25 Mar 2030: waiting on the room host". Need a person: Example plan "3 need a person", Another example plan "2 need a person", Third example plan "1 needs a person". Agents working: Example plan "2 agents working" (agent-9 is paused), Another example plan "1 agent working", Third example plan "No agents working".

**Alerts and queue items.**

| Item | Class, owner | Where it shows | Copy |
|---|---|---|---|
| 7.6's question | urgent `blocking-critical`, owner Ana | Now, "Yours" | "Step 7.6 of Example plan needs your decision before it can go on: keep the old endpoint?" · why "On P1's critical path." · "Recommendation: keep it for now and remove it in P2" · buttons "Accept assumption" (primary), "Hold step", "Open" · age 25 min |
| agent-7's push | urgent `fence-refused`, owner Ben | Now, "Team (owned by others)", one line | "agent-7 tried to push to main and was stopped." · "Ben has it · 8 min" |
| Another example plan P0 | at-risk, nobody yet | Now, "At risk" | "P0 of Another example plan is at risk: forecast 3 Apr, deadline 5 Apr, likely by 10 Apr." · why "Slack 2 working days." · age 1 h 40 min · buttons "Why at risk" (primary), "I'll take it" |
| PR #57 security read | queued `sec-read`, owner Ana (review area `controls`) | Now, "Waiting for you"; Review queue first | "PR #57 crosses a security boundary and needs your read." · Another example plan · P0 · age 50 min · "Slack 2 working days" · "Becomes urgent tomorrow 10:00" (amber) · "Costs P0 ~1.5 days per day waiting" · "~10 min" · "View diff" · diff "+212 −40 in 6 files" · buttons "Read on GitHub" (primary), "Hold step" |
| Decision batch | queued `decisions`, owner Ana | Now, "Waiting for you"; queue second | "4 decisions to accept or reject." · Example plan · P1 · age 3 h · "Slack 5 working days" · "~10 min" · button "Review decisions"; the batch below |
| Review packet | queued `packet`, owner Ana | Now, "Waiting for you"; queue third | "Review packet for board is ready." · Example plan · P1 · age 20 min · "Slack 5 working days" · "~20 min" |
| Upstream draft | queued `draft`, nobody | queue fourth | "Upstream check draft ready for Third example plan." · age 1 day · "No deadline" · "~5 min" |
| Take in | queued `take-in` | queue, "Take in" | 2 cloud branches, "Example plan · 7.10 Pause and stop" and "Example plan · 7.11 Verifiers", each "+120 −8 in 3 files · 2 commits · Checks passed", "Pushed 2 h ago", "View diff"; "Take in 2" |

Queue order follows §6.2's rule (slack, then oldest first, then items with no deadline): PR #57 (slack 2), the decision batch (slack 5, 3 h), the packet (slack 5, 20 min), the draft (no deadline). Only PR #57 shows a cost of waiting, because only it is on a critical path (P0 of Another example plan's); the P1 items are off P1's critical path, which runs through 7.6 and 7.8. The read times add up to "Start reviewing (4, ~45 min)". Now's "Waiting for you" header reads "Waiting for you · 3 · oldest 3 h" (PR #57, the decision batch and the packet: the queued items Ana owns; the draft has no owner and is in the queue only).

"Since you last looked (14 h)": "6 steps merged · 3 PRs opened · 1 stop (fence) · 1 handoff · P1 of Example plan forecast 2 days earlier · Resolved overnight: Example plan's feature branch red 02:10–02:40, fixed by agent-5".

**Pause.** The scopes count agents not already paused: "My agents (2)" (agent-3, agent-5), "This plan (2)" (Example plan), "Everyone's (3)". After "Pause" on "My agents": Ana's machine 1 answers at once; agent-3, idle while it waits for a person, pauses at once; agent-5 is finishing its change. The chip reads "Pausing: 1 of 2 paused · agent-5 is finishing its current change".

**Step drawer of 7.8** ("Timeline", "Newest last."): "Claimed by agent-5 (Ana) 08:20" · "Writing code 08:20–09:10 (50 min)" · "Running unit tests 09:10–09:12: 3 failed (packages/core/src/dispatch/claims.test.ts)" · "Applying fixes 09:12–09:26 (14 min)" · "Pushed a1b2c3d, 4 files, 09:28" · "Checks red (round 1 of 2) 09:33: unit tests" · "Applying fixes since 09:34 (6 min)" · "Not merged: checks red at a1b2c3d; review verdict missing at a1b2c3d". Phase runs are shown whole; the last one is still running at 09:40.

**Alert detail of 7.6** (web 20): step title "7.6 Room port"; context "The plan keeps the old /v0 endpoint until P2, but 7.6's acceptance removes it. Removing it now breaks clients still on /v0."; "Done": "Room port interface and stand-in written", "Unit tests pass"; "Next": "Keep or remove the /v0 route", "Open the PR"; links "Plan section 7.6", "Branch wip/example-plan/7.6", "Handoff note"; history "Raised 09:15 · pushed to Ana 09:15 · Ana took it 09:20".

**Why at risk of Another example plan's P0** (web 14): "Critical path": 7.4 "Merged" → 7.5 "Waiting for a person: security read" (PR #57) → 7.6 "Blocked by 7.5"; "40% of the forecast is waiting on people"; "Levers": "Read PR #57 today: forecast 2 Apr, likely by 4 Apr", "Add one agent slot on Ben's machine 1: forecast 3 Apr, likely by 8 Apr", "Use likely date (10 Apr)". Taking the alert: "Before you take it, choose one:" with "Accept the risk until" and the date 3 Apr 2030 with "Reason", "Move deadline", "Read PR #57 today"; the button "Take it".

**Reassign 7.8** (web 17): "Any free agent"; "Ana's machine 2 · 1 free slot · 5-hour window 35% · prefers controls"; "Ben's machine 1 · 1 free slot · 5-hour window 92% · prefers board"; Ana's machine 1 is not listed (it holds 7.8 now, and has no free slot).

**Decision batch** (Keyring 12, and the board's batch): "4 decisions to accept or reject."; "7.7 · Requests expire after 10 minutes." "Why: time for a slow passkey prompt." "If wrong: use 5 minutes."; "7.9 · Deny the runner's folder by path." "Why: a pattern missed a renamed folder." "If wrong: one user per slot."; "7.12 · Restack by merging, not rebasing." "Why: commits stay as signed." "If wrong: rebase only wip/ branches."; "7.13 · Read usage every 60 s." "Why: it matches the heartbeat." "If wrong: read it on each result."; each with "Reject on GitHub"; "Accept 4 decisions".

**Keyring "Needs you".** Keyring shows the person's own items and unowned ones, with their actions, and items others own as one line, "Team: 1 item owned by others", which opens the board. Its rows (§6.5's primary actions): 7.6 ("Accept assumption"), Another example plan P0 ("Why at risk", which opens the board), PR #57 ("Read on GitHub"; a security read is done on GitHub), the decision batch ("Review decisions", which opens Keyring 12), the review packet ("Approve packet"): 5 items, so the home screen's link reads "See all 5". The decision batch is in Keyring's "Needs you" because accepting it is one signed action Keyring already makes, and leaving it out would send a developer to a desktop for a ten-minute read; it opens the batch first, never accepting from the row, so each decision is read (the first-draft companion, finding 10).

**Screens, and the data each shows.** Existing files are redrawn with this data; new files are added.

| Screen | File | Data and copy (sections) |
|---|---|---|
| web 01 Plans, desktop | [01-desktop-plans.svg](./agent-control-room-plan/web-mockups/01-desktop-plans.svg) (redraw) | the three plan cards in urgency order with headlines, tier bars, "<n> need a person" as links, agents working, trend arrow (§6.2 "Plans") |
| web 02 A plan, desktop | [02-desktop-plan.svg](./agent-control-room-plan/web-mockups/02-desktop-plan.svg) (redraw) | Example plan: tiers strip as the table; graph with P1 open to its areas "rooms", "controls", "board"; agents agent-3, agent-5, agent-9 with "Last push"; velocity with "P1 burn-up · 5 of 9 steps merged"; "Rooms: stand-in" (this plan's §6.2 "A plan") |
| web 03 Now, desktop | [03-desktop-now.svg](./agent-control-room-plan/web-mockups/03-desktop-now.svg) (redraw) | "Since you last looked" strip; "Urgent": "Yours" (7.6) and "Team" (agent-7, one line); "At risk" (Another example plan, age 1 h 40 min); "Waiting for you · 3 · oldest 3 h"; "Agents" with "Mine / All" on Mine (agent-3, agent-5, agent-9); grouped by plan (§6.2 "Now") |
| web 04 Deadlines, desktop | [04-desktop-deadlines.svg](./agent-control-room-plan/web-mockups/04-desktop-deadlines.svg) (redraw) | Example plan: P0 20 Mar 2030 (built), P1 15 Apr 2030 "Moved 1 time · First set 1 Apr 2030 · +10 working days", P2 being set to 31 May 2030 with the preview "→ At risk (forecast 20 May, likely by 3 Jun)" and "Use likely date (3 Jun)"; no reason field, because no existing date moves; history line (§6.2 "Set deadlines") |
| web 05 Review queue, desktop | [05-desktop-review-queue.svg](./agent-control-room-plan/web-mockups/05-desktop-review-queue.svg) (redraw) | the four items in the order and with the slack, cost (PR #57 only), read times and "View diff" given above, the amber "Becomes urgent tomorrow 10:00"; "Start reviewing (4, ~45 min)"; "Clear what blocks P0"; "Take in" with the two branches as above and "Take in 2" (§6.2 "Review queue") |
| web 06 People room, desktop | [06-desktop-people-room.svg](./agent-control-room-plan/web-mockups/06-desktop-people-room.svg) (redraw) | Example plan · people: a "Control room" post with its "system" badge, "P0 built: 12 PRs merged, 9 working days, 2 working days early against its deadline"; agent-3's ask with its "agent" badge, "Waiting for Ana · 25 min"; Ben's reply "Use the stand-in for now" marked "Ben (not asked)"; a "Control room" deadline note (§3.15, §6.2 "People room") |
| web 07 Now, phone | [07-phone-now.svg](./agent-control-room-plan/web-mockups/07-phone-now.svg) (redraw) | as web 03, compact; the 7.6 card with its why line, recommendation and "Accept assumption" first; 44 px buttons (§6.2 "Now") |
| web 08 Pause, phone | [08-phone-pause-all.svg](./agent-control-room-plan/web-mockups/08-phone-pause-all.svg) (redraw, retitled "Pause") | the pause sheet: "My agents (2)" selected, "This plan (2)", "Everyone's (3)"; then, in a dashed inset that is a mockup annotation and not part of the screen, the next state's top bar chip "Pausing: 1 of 2 paused · agent-5 is finishing its current change" (§6.2 "Confirmations") |
| web 09 Stop an agent, phone | [09-phone-agent.svg](./agent-control-room-plan/web-mockups/09-phone-agent.svg) (redraw) | agent-7, opened from its `fence-refused` alert: "Stop and hold the step" selected, "Stop and free the step", the stakes line, "Reason (optional)" (§6.2 "Confirmations") |
| web 10 Not live, phone | [10-phone-not-live.svg](./agent-control-room-plan/web-mockups/10-phone-not-live.svg) (redraw) | "The control room isn't answering since 09:31. Your runners keep working; nothing new starts."; data "as of 09:31"; agent cards "Last seen 09:31: applying fixes"; "Open" enabled, request buttons off (§6.2 "Live indicator") |
| web 11 Sign in, desktop | [11-desktop-sign-in.svg](./agent-control-room-plan/web-mockups/11-desktop-sign-in.svg) (new) | the wordmark "Control room", "Plans built with agents, and the people who steer them.", "Sign in with GitHub"; the not-on-roster state "You're not on this control room's roster. Ask a maintainer to add you." (§6.2 "Sign-in") |
| web 12 First run, desktop | [12-desktop-first-run.svg](./agent-control-room-plan/web-mockups/12-desktop-first-run.svg) (new; the viewer is Cara, a developer just added to the roster, before her first runner) | "Get set up": "Signed in" ticked, "Your SSH key is on the roster" ticked, "Runner up" with `crctl runner start`, "Caps set" with `crctl caps set --agents 2 --five-hour 60% --weekly 50%` (§6.2 "First run") |
| web 13 Step drawer, desktop | [13-desktop-step-drawer.svg](./agent-control-room-plan/web-mockups/13-desktop-step-drawer.svg) (new) | Example plan 7.8, agent-5: the "Timeline" given above under "Step drawer of 7.8", to 09:40 (§6.2 "Step drawer") |
| web 14 Why at risk, desktop | [14-desktop-why-at-risk.svg](./agent-control-room-plan/web-mockups/14-desktop-why-at-risk.svg) (new) | as "Why at risk of Another example plan's P0" above, with its "Critical path" and "Levers" sections and the take choice ending in "Take it" (§6.2 "Why at risk") |
| web 15 Review session, desktop | [15-desktop-review-session.svg](./agent-control-room-plan/web-mockups/15-desktop-review-session.svg) (new) | "1 of 4: PR #57 crosses a security boundary and needs your read."; diff stat "+212 −40 in 6 files" and "View diff" left; actions right ("Read on GitHub" primary, "Hold step", then "I'll take it" and "Snooze 1 hour"); "Next: 4 decisions to accept or reject."; key help line `j` `k` `a` `h` `o` `t` `s` `?` (§6.2 "Review session") |
| web 16 Notifications, desktop | [16-desktop-notifications.svg](./agent-control-room-plan/web-mockups/16-desktop-notifications.svg) (new) | Ana's settings: per class, channels "Board", "Web push", "Digest", "Signal" (Urgent: Board, Web push, Signal; Waiting for you: Board, Digest; At risk: Board, Web push; Milestones: Board; Notices: Board, Digest); quiet hours 22:00–07:00; quiet days as day chips "Mon" to "Sun" with "Sat" and "Sun" on; "During quiet hours, still notify me for: Urgent items I own"; digest 09:00 and 15:00 (§6.2 "Notifications") |
| web 17 Reassign, desktop | [17-desktop-reassign.svg](./agent-control-room-plan/web-mockups/17-desktop-reassign.svg) (new) | "Reassign 7.8"; "To" as "Reassign 7.8" above; "The current agent pauses and hands off first." (§6.2 "Confirmations") |
| web 18 Agents and runners, desktop | [18-desktop-agents-runners.svg](./agent-control-room-plan/web-mockups/18-desktop-agents-runners.svg) (new) | "Agents" with "Mine / All" on All (the four agents); "Runners" with "Capacity: 4 of 6 slots in use · 2 free" and the three machines of the table above (§6.2 "Agents", "Runners") |
| web 19 More, phone | [19-phone-more.svg](./agent-control-room-plan/web-mockups/19-phone-more.svg) (new) | "Signed in as Ana (maintainer)"; "Runners", "People room", "Notifications", "Sign out" (§6.2 "Layout") |
| web 20 Alert, phone | [20-phone-alert.svg](./agent-control-room-plan/web-mockups/20-phone-alert.svg) (new) | the 7.6 alert expanded in place, as "Alert detail of 7.6" above, with every action of §6.5's `blocking-critical` row ("Accept assumption", "Hold step", "Reassign"), then "Hand to Ben", "Open" and the snooze choices (§6.2 "Alert detail") |
| Keyring 01 Developer switch | [01-developer-switch.svg](./agent-control-room-plan/mockups/01-developer-switch.svg) (redraw) | header title "Developer options" (the existing screen's title); the "Control room" switch row (§6.3) |
| Keyring 02 Control room | [02-control-room.svg](./agent-control-room-plan/mockups/02-control-room.svg) (redraw) | "Needs you" first, with "See all 5" beside its title: the 7.6 row ("Accept assumption") and the PR #57 row ("Read on GitHub"), each with plan, age and chevron, and "Team: 1 item owned by others"; then the heading "Plans" and the three plans with their chips and "<n> agents working" ("1 agent working" in the singular); a secondary "Pause…" (§6.3) |
| Keyring 03 A plan | [03-plan.svg](./agent-control-room-plan/mockups/03-plan.svg) (redraw) | Example plan tiers as the table (P0 "5 of 5 steps", chip "Built"); "Agents" rows "agent-3 · Ana's machine 1 · 7.6 · Waiting for a person", "agent-5 · Ana's machine 1 · 7.8 · Applying fixes", "agent-9 · Ana's machine 2 · 7.18 · Paused by Ben" (this plan's §6.3) |
| Keyring 04 Agent sheet | [04-agent-sheet.svg](./agent-control-room-plan/mockups/04-agent-sheet.svg) (redraw) | agent-9 on 7.18 "People room", "Paused by Ben 09:12", "Last push 40 min ago", its VDC line; "Resume" primary, "Stop", "Reassign"; apart, a destructive "Revoke" (§6.3) |
| Keyring 05 Pause | [05-pause-all.svg](./agent-control-room-plan/mockups/05-pause-all.svg) (redraw, retitled "Pause") | the scoped sheet as web 08 (§6.3) |
| Keyring 06 Needs you | [06-needs-you.svg](./agent-control-room-plan/mockups/06-needs-you.svg) (redraw) | "Urgent", "At risk", "Waiting for you" rows as "Keyring 'Needs you'" above, with plan, age, chevron and each row's primary action (PR #57's "Read on GitHub", the decision batch's "Review decisions", the packet's "Approve packet"), and "Team: 1 item owned by others" (§6.3) |
| Keyring 07 Invite an agent | [07-invite-agent.svg](./agent-control-room-plan/mockups/07-invite-agent.svg) (redraw) | "Plan" picker (Example plan); "Steps" picker listing "7.18 People room · Ready", "7.19 Cloud take-in · Blocked", "7.20 Open interface · Ready" with 7.18–7.20 ticked; the merge switch drawn off with "Off: its PRs wait for another agent or a person to merge them."; "Until" 2 Apr 2030 (§6.3) |
| Keyring 08 Approve | [08-approve.svg](./agent-control-room-plan/mockups/08-approve.svg) (redraw) | "Let agent-9 work on Example plan?", "It may: build steps 7.18–7.20", "It may not merge", "Until 2 Apr 2030", "Runs on Ana's machine 2 with Ana's Claude login", "Commits as Ana <ana@example.com>", "You can revoke it at any time." (§6.3) |
| Keyring 09 Invitation expired | [09-invite-expired.svg](./agent-control-room-plan/mockups/09-invite-expired.svg) (unchanged) | (§6.3) |
| Keyring 10 Can't reach | [10-cant-reach.svg](./agent-control-room-plan/mockups/10-cant-reach.svg) (redraw) | the banner "Can't reach the control room. Last status 09:31." with "Try again", above the cached Control room home (§6.3) |
| Keyring 11 Not on a roster | [11-not-on-roster.svg](./agent-control-room-plan/mockups/11-not-on-roster.svg) (unchanged) | (§6.3) |
| Keyring 12 Decision batch | [12-decision-batch.svg](./agent-control-room-plan/mockups/12-decision-batch.svg) (new) | the batch as "Decision batch" above, "Accept 4 decisions" and "Open on the board" (§6.2 "Decision batch", §6.3) |

### 6.1 Flow walkthroughs

Screens marked "web" are the board's (desktop or phone), in [`web-mockups/`](./agent-control-room-plan/web-mockups/); screens marked "Keyring" are in [`mockups/`](./agent-control-room-plan/mockups/). A system screen (the passkey prompt, a push notification, a Signal message) is named and not drawn.

#### Flow A: Watch the build

**Who:** a maintainer or a developer on the roster
**Entry:** the board's address, signed in with GitHub; on a phone, the installed board
**Preconditions:** a plan is added to the tool; the service is up
**Stories:** US-1, US-2, US-3, US-4, US-5, US-6, US-7, US-9, US-10, US-17, US-38, US-39, US-42, US-43, US-44, US-45, US-47, US-50, US-51

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| A0 | [web 11 Sign in, desktop](./agent-control-room-plan/web-mockups/11-desktop-sign-in.svg) | "Sign in with GitHub" | signs in | checks the GitHub login against the roster | A1 | 7.2, `e2e/signin.e2e.ts` |
| A1 | [web 01 Plans, desktop](./agent-control-room-plan/web-mockups/01-desktop-plans.svg) | "Plans"; per plan its headline (worst unfinished tier), "<merged> of <total> steps" per tier, the forecast, "Deadline <date>", the chip, "<n> need a person" (a link), "<n> agents working"; plans sorted by urgency | opens a plan | serves the plan's data and opens the live feed | A2 | 7.3, 7.14, `board/plans.test.ts` |
| A1e | [web 12 First run, desktop](./agent-control-room-plan/web-mockups/12-desktop-first-run.svg) | "Get set up": "Signed in", "Your SSH key is on the roster" (or "Ask a maintainer to add your SSH key: `crctl roster add <your key>`"), "Runner up" with `crctl runner start`, "Caps set" | copies a command | ticks each item as it becomes true | H1 | 7.3, `board/empty.test.ts` |
| A1w | [web 10 Not live, phone](./agent-control-room-plan/web-mockups/10-phone-not-live.svg) | "You're offline." or "The control room isn't answering since <time>. Your runners keep working; nothing new starts."; data marked "as of <time>"; agent cards "Last seen <time>: <phase>" | opens a plan (pages stay open) | reconnects the live feed with backoff; requests are off until it is live | A1 | 7.3, `board/live.e2e.ts` |
| A1v | A plan on VTC rooms (web, on A2) | "Rooms: VTC, sealed" in the plan header | reads | the service reads the plan's rooms through the VTC adapter | A2 | 7.21, `rooms-port.test.ts` |
| A1d | Plans, demo mode (web, on A1) | the banner "Demo: invented data" above the plans | browses | serves a generated plan with invented people, dates and simulated agents, and no real roster or plan | A2 | 7.25, `demo.test.ts` |
| A2 | [web 02 A plan, desktop](./agent-control-room-plan/web-mockups/02-desktop-plan.svg) | the tiers strip; agent rows "<agent> · <developer>'s <machine label>", "Writing unit tests for 3 min", "Last push <age> ago"; the job "Investigator pass" with its activity | watches | each `activity` change reaches the board within 5 s | A3 | 7.5, 7.6, `runner/activity.test.ts`, `jobs/investigate.test.ts` |
| A2d | [web 13 Step drawer, desktop](./agent-control-room-plan/web-mockups/13-desktop-step-drawer.svg) | the step's timeline: claims, phase runs, pushes "Pushed <sha>, <n> files, <time>", checks, verdicts, handoffs, requests with who made them, and "Not merged: <reason>" word for word | reads, closes | serves the step's timeline | A2 | 7.17, `board/step-drawer.test.ts` |
| A2h | A plan, a step handed off (web, on A2) | "Continued on <developer>'s <machine label>: uses <developer>'s usage" | reads | the service released the claim with `limit` and claimed it for another runner that accepts handoffs | A2 | 7.13, `limits.test.ts` |
| A2c | A plan, a refused change (web, on A2) | on the agent's card "Not pushed: <commit> changes `<path>`, which agents may not change"; on the step row "Waiting for a maintainer's read: changes `<path>`" | reads, or opens the step | the runner refused the commit (§3.10, layer 4), or the gate waits for a maintainer's approving review at the head sha (§3.10, layer 2) | A2 | 7.9, 7.12, `runner-push.test.ts`, `merge-gate.test.ts` |
| A3 | A plan, graph opened to steps (web, on A2) | "Fold all", "Open all", "Critical path only"; step rows "Ready", "Claimed by <agent> (<developer>)", "PR #<n> open", "Held by <person>: <reason>", "Waiting for a person: changes CI workflows", "Merged" | opens a tier, then an area | expands the tree; keeps the choice per person | A4 | 7.3, `board/graph.test.ts` |
| A3r | A plan, a restacked step (web, on A3) | "Restacked on feat/<plan> at <sha>" | reads | retargeted the PR and ran the `restack` job | A3 | 7.12, `restack.test.ts` |
| A3s | A plan, graph changed after sign-off (web, on A3) | "The graph changed after sign-off. Steps follow the signed-off graph until a maintainer signs off again." with "Sign off plan" for a maintainer | signs off, or reads | the dispatcher and the gate keep using the signed-off commit (§3.1) | A3 | 7.1, 7.12, `plans-at-sign-off.test.ts` |
| A4 | A plan, velocity (web, on A2) | "<x> steps merged per working day over the last 10 working days"; in P0 "Forecast <date> at the current pace"; from P1 the burn-up with the deadline line | reads | recomputes the forecast on each merge | end | 7.3, `forecast.test.ts` |
| A5 | [web 07 Now, phone](./agent-control-room-plan/web-mockups/07-phone-now.svg) | "Now"; "Urgent", "At risk", "Waiting for you", "Agents" | scrolls | same data, compact | B1 | 7.3, `board/responsive.e2e.ts` |
| A6 | [web 18 Agents and runners, desktop](./agent-control-room-plan/web-mockups/18-desktop-agents-runners.svg) | "Agents" with "Mine / All"; "Runners" rows and the capacity line | switches to "All" | lists every agent and runner | A2 | 7.3, 7.13, `board/agents.test.ts` |

**Alternate states:** empty A1e (and "Nothing needs you right now." on A5; "No plans yet." on A1) · error A1w (the feed is the only network call after load) · waiting A1w · expired none, because a board session is renewed by sign-in, not a timed code · cancel none, because watching changes nothing · permission denied A0's refusal "You're not on this control room's roster. Ask a maintainer to add you." (step 7.2).

#### Flow B: Steer agents

**Who:** a developer (pause, stop, own agents) or a maintainer (all of it)
**Entry:** an agent card on "Now" or a plan, an alert's button, or "Pause…" on "Now"
**Preconditions:** the board is live; agents are running
**Stories:** US-11, US-12, US-13, US-14, US-15, US-23

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| B1 | [web 08 Pause, phone](./agent-control-room-plan/web-mockups/08-phone-pause-all.svg) | "Pause agents"; "My agents (<n>)", "This plan (<n>)", "Everyone's (<n>)"; "Each finishes its current change, pushes it and waits."; "Pause", "Cancel" | picks "My agents", taps "Pause" | builds the `pause` request with the chosen target | B2 | 7.10, `controls.e2e.ts` |
| B2 | passkey prompt (system, not drawn) | the device's own prompt | confirms with face or fingerprint | signs the request (§3.5), posts it | B3 | 7.7, `requests/sign.test.ts` |
| B2c | toast on B1 | "Cancelled. Nothing was sent." | dismisses | nothing sent | A5 | 7.7, `requests/sign.test.ts` |
| B2x | message on B1, kept until dismissed | "Expired: the request took too long to arrive. Try again." | taps "Pause" again | the service and runners refused a request past `expiresAt` | B1 | 7.7, `requests/verify.test.ts` |
| B2d | message on B1, kept until dismissed | "Not allowed: only a maintainer can reassign a step" | reads | refused by role (§3.5); nothing changes | A5 | 7.7, `requests/verify.test.ts` |
| B3 | [web 07 Now, phone](./agent-control-room-plan/web-mockups/07-phone-now.svg) | the top bar chip "Pausing: <k> of <n> paused · <machine label> hasn't answered" (or "· <agent> is finishing its current change"); cards "Pausing: finishing its current change", then "Paused"; on another person's agent "Paused by <person> <time>" | taps the chip | each runner pauses at its next commit, writes a handoff and an `ack`; the chip opens the list per runner; each agent's developer gets a `notice` | B4 | 7.10, `controls.e2e.ts` |
| B4 | [web 09 Stop an agent, phone](./agent-control-room-plan/web-mockups/09-phone-agent.svg) | "Stop <agent>?"; "Stop and hold the step" (selected when opened from a `fence-refused`, `stalled` or `held-rounds` alert), "Stop and free the step"; "Unpushed: <n> files changed since its last push <age> ago, on <machine label>."; "Reason (optional)"; "Stop", "Cancel" | keeps "Stop and hold", types a reason, taps "Stop", confirms the passkey | the runner ends the process group (`SIGINT`, `SIGTERM`, `SIGKILL`), drops the push token, writes the handoff; the step shows "Held by <person>: <reason>" | B4u | 7.10, `runner/stop.test.ts` |
| B4u | toast on B4 | "Stopped <agent>." with "Undo: resume" for 10 s | taps "Undo: resume" or lets it go | a `resume` restores the claim while the job has not been offered again | B5 | 7.10, `runner/stop.test.ts` |
| B5 | [web 17 Reassign, desktop](./agent-control-room-plan/web-mockups/17-desktop-reassign.svg) | "Reassign <step id>", "To": "Any free agent" first, then each runner with its free slots, its usage windows and its preferred areas; "Reassign"; "The current agent pauses and hands off first." | picks a runner, taps "Reassign" | pauses the holder, waits for its handoff, claims for the new agent | B6 | 7.10, `controls.e2e.ts` |
| B6 | the same agent on a second device (web) | "Paused" within 5 s; a second pause shows "Already paused"; a request whose cause someone already cleared shows "Already done by <person> <age> ago: <action>" | reads | the live feed carries the change to every client | end | 7.10, `controls.e2e.ts` |

**Alternate states:** empty none, because the controls appear only on an agent or a list of agents · error B3's chip naming a runner that does not answer · waiting B3 · expired B2x · cancel B2c, and "Cancel" on B1 and B4 · permission denied B2d.

#### Flow C: Answer what needs you

**Who:** a maintainer (and a developer for items they own)
**Entry:** a Signal message or a web push for an urgent alert; "Now"; or "Review queue"
**Preconditions:** the person opted in to Signal or installed the board on the phone
**Stories:** US-17, US-18, US-19, US-20, US-24, US-33, US-34, US-35, US-36, US-37, US-40, US-41, US-48, US-49

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| C0 | [web 03 Now, desktop](./agent-control-room-plan/web-mockups/03-desktop-now.svg) | "Since you last looked (<duration>)": "<n> steps merged · <n> PRs opened · <n> stop (fence) · <n> handoff · <tier> of <plan> forecast <n> days <earlier | later>", "Resolved overnight: <subject>, fixed by <who>" | opens a count | shows the filtered list | C2 | 7.15, `board/since.test.ts` |
| C1 | Signal message or web push (system, not drawn) | "<subject>. <why> Open: <link to the item>", for example "PR #57 security read. Slack used up: P0 forecast 3 Apr, deadline 5 Apr. Open: …"; web push buttons "I'll take it", "Open" | taps "I'll take it" or the link | takes the alert (sign-in only) or opens the board on it | C2 | 7.15, `alerts.test.ts` |
| C2 | [web 07 Now, phone](./agent-control-room-plan/web-mockups/07-phone-now.svg) | "Urgent" split into "Yours" and "Team (owned by others)"; a card: subject, why, the recommendation for an ask, buttons with the recommended one first ("Accept assumption", "Hold step", "Open"), its owner line | taps the card body | expands it in place (C2a) | C2a | 7.15, `alerts.test.ts` |
| C2a | [web 20 Alert, phone](./agent-control-room-plan/web-mockups/20-phone-alert.svg) | the step title, the question's context or the diff stat, the handoff's "Done" and "Next", links, and the alert's history | taps "Accept assumption", confirms the passkey | sends `accept-assumption` (Flow B's B2); the hold is released and the agent resumes | C3 | 7.15, `alerts.test.ts` |
| C3 | Now, after acting (web) | "<person> has it · <age>" on other devices; the card leaves "Urgent" once its cause clears; "Resolved <time> by <person>: <action>" | reads | the service resolves the alert when the cause clears | C4 | 7.15, `alerts.test.ts` |
| C4 | [web 05 Review queue, desktop](./agent-control-room-plan/web-mockups/05-desktop-review-queue.svg) | "Review queue"; "Start reviewing (<n>, ~<m> min)", "Clear what blocks <tier>"; groups; each item "Slack <n> working days", "Costs <tier> ~<x> days per day waiting", "~<m> min", and amber "Becomes urgent <day> <time>"; sorted by slack, then age | taps "Start reviewing" | links each item | C4s | 7.17, `board/queue.test.ts`, `jobs/process.test.ts` |
| C4s | [web 15 Review session, desktop](./agent-control-room-plan/web-mockups/15-desktop-review-session.svg) | "<i> of <n>: <subject>"; the item left, actions right, the primary first; "Next: <subject>"; keys `j` `k` `a` `h` `o` `t` `s` `?` | presses `a`, confirms the passkey | sends the item's primary request; preloads the next | C4 | 7.17, `board/review-session.e2e.ts` |
| C4b | Review queue, items ticked (web, on C4) | "Approve <n> · one passkey" | ticks three packets and batches, taps it, confirms | one request names all; each item shows its own result | C4 | 7.19, `batch-approve.test.ts` |
| C5 | Review queue, an escalated item (web, on C4) | "<subject>. Waiting on you is now making <tier> late." in red | approves or reads the item | escalation (§3.14) moved it to urgent; acting clears it | end | 7.15, `escalation.test.ts` |
| C5r | [web 14 Why at risk, desktop](./agent-control-room-plan/web-mockups/14-desktop-why-at-risk.svg) | "Why <tier> of <plan> is at risk"; the critical chain with each step's state; "<n>% of the forecast is waiting on people"; levers with their forecast; on taking the alert: "Accept the risk until <date>", "Move deadline", or a lever | picks "Read PR #57 today" | opens the item; taking the alert records the choice | C4 | 7.14, `forecast-levers.test.ts` |
| C6 | Now, milestone card (web) | "P0 built: exit demonstration due." with the tier's demo and UAT script linked | opens the checklist | `tier-prep` made the checklist | end | 7.16, `milestones.test.ts` |
| C7 | [web 16 Notifications, desktop](./agent-control-room-plan/web-mockups/16-desktop-notifications.svg) | channels per class; "Quiet hours"; "During quiet hours, still notify me for: Urgent items I own / Any urgent item / Nothing"; "Digest at"; on a card "Snooze 1 hour", "Snooze until tomorrow 09:00", or "Snooze (becomes urgent at <time> anyway)" | sets quiet hours, saves | stores the settings; pushes follow them | end | 7.15, `notify-prefs.test.ts` |
| C2w | Now, a handoff (web) | "Took over <step> from <developer>'s <machine label> (usage limit until <time>)" in the receiving developer's "Since you last looked" and agents | reads | as A2h | end | 7.13, `limits.test.ts` |

**Alternate states:** empty "The queue is empty." on C4, "Nothing needs you right now." on C2, and "Nothing new since you last looked." on C0 · error C2's button refused as in Flow B (B2d, B2x) · waiting C3 (until the cause clears) · expired a push or Signal link to a resolved alert opens it with "Resolved <time> by <person>: <action>" · cancel the passkey prompt cancelled as B2c · permission denied B2d.

#### Flow D: Set and revise tier deadlines

**Who:** a maintainer
**Entry:** "Set deadlines" on a plan
**Preconditions:** the plan has a forecast
**Stories:** US-4, US-21, US-22

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| D1 | [web 04 Deadlines, desktop](./agent-control-room-plan/web-mockups/04-desktop-deadlines.svg) | "Deadlines for <plan>"; per tier a date, "Forecast <p50>, likely by <p85>", and while a date is edited the preview "→ On track (likely by <p85>)", "→ At risk (forecast <p50>, likely by <p85>)" or "→ Late", "Use likely date (<p85>)", and "<n> escalated item returns to the queue"; "Save deadlines" | enters dates, taps "Save deadlines" | asks for the what-if forecast on each change; builds a `set-deadline` request per changed tier | D2 | 7.14, `deadlines.test.ts` |
| D2 | passkey prompt (system) | the device's prompt | confirms | signs, posts; the service writes the deadlines with their history | D3 | 7.7, 7.14, `deadlines.test.ts` |
| D3 | [web 02 A plan, desktop](./agent-control-room-plan/web-mockups/02-desktop-plan.svg) | "Deadlines saved. Forecast updated."; the chip "On track", "At risk" or "Late" | reads | recomputes forecast and alerts at once; the other maintainers get a `notice` | D4 | 7.14, `forecast.test.ts` |
| D4 | Deadlines, revising (web, on D1) | "Reason (required) · Why is it moving?" once a date differs from its deadline; after saving "Moved 1 time · First set <date> · +<n> working days" and the history "<old date> → <new date>, <who>, <when>: <why>" | enters a new date and a reason, saves | appends to `history`; from P2 also posts the note to the people room | end | 7.14, `deadlines.test.ts` |
| D4d | message on D1, kept until dismissed | "P1's deadline can't be before P0's." or, for a developer, "Not allowed: only a maintainer can set deadlines" | corrects the date | refused; nothing changes | D1 | 7.14, `deadlines.test.ts` |

**Alternate states:** empty "No deadline" on each tier before D1 · error D4d · waiting D2 · expired B2x applies · cancel "Cancel" on D1 and the passkey cancelled (B2c) · permission denied D4d.

#### Flow E: Invite an agent with limits, and revoke it

**Who:** a maintainer, with Keyring and the developer switch on
**Entry:** "Invite an agent" in Keyring's Control room
**Preconditions:** the new agent's runner is up and shows an invitation code (`crctl agent invite-code`)
**Stories:** US-27, US-28, US-29

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| E1 | [Keyring 07 Invite an agent](./agent-control-room-plan/mockups/07-invite-agent.svg) | "Invite an agent", "Scan the code your agent's machine shows, or paste it.", "Plan", "Steps" (a picker of step ids, titles and "Ready" or "Blocked"), "May merge into the feature branch" (a switch), "Until" (default the tier's deadline, at most 7 days), "Continue" | scans, ticks steps, leaves merging off, taps "Continue" | the runner's HCP grant request reaches the VTA, which sends the consent request to Keyring | E2 | 7.24, `invite.e2e.ts` |
| E2 | [Keyring 08 Approve](./agent-control-room-plan/mockups/08-approve.svg) | "Approve", "Let <agent> work on <plan>?", "It may: build steps <ranges>", "It may not merge", "Until <date>", "Runs on <developer>'s <machine label> with <developer>'s Claude login", "Commits as <name> <email>", "You can revoke it at any time.", "Approve", "Decline" | taps "Approve" | Keyring approves the HCP grant, elected persistent until the VDC's end, and signs the VDC with the person's VTA; the service stores it and registers the agent's runner for this agent only | E3 | 7.24, `invite.e2e.ts` |
| E2x | [Keyring 09 Invitation expired](./agent-control-room-plan/mockups/09-invite-expired.svg) | "This invitation has expired.", "Ask for a new code on the agent's machine.", "Scan again" | taps "Scan again" | nothing is granted | E1 | 7.24, `invite.test.ts` |
| E3 | [web 02 A plan, desktop](./agent-control-room-plan/web-mockups/02-desktop-plan.svg) | the agent's card "May: steps 7.18–7.20 · No merging · Until <date>" | reads | the dispatcher offers it only matching steps | E4 | 7.24, `invite.e2e.ts` |
| E4 | A plan, the agent's PR (web) | "Refused: <agent>'s invitation does not allow merging" (and for a claim "Refused: step <id> is outside <agent>'s invitation") | reads | the merge gate refuses; the PR waits for another agent or a person to merge it | E5 | 7.12, 7.24, `invite.e2e.ts` |
| E5 | [Keyring 04 Agent sheet](./agent-control-room-plan/mockups/04-agent-sheet.svg) | "Revoke", apart from Pause, Stop and Reassign and styled as destructive | taps "Revoke", confirms | HCP grant revoked; `revoke-agent` sent; the runner stops the agent; its step shows "Free"; its next request is refused with "Revoked" | end | 7.24, `invite.e2e.ts` |

**Alternate states:** empty none, because the flow starts from a code · error E4 (refused actions) · waiting E1 until the consent request arrives (Keyring shows its own waiting state, step 7.24) · expired E2x · cancel "Decline" on E2 (nothing granted; the runner's code reads "Declined") · permission denied a developer, not a maintainer, does not see "Invite an agent".

#### Flow F: Status and actions from Keyring

**Who:** a developer or maintainer with the developer switch on
**Entry:** Settings → Developer options → "Control room" switch, then Settings → "Control room"
**Preconditions:** Keyring is onboarded; the person is on a roster; the service address is entered
**Stories:** US-30, US-31

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| F0 | [Keyring 01 Developer switch](./agent-control-room-plan/mockups/01-developer-switch.svg) | "Developer options"; "Control room", "Plan status and agent controls (for developers)" | turns it on | sets the module switch; Settings gains the row | F1 | 7.22, `controlRoomFlag.test.ts` |
| F1 | [Keyring 02 Control room](./agent-control-room-plan/mockups/02-control-room.svg) | "Control room"; "Needs you" first, each row with plan, age, chevron and its primary action; per plan its chip, "<n> need you", "<n> agents working"; a secondary "Pause…" | opens a plan | signs in with the DID challenge, then reads `/plans` every 15 s while open | F2 | 7.22, `ControlRoom.test.tsx` |
| F1e | [Keyring 10 Can't reach](./agent-control-room-plan/mockups/10-cant-reach.svg) | the banner "Can't reach the control room. Last status <time>." with "Try again", above the last status, which stays readable | taps "Try again" | retries | F1 | 7.22, `ControlRoom.test.tsx` |
| F1n | [Keyring 11 Not on a roster](./agent-control-room-plan/mockups/11-not-on-roster.svg) | "You're not on any plan's roster yet. Ask a maintainer to add you." | goes back | nothing | end | 7.22, `ControlRoom.test.tsx` |
| F2 | [Keyring 03 A plan](./agent-control-room-plan/mockups/03-plan.svg) | tiers "<merged> of <total> steps", "Deadline <date>", the chip; "Agents" rows "<agent> · <developer>'s <machine label> · <step id> · <phase>" | taps an agent | opens the agent sheet | F3 | 7.22, `ControlRoom.test.tsx` |
| F3 | [Keyring 04 Agent sheet](./agent-control-room-plan/mockups/04-agent-sheet.svg) | "<step id> <step title>", the step's state, the phase, "<developer>'s <machine label>", "Last push <age> ago", "Pause", "Stop", "Reassign" | taps "Pause" | Keyring signs a `pause` request through the person's VTA and posts it | F4 | 7.23, `controlRoomActions.test.ts` |
| F3a | [Keyring 05 Pause](./agent-control-room-plan/mockups/05-pause-all.svg) | "Pause agents", "My agents (<n>)", "This plan (<n>)", "Everyone's (<n>)", "Each finishes its current change, pushes it and waits.", "Pause", "Cancel" | picks a scope, taps "Pause" | as F3, with the chosen target | F4 | 7.23, `controlRoomActions.test.ts` |
| F4 | [Keyring 06 Needs you](./agent-control-room-plan/mockups/06-needs-you.svg) | "Needs you"; "Urgent", "At risk", "Waiting for you"; each row with its primary action | taps a row's primary action, or its chevron then "Open" | signs and sends the action in the app (as F3); "Open" opens the item on the board in the browser | end | 7.22, `ControlRoom.test.tsx` |
| F4d | [Keyring 12 Decision batch](./agent-control-room-plan/mockups/12-decision-batch.svg) | "<n> decisions to accept or reject."; each decision with "Why", "If wrong" and "Reject on GitHub"; "Accept <n> decisions", "Open on the board" | reads each, taps "Accept 4 decisions" | signs one `accept-decisions` request for the batch through the person's VTA (as F3); a maintainer only | end | 7.23, `controlRoomActions.test.ts` |
| F3d | toast on F3 | "Not allowed: only a maintainer can reassign a step" | reads | refused by role | F3 | 7.23, `controlRoomActions.test.ts` |

**Alternate states:** empty F1n · error F1e · waiting F1 shows the last status with its time while refreshing · expired the VTA's signing approval not given in time: "Expired: the request took too long to arrive. Try again." as on the board · cancel "Cancel" on F3a · permission denied F3d.

#### Flow G: Take in cloud agent work

**Who:** a maintainer
**Entry:** "Take in" in the review queue, or the queued alert "<n> cloud branches ready to take in."
**Preconditions:** cloud sessions pushed branches under the configured prefix; the maintainer's runner is up
**Stories:** US-26

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| G1 | [web 05 Review queue, desktop](./agent-control-room-plan/web-mockups/05-desktop-review-queue.svg) | "Take in"; per branch its node, size, commits, checks, a link to its diff; "Take in 3" | reads the diffs, ticks three, taps "Take in 3" | builds one `take-in` request with the head shas | G2 | 7.19, `take-in.test.ts` |
| G2 | passkey prompt (system) | the device's prompt | confirms | the maintainer's runner re-commits each branch under the maintainer's identity, signed and signed off, attribution removed, pushes `wip/…`; the service opens the PRs | G3 | 7.19, `take-in.test.ts` |
| G3 | toast and queue (web) | "Taken in: 3. Skipped: 0." (a skipped branch: "Changed after you approved it") | opens the PRs | the PRs join the normal flow (review, merge gate) | end | 7.19, `take-in.test.ts` |

**Alternate states:** empty "The queue is empty." · error "Refused by <runner>: <reason>" · waiting "Taking in 3 branches…" until the runner's `ack` · expired B2x · cancel the passkey cancelled (B2c) · permission denied a developer does not see "Take in" (maintainers only, §3.5).

#### Flow H: Join with a runner (terminal)

**Who:** a developer
**Entry:** a terminal on the developer's machine
**Preconditions:** the developer is on the roster with their SSH key
**Stories:** US-8, US-16, US-32, US-46, US-52

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| H1 | terminal (not drawn) | "Runner started on <machine label>. It shows on the board under Runners." | runs `crctl runner start` | installs the user service, makes the runner key, registers with a `caps` request signed by the SSH key | H2 | 7.5, `runner/register.test.ts` |
| H1d | terminal, and the board's "Get set up" | "Not allowed: <ssh key> is not on the roster. Ask a maintainer to add it." | asks a maintainer | refused | end | 7.5, `runner/register.test.ts` |
| H2 | terminal | "Caps saved: 2 agents at once, 60% of your 5-hour window, 50% of your weekly window." | runs `crctl caps set --agents 2 --five-hour 60% --weekly 50%` | signs and sends `caps` | H3 | 7.9, `runner/caps.test.ts` |
| H3 | terminal and the board's "Runners" | the second adapter's agent listed, its activity "Working" or its reported phases | configures the second adapter in the runner | conformance: claims, reports, pauses and stops like the Claude Code adapter | end | 7.20, `adapter-conformance.test.ts` |
| H4 | terminal (not drawn) | "Sandbox checked on <machine label>: <n> of <n> limits held." or "Sandbox check failed on <machine label>: <limit>. No agent starts here." | runs `crctl runner check` | runs the checks of 7.9's `itest/sandbox.test.ts` under the exact launch flags on this machine | end | 7.9, `itest/sandbox.test.ts` |

**Alternate states:** empty "No runners yet. Start one with `crctl runner start`." on the board · error H1d · waiting none, because each command answers within its 30 s request timeout or says "The control room did not answer. Your runner keeps trying." · expired the SSH signature's `expiresAt` passes only if the command waits 10 minutes, which it does not · cancel Ctrl-C before the request is sent sends nothing · permission denied H1d.

#### Flow I: An agent asks a person

**Who:** a developer or maintainer named by an agent's ask
**Entry:** the people room, or the queued or urgent alert for the ask
**Preconditions:** an agent met a blocking-class question (§3.11)
**Stories:** US-25

| Frame | Screen | Sees | Does | System does | Next | Step, test |
|---|---|---|---|---|---|---|
| I1 | [web 06 People room, desktop](./agent-control-room-plan/web-mockups/06-desktop-people-room.svg) | an agent badge and "<agent> · <developer>'s <machine label>"; "<agent> asks <person>:", the question, "Recommendation: <…>", buttons "Accept assumption" (primary), "Hold step", "Reassign"; posts by "Control room" | reads, taps "Accept assumption" | builds the request the button names | I2 | 7.18, `people-room.test.ts` |
| I2 | passkey prompt (system) | the device's prompt | confirms | signs, posts; the service records the answer and releases the hold | I3 | 7.18, `people-room.test.ts` |
| I3 | People room (web, on I1) | "Answered by <person>: Accept assumption" | reads | the agent resumes the node | end | 7.18, `people-room.test.ts` |
| I1t | People room (web) | a typed reply under the ask, shown as an answer, with "<person> (not asked)" when the ask names someone else | types "Use the stand-in for now" and sends | stored as `answer`: information for the agent, not a command; the hold stays until a button is used | I1 | 7.18, `people-room.test.ts` |

**Alternate states:** empty "No messages yet." · error "Refused by <runner>: <reason>" · waiting the ask shows "Waiting for <person>" with its age · expired B2x · cancel the passkey cancelled (B2c) · permission denied a button the person's role does not allow is not shown.

### 6.2 The board

**Name.** The board is called **"Control room"**, the same name as Keyring's row (§6.3) and the service's posts (§3.15). It is the text wordmark at the top of the desktop rail and on the sign-in page, the installed app's name and short name, and the browser title "<page> · Control room" ("Now · Control room"). There is no other logo.

**Layout.** Desktop: a left rail (the wordmark "Control room", then "Now", "Plans", "Review queue", "Agents", "Runners", "People room" from P2, "Notifications"), a top bar with the live indicator, the pause progress chip when a pause is under way, and the person's name, and the page. Phone: the same pages under a bottom bar of five tabs, "Now", "Plans", "Queue", "Agents" and "More". **"More"** is a page titled "More": a first line "Signed in as <name> (<maintainer | developer>)", then the rows "Runners", "People room" (from P2), "Notifications" and "Sign out" (in red, last; signs out of this device only). Keyboard (from P1): `g n` Now, `g p` Plans, `g q` Review queue, `/` search steps and agents, `.` pause the focused agent, `?` the list of keys.

**Ages and times, one rule everywhere** (cards, rows, "Last push <age> ago", "oldest <age>", "<person> has it · <age>", the review queue, Keyring). An age is: "just now" under 1 minute; "<n> min" from 1 to 59 minutes; "<h> h <m> min" from 1 hour to under 24 hours, dropping " 0 min" ("1 h 40 min", "3 h"); "1 day" or "<n> days" from 1 to 6 days, whole days rounded down; from 7 days, the date, "25 Mar" in the current year and "25 Mar 2029" otherwise. "ago" follows an age only where the copy writes it, and never follows "just now" ("Last push just now"). A clock time is "09:15" today, "yesterday 22:10", "<weekday> 10:00" within the next or last 6 days ("Becomes urgent tomorrow 10:00" uses "tomorrow"), and the date otherwise. Dates are "1 Apr 2030", or "1 Apr" where the year is the current one and the copy says so (forecasts). Times are in the viewer's time zone, 24-hour.

**Sign-in.** The start page shows the wordmark "Control room", the line "Plans built with agents, and the people who steer them." and "Sign in with GitHub"; a person not on the roster: "You're not on this control room's roster. Ask a maintainer to add you." From P1 the board also asks each person once to register a passkey for signing requests: "Add a passkey to approve actions on this device", "Add passkey".

**Live indicator** (top bar): "Live" (green dot). After 15 s without the feed: "You're offline." when the device has no network, otherwise "The control room isn't answering since <time>. Your runners keep working; nothing new starts." (grey dot). Every page stays open and shows its last data marked "as of <time>"; agent cards read "Last seen <time>: <phase>" and their durations stop; "Open" and navigation keep working; request buttons are off, with "Actions are off until the board is live again."

**First run** (signed in, no runner of mine): "Now" shows "Get set up" with four items, each ticked when true or showing what completes it: "Signed in"; "Your SSH key is on the roster" (or "Ask a maintainer to add your SSH key: `crctl roster add <your key>`"); "Runner up" (`crctl runner start`); "Caps set" (`crctl caps set --agents 2 --five-hour 60% --weekly 50%`). It disappears when all four are ticked.

**Now** (the start page on a phone; the second item on desktop):
- Title "Now". Then, from P1, "Since you last looked (<duration>)", collapsible, its counts as in §3.14, each opening its list; "Nothing new since you last looked." when empty.
- "Urgent" (red), split into "Yours" (full cards) and "Team (owned by others)" (one line each: the subject and "<person> has it · <age>" or "Nobody has this yet"); then "At risk" (amber); then "Waiting for you · <n> · oldest <age>" (the queued items this person owns, `<n>` their count and `<age>` the age of the one waiting longest; with one item "Waiting for you · 1 · <age>"; with none the header reads "Waiting for you" and the section "Nothing is waiting for you."), whose rows show the subject and "<plan> · <tier> · <age>" and open the item in the review queue; then "Agents" with the toggle "Mine / All" (default "Mine").
- When more than one plan has items, each section is grouped by plan, with a row of plan filter chips above.
- **Alert card:** line 1 the subject (always naming the item); line 2 why it matters now; line 3, for an ask, "Recommendation: <text>"; then its buttons: the reason's primary action styled as primary, its first secondary action, then "Open" (§6.5 lists them per reason; the detail shows all of them); the owner line ("<person> has it · <age>" or "I'll take it"); its age, plan and tier. Tapping the body expands it in place (the alert detail below). An item that will escalate within a working day shows "Becomes urgent <day> <time>" in amber.
- **Alert detail** (the card expanded, or a pushed link opened): the step title; the question's context, or the PR's diff stat; the handoff's "Done" and "Next"; links; and the history ("Raised <time> · pushed to <person> <time> · <person> took it <time> · escalated <time>"). Buttons "I'll take it", "Hand to <person>", the snooze choices (below) and the alert's actions.
- Empty: "Nothing needs you right now." and, under it, "<n> agents are working on <m> steps."

**Plans** (the start page on desktop):
- Title "Plans". One card per plan, sorted by urgency (a tier urgent, then at risk, then on track, then no deadline): the name; a headline for its worst unfinished tier ("P1 at risk: forecast <p50> vs deadline <date> (likely by <p85>)", "P1 on track: forecast <p50>, likely by <p85>, deadline <date>"); a finished tier shows its next human step ("P0 built: demo due"); per tier a progress bar "<merged> of <total> steps"; the deadline "Deadline <date>", "Deadline passed <date>" or "No deadline"; the status chip "On track", "At risk", "Late" or "No deadline"; the trend "Forecast moved <n> days <later | earlier> this week" with an arrow; "<n> need a person" ("1 needs a person"; a link to "Now" filtered to the plan); "<n> agents working" ("1 agent working", "No agents working"). A built tier's chip is "Built". In P0 the forecast reads "Forecast <date> at the current pace". A plan with every tier built: "All tiers built. The feature branch PR waits for a maintainer."; a plan before its gate: "Planning gate pending".
- Empty (no plan added): "No plans yet. A maintainer adds a plan with `crctl plan add <repo> <plan>`."

**A plan** (a plan card opened):
- Header: the plan's name; "Rooms: stand-in" or "Rooms: VTC, sealed"; when the graph changed after sign-off, the banner "The graph changed after sign-off. Steps follow the signed-off graph until a maintainer signs off again." with "Sign off plan" (maintainers); in demo mode (P3) the banner "Demo: invented data" on every page; the buttons "Pause plan" and "Set deadlines" (maintainers only; hidden for developers).
- **Tiers strip:** per tier its progress, forecast, deadline, status chip, the revision line when revised, and "Why at risk" on an at-risk or late tier. The revision line is "Moved 1 time · First set <date> · +<n> working days" after one move and "Moved <n> times · First set <date> · +<n> working days" after more (the same two forms wherever the move count shows: the Deadlines sheet, Keyring). The slip reads "+<n> working days" when later than the first date, "−<n> working days" when earlier, and "±0 working days" when back on it.
- **Graph**, folded to tiers. Each tier row opens to its review areas; each area to its steps; a tier row reads "P0", "P1"…; an area row reads the area's name exactly as the plan's graph writes it (`area`, e.g. "rooms", "controls", "board", "journeys"), lower case, the same spelling the review queue and "Review packet for <area> is ready." use, with the accessible name "Review area <area>"; each step to its PRs (nodes). Every row shows: "<merged> of <total>", a bar, and live dots, one per running agent, coloured and shaped by phase group (writing: blue round dot; testing: violet square; fixing: orange triangle; waiting: grey ring; paused: hollow); the row's accessible name includes them in words ("2 agents: writing, fixing"). A step row shows its state in words: "Blocked by 7.4", "Ready", "Claimed by <agent> (<developer>)", "PR #<n> open", "Checks red (round <n> of 2)", "In review", "Waiting for a person: security read", "Waiting for a person: changes CI workflows", "Waiting for a person: changes `<path>`" (a path agents may not change), "Waiting for a maintainer's read: changes `<path>`" (any other control path), "Held by <person>: <reason>", "Restacked on feat/<plan> at <sha>", "Merged". Buttons "Fold all" and "Open all"; "Critical path only" filters to the chain that sets the tier's forecast. On a phone the graph is the same tree as a list. Opening a step opens its drawer.
- **Velocity:** title "Velocity"; one tier's burn-up at a time, the tier of the plan's headline by default, chosen with tier chips "P0", "P1", "P2" (and "P3" when the plan has P3 steps). The chart's label is "<tier> burn-up · <merged> of <total> steps merged" ("P1 burn-up · 5 of 9 steps merged"): merged steps (up) against working days (across), solid to today, dashed from today to the p50 forecast, and an amber vertical line labelled "Deadline <date>" (none for a tier with no deadline). Beside it "<x> steps merged per working day over the last 10 working days". In P0, before the simulation, the label is "<tier> burn-up · <merged> of <total> steps merged" with "Forecast <date> at the current pace" and no deadline line.
- **Agents on this plan**, **Deadlines history** (per tier: "<old date> → <new date>, <who>, <when>: <why>").

**Step drawer** (a step row or an agent card opened, from P1): "<step id> <step title>", its state, and "Timeline" with "Newest last.": claims ("Claimed by <agent> (<developer>) <time>"), phase runs, each shown whole with its times ("Writing code 08:20–09:10 (50 min)", "Running unit tests 09:10–09:12: 3 failed (<path>)"), the running one as "<phase> since <time> (<duration>)", pushes ("Pushed <sha>, <n> files, <time>"), check results, verdicts, handoffs, requests and who made them, and the merge gate's reasons word for word ("Not merged: review verdict missing at <sha>"). The timeline is kept for the step until the plan is done, though raw activity is pruned after 7 days (§3.3).

**Why at risk** (an at-risk or late tier, from P1): "Why <tier> of <plan> is at risk"; "Critical path": its chain with each step's state; "<n>% of the forecast is waiting on people"; "Levers": those of §3.13, each with the forecast it gives, each opening its item; and, when the at-risk alert is taken, "Before you take it, choose one:" with "Accept the risk until" (a date, default the tier's p50 forecast, and "Reason"), "Move deadline", or a lever by its name ("Read PR #57 today"), and the button "Take it".

**Agent card / agent panel:** "<agent name> · <developer>'s <machine label>"; "<step id> <step title>"; the phase in words (§3.8) with "for <duration>"; the last detail ("`yarn jest packages/core/…`"); "Last push <age> ago"; buttons "Pause", "Stop", "Reassign" (and "Resume" when paused). With a VDC: "May: <steps> · <Merging allowed | No merging> · Until <date>". States: "Pausing: finishing its current change" · "Paused" · "Paused by <person> <time>" · "Stopping…" · "Stopped" · "Paused: usage limit until <time>" · "Revoked" · after a move "Continued on <developer>'s <machine label>: uses <developer>'s usage". A step freed by a stop shows "Free"; a held one "Held by <person>: <reason>".

**Confirmations.**
- Pause one: no extra confirmation; the passkey prompt is the confirmation.
- "Pause…": a sheet "Pause agents" with "My agents (<n>)", "This plan (<n>)" and "Everyone's (<n>)", each counting the agents not already paused (default "My agents" for a developer, the current plan for a maintainer on a plan page, "My agents" on "Now"), "Each finishes its current change, pushes it and waits.", buttons "Pause" and "Cancel". Then the top bar chip "Pausing: <k> of <n> paused · <machine label> hasn't answered" while a runner has not answered, or "Pausing: <k> of <n> paused · <agent> is finishing its current change" once all have; it opens the list per runner and goes when every agent has paused.
- "Stop": a sheet "Stop <agent>?" with "Stop and hold the step" and "Stop and free the step" (the default as §3.7), "Unpushed: <n> files changed since its last push <age> ago, on <machine label>." (or "Nothing unpushed."), "Reason (optional)", buttons "Stop" and "Cancel". After it, "Stopped <agent>." with "Undo: resume" for 10 s.
- "Stop all": "Stop all agents now? Unpushed work stays on each machine and every step is freed." Buttons "Stop all" and "Cancel".
- "Reassign": a sheet "Reassign <step id>" with "To": "Any free agent" first, then each runner as "<developer>'s <machine label> · <n> free slots · 5-hour window <pct>% · prefers <areas>"; "Reassign"; under it "The current agent pauses and hands off first."

**After a request:** a message per outcome. Outcomes that change nothing ("Not allowed…", "Expired…", "Refused…") stay until dismissed and are repeated in the page's status region; the others are toasts of 6 s: "Paused" · "Stopped <agent>." · "Reassigned to <agent>" · "Already paused" · "Already done by <person> <age> ago: <action>" · "Not allowed: only a maintainer can reassign a step" (the role rule named) · "Expired: the request took too long to arrive. Try again." · "Cancelled. Nothing was sent." · "Refused by <runner>: <reason>" · "Revoked" · for an invited agent, "Refused: <agent>'s invitation does not allow merging" and "Refused: step <id> is outside <agent>'s invitation". The "Not allowed" message always names the rule: "Not allowed: only a maintainer can <reassign a step | set deadlines | take in cloud work | accept a security-boundary or irreversible assumption | …>"; a high-risk request signed with an SSH key gets "Not allowed: <action> needs a passkey."

**Alerts after acting.** On other devices a taken alert shows "<person> has it · <age>"; a link to an alert that has cleared opens it with "Resolved <time> by <person or agent>: <action>".

**Push and Signal text.** "<subject>. <why> Open: <link to the item>". Web push carries the buttons "I'll take it" and "Open" (neither needs a signed request). The installed board's app badge counts the urgent alerts the person owns.

**Snooze** (on a card or the detail): "Snooze 1 hour", "Snooze until tomorrow 09:00"; when either would outlive the item's slack the button reads "Snooze (becomes urgent at <time> anyway)".

**Notifications** (from P1): "Notifications"; per class ("Urgent", "Waiting for you", "At risk", "Milestones", "Notices") a switch per channel ("Board" always on, "Web push", "Digest", "Signal" for urgent only); "Quiet hours" from and to, and "Quiet days" as day chips "Mon" to "Sun"; "During quiet hours, still notify me for:" "Urgent items I own", "Any urgent item", "Nothing"; "Digest at" two times; "Save". After saving: "Notification settings saved."

**Set deadlines** (maintainers): a sheet titled "Deadlines for <plan>" with one date field per tier (P0, P1, P2, and P3 only if the plan has P3 steps), each showing the forecast beside it ("Forecast <p50>, likely by <p85>"); while a date is edited, its preview ("→ On track (likely by <p85>)", "→ At risk (forecast <p50>, likely by <p85>)", "→ Late (forecast <p50>)"), "Use likely date (<p85>)", and the alerts it would change ("<n> escalated item returns to the queue"); "Reason (required) · Why is it moving?" only once a date differs from an existing deadline; the button "Save deadlines". Refused when a tier's date is before the previous tier's: "P1's deadline can't be before P0's." After saving: "Deadlines saved. Forecast updated." A passed deadline: "Deadline passed <date>".

**Review queue:** title "Review queue"; "Start reviewing (<n>, ~<m> min)" and "Clear what blocks <tier>" (filters to items on a critical path); groups "Security reads", "Review packets", "Decision batches", "Drafts to approve" (companions, upstream checks, sweeps, triage summaries), "Take in"; each item with its plan, area, age, "Slack <n> working days" (or "No deadline"), "Costs <tier> ~<x> days per day waiting", an estimated read time "~<m> min" (from recent waits for its kind and its diff size), "View diff" for a PR or branch, and "Becomes urgent <day> <time>" in amber or "<subject>. Waiting on you is now making <tier> late." in red; sorted by slack, then oldest first, with items that have no deadline last. "Costs <tier> …" shows only on items on a tier's critical path. From P2, a tick box per approval and "Approve <n> · one passkey". Empty: "The queue is empty." The "Take in" group lists each cloud branch as a row with a tick box: line 1 "<plan> · <step id> <step title>"; line 2 its details, "+<added> −<removed> in <n> files · <k> commits · <checks>", where `<checks>` is "Checks passed", "Checks failed: <check>", "Checks running" or "No checks", and "1 commit" in the singular; line 3 "Pushed <age> ago"; on the right "View diff" (GitHub's compare view of the branch against its base). Under them the button "Take in <n>" (the ticked count); while the runner works: "Taking in <n> branches…"; then "Taken in: <n>. Skipped: <k>." with, for a skipped branch, "Changed after you approved it".

**Review session** (from P1): one item at a time in slack order: "<i> of <n>: <subject>"; the item on the left (for a PR its diff stat "+<added> −<removed> in <n> files" and "View diff"; the packet or the batch); its actions on the right, the primary first; "Next: <subject>" preloaded. Keys: `j` next, `k` previous, `a` the primary action, `h` hold, `o` open on GitHub, `t` take, `s` snooze, `?` help. Ends with "Queue clear." or "<n> left, none urgent."

**Agents:** "Agents" with "Mine / All"; one card per agent as above, grouped by runner.

**Runners:** the capacity line "Capacity: <n> of <m> slots in use · <k> free", followed, when a runner is at a usage limit, by "· <developer> limited until <time> · restores <k> slots at <time>"; a paused agent keeps its slot; one row per runner: "<developer>'s <machine label>", state ("Up", "Strained: no new work", "Usage limit until <time>", "Down since <time>"), "<n> of <cap> agents", "5-hour window <pct>% · week <pct>%", "No new jobs between <hh:mm> and <hh:mm>" when set, "Accepts handoffs: <yes | critical path only | no>", and "Clock <n> s off" when its clock is more than 30 s from the service's. Empty: "No runners yet. Start one with `crctl runner start`."

**Decision batch** (a `decisions` item opened, on the board or in Keyring): title "<n> decisions to accept or reject."; per decision its step, the decision in one line, "Why: <reason>" and "If wrong: <fallback>" (from the decision-log entry), and the link "Reject on GitHub", which opens the entry's line in its PR for a review comment (a roster member's review comment starts a `fix` job, §3.11); at the end the button "Accept <n> decisions" ("Accept 1 decision"), one signed `accept-decisions` request for the batch. A decision rejected on GitHub drops out of the batch and the count.

**Who wrote it** (People room, and every place an author shows): a person is their name with a round initial avatar and no badge, and "(not asked)" after the name on a reply to an ask that names someone else; an agent is "<agent> · <developer>'s <machine label>" with a square agent avatar and the badge "agent"; the service is "Control room" with a square avatar in the accent colour and the badge "system". The badge is text, so it is read out as part of the name ("agent-3, agent, Ana's machine 1").

**People room** (P2): the messages, newest last, with object cards; an agent's message carries a badge reading "agent" and "<agent> · <developer>'s <machine label>"; the service's come from "Control room" with the badge "system"; an `ask` card shows "<agent> asks <person>:", the question, "Recommendation: <text>", the action buttons with the recommended one first, "Waiting for <person>" with its age until answered, and after an answer, "Answered by <person>: <action>". A typed reply shows under the ask as an answer, marked "<person> (not asked)" when the ask names someone else, and does not change the hold. The composer "Write a note…" and "Send". Empty: "No messages yet."

**Accessibility (board).** Every state is said in words, never only by colour (chips and dots carry text and `aria-label`s, and the phase groups differ in shape as well as colour); the graph is a tree (`role="tree"`) navigable by keyboard; live announcements (`aria-live="polite"`) are made only for state changes of the person's own agents and for new alerts addressed to them, urgent ones assertively, with "Mute live announcements" in Notifications; messages that report a refused or expired request stay until dismissed and are mirrored in a status region; touch targets at least 44 × 44 px on the phone, with the primary button visually distinct; contrast at least 4.5:1; from P1 the board follows the device's light or dark setting (`prefers-color-scheme`).

### 6.3 Keyring screens

All are above the tabs (pushed from Settings → Control room), so none shows the tab bar.

| Screen | Header title | Content and copy | Main action |
|---|---|---|---|
| Developer options row | "Developer options" (the existing screen's own title, `Screens.Developer`) | switch row "Control room" with "Plan status and agent controls (for developers)" | none (a switch) |
| Control room | "Control room" | first "Needs you", with "See all <n>" beside the section title (`<n>` the count of the Needs you screen's own and unowned items), which opens Needs you; under it at most two rows, the urgent items first and then the person's own waiting item with the least slack, each with its subject, "<plan> · <age>", a chevron, and its primary action as a button (signed in the app, step 7.23), then items others own as one line "Team: <n> items owned by others" ("1 item"), which opens the board; then the heading "Plans" and per plan a row: name, status chip text ("On track", "At risk", "Late", "No deadline"), "<n> need you", "<n> agents working" ("1 agent working") | none in the header; a secondary "Pause…" at the end of the list |
| A plan | the plan's name | tiers with "<merged> of <total> steps", "Deadline <date>" or "No deadline", the chip; "Agents" rows ("<agent> · <developer>'s <machine label> · <step id> · <phase in words>", or "Paused by <person>") | none (rows open the agent sheet) |
| Agent sheet | (bottom sheet) "<agent>" | "<step id> <step title>", the step's state, the phase, "<developer>'s <machine label>", "Last push <age> ago"; for an invited agent "May: <steps> · <No merging | Merging allowed> · Until <date>" | "Pause" (or "Resume"); secondary "Stop", "Reassign"; for an invited agent (maintainers), apart from those and styled as destructive, "Revoke" |
| Pause | (bottom sheet) "Pause agents" | "My agents (<n>)", "This plan (<n>)", "Everyone's (<n>)"; "Each finishes its current change, pushes it and waits." | "Pause"; secondary "Cancel" |
| Needs you | "Needs you" | sections "Urgent", "At risk", "Waiting for you", with the same items as the home screen's "Needs you" (own and unowned; "Team: <n> items owned by others" last); each row with its subject, "<plan> · <age>", a chevron and its primary action as §6.5 gives it ("Accept assumption" and "Approve packet", signed in the app; "Review decisions", which opens the decision batch in the app (§6.2, "Decision batch"), where "Accept <n> decisions" is signed in the app; "Read on GitHub" for a security read, which is done on GitHub; "Why at risk", which opens the board) | each row's primary action; the chevron opens the item, and "Open" in it goes to the board in the browser |
| Decision batch | "Decisions" | "<n> decisions to accept or reject."; per decision its step, the decision in one line, "Why: <reason>", "If wrong: <fallback>" and "Reject on GitHub" (opens the entry's line in its PR in the browser), as the board's (§6.2, "Decision batch") | "Accept <n> decisions" (one signed `accept-decisions` request through the person's VTA, step 7.23); secondary "Open on the board" |
| Invite an agent | "Invite an agent" | "Scan the code your agent's machine shows, or paste it."; after scanning: "Plan" (a picker), "Steps" (a picker listing each step's id, title and state, "Ready" or "Blocked"), "May merge into the feature branch" (a switch, off by default), under it "Off: its PRs wait for another agent or a person to merge them." or, on, "On: it may merge its PRs into feat/<plan> once the merge gate passes.", "Until" (a date picker, default the tier's deadline, at most 7 days) | "Continue" |
| Waiting for approval | "Invite an agent" | after "Continue": a spinner and "Waiting for the approval request…", "This takes a few seconds. Keep this screen open."; it ends when the consent request arrives (then Approve). After 60 s with nothing: "The approval request didn't arrive.", "Check that the agent's machine is online and still shows the code, then try again." | "Try again" (sends the code again); secondary "Cancel" (nothing granted) |
| Approve | "Approve" | "Let <agent> work on <plan>?", "It may: build steps <ranges>", "It may not merge" or "It may merge into feat/<plan>", "Until <date>", "Runs on <developer>'s <machine label> with <developer>'s Claude login", "Commits as <name> <email>", "You can revoke it at any time." | "Approve"; secondary "Decline" |
| Invitation expired | "Invite an agent" | error notice "This invitation has expired." with "Ask for a new code on the agent's machine." | "Scan again" |
| Can't reach | "Control room" | a banner "Can't reach the control room. Last status <time>." above the last status the screen had, which stays readable | "Try again" (in the banner) |
| Not on a roster | "Control room" | "You're not on any plan's roster yet. Ask a maintainer to add you." | none |
| Declined | (on the agent's machine) | `crctl agent invite-code` prints "Declined" | none |
| Refused | (message, kept until dismissed) | "Not allowed: only a maintainer can reassign a step" (the role rule named, as on the board) | none |

**Accessibility (Keyring):** the chips are text; every button has an accessible label with its object ("Pause agent <agent>"); the agent sheet's state is read as the row's value; "Revoke" is announced as destructive.

### 6.4 `crctl`

`crctl status [--plan <plan>]` · `crctl runner start|stop|remove|status` · `crctl caps set --agents <n> --five-hour <pct>% --weekly <pct>% [--no-new-jobs <hh:mm-hh:mm>] [--accept-handoffs yes|critical-path|no]` · `crctl pause|resume <agent|--mine|--all|--plan <plan>>` · `crctl stop <agent> --hold|--free [--why "<reason>"]` · `crctl assign <node> [--to <agent|developer>]` · `crctl reassign <node> --to <agent|developer>` · `crctl deadline set <plan> <tier> <date> --why "<reason>"` · `crctl job start investigate|sweep|upstream-check <plan>` · `crctl push`, `crctl install` and `crctl handoff` (inside an agent's worktree, through the job's local endpoint) · `crctl runner check` · `crctl demo` (P3) · `crctl agent invite-code` · `crctl plan add <repo> <plan>` · `crctl roster add|remove <key or person>`.

Output, exact: `Runner started on <machine label>. It shows on the board under Runners.` · `Not allowed: <ssh key> is not on the roster. Ask a maintainer to add it.` · `The control room did not answer. Your runner keeps trying.` · `Caps saved: <n> agents at once, <pct>% of your 5-hour window, <pct>% of your weekly window.` · `Paused <agent>.` · `Stopped <agent>; step <id> held.` · `Pushed <n> commits to <branch>.` · `Not pushed: <commit> <reason>.` (the reasons of §3.7, "Pushing") · `Not started: <path> could not be restored from <feature branch>.` · `Not installed: <path> differs from <feature branch>. Agents may not change it.` · `Sandbox checked on <machine label>: <n> of <n> limits held.` · `Sandbox check failed on <machine label>: <limit>. No agent starts here.` · `Not allowed: <action> needs a passkey.` · `Not allowed: only a maintainer can reassign a step.` · `No agents of yours yet. Start a runner: crctl runner start`.

### 6.5 Alerts: reasons and copy

The subject is line 1 of a card; the why line is line 2 (§6.2). Values are filled at run time.

| Reason | Class | Subject | Why line |
|---|---|---|---|
| `fence-refused` | urgent | "<agent> tried to <push to | merge into> <branch> and was stopped." | "Stop and hold keeps the step from another agent." |
| `feature-red` | urgent | "<feature branch> is red: <check> failed after merging PR #<n>." | "Nothing more merges into it until it is green." |
| `security-finding` | urgent | "Security sweep found a <critical | high> issue in <area>." | "Found <time>; <n> steps touch <area>." |
| `app-token` | urgent | "The control room can't use its GitHub identity. Nothing can merge." | "Since <time>." |
| `no-capacity` | urgent | "No runner can take work: <n> steps are ready." | "<developer> limited until <time>; others full or down." |
| `blocking-critical` | urgent | "Step <step> of <plan> needs your decision before it can go on: <question>" | "On <tier>'s critical path." |
| `lost-work` | urgent | "<machine label> went silent with unpushed work on <step>." | "On <tier>'s critical path; last push <age> ago." |
| `secret-found` | urgent | "<agent>'s <commit | PR text | review | handoff> looked like it contained a secret (<kind>) and was held back." | "Nothing was pushed or posted." |
| `unknown-push` | urgent | "<branch> got a push the control room did not make (<sha>)." | "Nothing merges from it until a maintainer has looked." |
| `escalated` | urgent | "<subject of the original>. Waiting on you is now making <tier> late." | "Slack used up: <tier> forecast <p50>, deadline <date>." |
| `sec-read` | queued | "PR #<n> crosses a security boundary and needs your read." or, for a control path, "PR #<n> changes `<path>` and needs your read." | "Slack <n> working days." |
| `packet` | queued | "Review packet for <area> is ready." | "Slack <n> working days." |
| `decisions` | queued | "<n> decisions to accept or reject." | "Slack <n> working days." |
| `draft` | queued | "<kind> draft ready for <plan>." | "Slack <n> working days." or "No deadline." |
| `take-in` | queued | "<n> cloud branches ready to take in." | "Oldest pushed <age> ago." |
| `held-rounds` | queued | "<step> is still red after two rounds and needs you." | "Last failure: <check>." |
| `blocking` | queued | "Step <step> of <plan> needs your decision: <question>" | "Off the critical path." |
| `stalled` | queued | "<step> stalled three times." | "Last stall: <no sign of life for 20 min | a command over its cap>." |
| `lease-expired` | queued | "<agent>'s claim on <step> expired; the step is offered again." | "Its runner stopped answering at <time>." |
| `runner-silent` | queued | "<machine label> has been silent for <n> minutes." | "<n> agents were running." |
| `workflow-files` | queued | "<step> changes CI workflows and needs a person to build it." | "Agents cannot push workflow files." |
| `control-path` | queued | "<step> changes `<path>`, which agents may not change, and needs a person." or "<step> can't start: `<path>` could not be restored from <feature branch>." or "<step> can't install: `<path>` differs from <feature branch>." | "Agents cannot change the files that set up agents, hooks or the package manager." |
| `graph-changed` | queued | "The graph of <plan> changed after sign-off." | "Steps follow the signed-off graph until a maintainer signs off again." |
| `no-reviewer` | queued | "PR #<n> is waiting for a reviewing agent." | "Only the runner that built it has room." |
| `clock-skew` | queued | "<machine label>'s clock is <n> s off." | "Its requests may be refused; stop and pause still work." |
| `cross-plan` | queued | "<step> of <plan> and <step> of <other plan> both change <file>." | "One waits until the other merges." |
| `at-risk` | at-risk | "<tier> of <plan> is at risk: forecast <p50>, deadline <date>, likely by <p85>." | "Slack <n> working days." |
| `gate-passed` | milestone | "<plan> passed its planning gate." | none |
| `tier-built` | milestone | "<tier> built: exit demonstration due." | none |
| `plan-done` | milestone | "<plan> is done." | none |
| `paused-by-other` | notice | "<person> paused <n> of your agents." | "At <time>, scope <My agents | This plan | Everyone's>." |
| `handoff-received` | notice | "Took over <step> from <developer>'s <machine label> (<why>)." | none |
| `deadline-moved` | notice | "<person> moved <tier> of <plan> from <date> to <date>: <why>" | none |

**Actions per reason.** The primary (recommended) action first, then the secondary ones in order. A card shows the primary, the first secondary and "Open"; the alert detail and the review session show them all. "Signed" means the button builds a signed request of that type (§3.5) and asks for the passkey, or in Keyring the VTA; "link" means it only opens something and needs sign-in alone. Every alert of class `urgent`, `queued` and `at-risk` also carries, in its detail, "I'll take it", "Hand to <person>" and the snooze choices (sign-in only, §3.14), and every alert "Open" (a link to the item). A button the person's role does not allow is not shown (§3.5). An `escalated` alert carries the actions of the alert it escalated.

| Reason | Primary | Secondary | Signed |
|---|---|---|---|
| `fence-refused` | "Stop agent…" (opens the Stop sheet with "Stop and hold the step" selected) | "Pause agent" | both: `stop` (`then: hold` or `free`), `pause` |
| `feature-red` | "Open failed check" | "Pause plan" | "Pause plan": `plan-pause`; the other is a link |
| `security-finding` | "Open finding" | "Pause plan" | "Pause plan": `plan-pause` |
| `app-token` | "Open setup guide" | none | none: the fix is the service's configuration (§8.4) |
| `no-capacity` | "Raise my cap until <reset>" | "Open runners" | "Raise my cap…": `caps` (the person's own runner) |
| `blocking-critical`, `blocking` | "Accept assumption" | "Hold step", "Reassign" | all three: `accept-assumption`, `hold`, `reassign` |
| `lost-work` | "Hold step" (keeps the step for the silent machine's unpushed work) | "Open handoff" | "Hold step": `hold` |
| `secret-found` | "Stop agent…" (opens the Stop sheet with "Stop and hold the step" selected) | "Open step" | `stop` (`then: hold` or `free`) |
| `unknown-push` | "Hold step" | "Open step" | "Hold step": `hold` |
| `escalated` | the original alert's | the original alert's | as the original |
| `sec-read` | "Read on GitHub" (the read is the maintainer's approving review on GitHub, §3.10) | "Hold step" | "Hold step": `hold`; the review itself is made on GitHub |
| `packet` | "Approve packet" | "Open packet" | "Approve packet": `approve-packet` |
| `decisions` | "Review decisions" (opens the batch, §6.2 "Decision batch") | none | "Accept <n> decisions", at the end of the batch: `accept-decisions` |
| `draft` | "Open on GitHub" (the draft is a PR) | none | none |
| `take-in` | "Take in <n>" | "View diffs" | "Take in <n>": `take-in` |
| `held-rounds` | "Open PR" | "Reassign", "Unhold" | "Reassign": `reassign`; "Unhold": `unhold` (agents may try again) |
| `stalled` | "Open step" (the step drawer) | "Reassign", "Hold step" | `reassign`, `hold` |
| `lease-expired` | "Open step" | "Hold step" | "Hold step": `hold` |
| `runner-silent` | "Open runner" | "Pause its agents" | "Pause its agents": `pause` with the runner as target |
| `workflow-files` | "Open step" | "Hold step" | "Hold step": `hold`; a person builds the step by hand |
| `control-path` | "Open step" | "Hold step" | "Hold step": `hold`; a person makes the change by hand |
| `graph-changed` | "Sign off plan" | "Open plan" | "Sign off plan": `plan-sign-off` |
| `no-reviewer` | "Open runners" | "Raise my cap until <reset>" | "Raise my cap…": `caps` (the person's own runner) |
| `clock-skew` | "Open runner" | none | none: the fix is the machine's clock |
| `cross-plan` | "Open both steps" | "Hold step" (the one that should wait) | "Hold step": `hold` |
| `at-risk` | "Why at risk" | "I'll take it" (asks for one choice: "Accept the risk until", "Move deadline" or a lever, §6.2 "Why at risk") | the choice: `accept-risk` or `set-deadline`; a lever opens its item |
| `gate-passed` | "Sign off plan" | "Open plan" | "Sign off plan": `plan-sign-off` |
| `tier-built` | "Open checklist" | "Record demo" | "Record demo": `record-demo` |
| `plan-done` | "Open release PR" | none | none: a maintainer merges it on GitHub |
| `paused-by-other` | "Resume" | "Open" | "Resume": `resume` (own agents) |
| `handoff-received` | "Open step" | none | none |
| `deadline-moved` | "Open deadlines" | none | none |

The alert object's `actions[]` (§3.14) holds these in order, each `{ label, request?, link? }`.

## 7. Steps and acceptance criteria

### 7.0 Tiers, lanes and order

Each tier is a complete, working product that builds on the one before. If time runs
out after any tier, what exists works. A tier's exit criterion is "ships and works on
its own", shown by a named demo or test, never "all its items are done". No step
depends on a later tier. At each tier's exit the tool's feature branch is merged into the tool's `main` and a maintainer tags a signed release there, and the exit demonstration runs on that release (§3.1, "Each tier reaches `main` at its exit"; an owner question of §11 that blocks 7.5 and the P0 exit). Every step but 7.22, 7.23, 7.24 and 7.26 is a PR in the tool's own repository (`vti-agent-control-room`); those four are PRs in this repository.

| Tier | Exit criterion | Demo or test |
|---|---|---|
| P0 | The maintainers, signed in with GitHub, see on desktop and phone every plan's progress, the folded graph, velocity and a projected finish at the current pace, which agent of whose is on which step and what it is doing, live; agents are still started by hand with `crctl`, and the planning-gate investigator pass has run as the tool's first job | "Watch demo": two developers start agents with `crctl`, both boards show them within 5 s; the investigator pass for a real plan runs and links its findings |
| P1 | Agents on each developer's machine, sandboxed with no credential, take ready steps by themselves, build, get a separate agent's review and merge into the feature branch only, their commits signed and pushed by their runners; people pause, stop, resume and reassign one or all from web or terminal; limits hand work on; deadlines are set and revised with history, and the forecast explains a risk; alerts reach their owners in three classes with escalation, and asks are answered from the alert card; the review queue batches what can wait | "Drive demo": a small plan in a scratch repository built end to end by agents of both developers, with a scoped pause from a phone, a stop and hold, a usage-limit handoff, a deadline revision that escalates a queued read to a Signal message (or, where the Signal relay's input of setup S8 is not yet done, a web push), a blocking question answered with "Accept assumption" from a phone, an agent's read of the developer's SSH keys failing, and a refused push to a protected branch |
| P2 | The team works with the people room and asks, takes in cloud work in batches, joins other agents through the open interface, can run the rooms on a VTC, steers from Keyring behind the developer switch, and invites an agent with a VDC whose limits are enforced for claiming and merging | "Trust demo": in Keyring, invite an agent limited to two steps with no merging; its out-of-scope claim and its merge are refused; revoke stops it; the same plan's rooms on the lab VTC (or the Farm's, when it answers) |
| P3 | A demo mode with invented data, Keyring alerts with the app closed, and a weekly slip retro | the demo board on invented data; an urgent alert on a locked phone; a retro draft on a real plan's history |

| Lane | Owner | Steps |
|---|---|---|
| Service and board | Tool maintainers | 7.1, 7.2, 7.3, 7.14, 7.15, 7.17, 7.25, 7.27 |
| Rooms and requests | Tool maintainers | 7.4, 7.7, 7.18, 7.21 |
| Runner and jobs | Tool maintainers | 7.5, 7.6, 7.9, 7.10, 7.13, 7.16, 7.19, 7.20 |
| Dispatch, verify and merge | Tool maintainers | 7.8, 7.11, 7.12 |
| Keyring | Keyring maintainers | 7.22, 7.23, 7.24, 7.26 |
| Setup | Keyring maintainers and a GitHub admin | §8.4 |

<!-- plan-graph:diagram acr: generated by scripts/plans/graph/plan-graph.ts write; do not edit -->
```mermaid
flowchart LR
    acr_7_1["7.1 Plan and GitHub reader (P0)"]
    acr_7_2["7.2 Sign-in and roster (P0)"]
    acr_7_3["7.3 The board, read-only (P0)"]
    acr_7_4["7.4 Room port and the stand-in rooms (P0)"]
    acr_7_5["7.5 Runner, observe mode, and live activity (P0)"]
    acr_7_6["7.6 First job: the planning-gate investigator pass (P0)"]
    acr_7_7["7.7 Signed requests (P1)"]
    acr_7_8["7.8 Dispatcher: claims and leases (P1)"]
    acr_7_9["7.9 Runner, automatic mode, the sandbox and the fence (P1)"]
    acr_7_10["7.10 Pause, stop, resume and reassign (P1)"]
    acr_7_11["7.11 Verifiers and the reviewing agent (P1)"]
    acr_7_12["7.12 Merge gate and restacking (P1)"]
    acr_7_13["7.13 Limits: usage, machine strain and stalls (P1)"]
    acr_7_14["7.14 Deadlines, forecast and slip (P1)"]
    acr_7_15["7.15 Alerts and escalation (P1)"]
    acr_7_16["7.16 The process jobs (P1)"]
    acr_7_17["7.17 The review queue, the review session and the step drawer (P1)"]
    acr_7_18["7.18 The people room (P2)"]
    acr_7_19["7.19 Cloud take-in and batch approvals (P2)"]
    acr_7_20["7.20 The open interface and a second adapter (P2)"]
    acr_7_21["7.21 VTC data rooms adapter (P2)"]
    acr_7_22["7.22 Keyring: Control room screens (P2)"]
    acr_7_23["7.23 Keyring: signed actions (P2)"]
    acr_7_24["7.24 Inviting an agent over HCP with a VDC (P2)"]
    acr_7_25["7.25 Demo mode with invented data (P3)"]
    acr_7_26["7.26 Keyring alerts with the app closed (P3)"]
    acr_7_27["7.27 Weekly slip retro (P3)"]
    acr_7_1 --> acr_7_2
    acr_7_1 --> acr_7_3
    acr_7_2 --> acr_7_3
    acr_7_2 --> acr_7_5
    acr_7_4 -. contract .-> acr_7_5
    acr_7_5 --> acr_7_6
    acr_7_2 --> acr_7_7
    acr_7_4 --> acr_7_7
    acr_7_5 --> acr_7_8
    acr_7_7 --> acr_7_8
    acr_7_8 --> acr_7_9
    acr_7_9 --> acr_7_10
    acr_7_1 --> acr_7_11
    acr_7_8 --> acr_7_11
    acr_7_9 --> acr_7_11
    acr_7_9 --> acr_7_12
    acr_7_11 --> acr_7_12
    acr_7_10 --> acr_7_13
    acr_7_3 --> acr_7_14
    acr_7_7 --> acr_7_14
    acr_7_11 --> acr_7_15
    acr_7_14 --> acr_7_15
    acr_7_8 --> acr_7_16
    acr_7_11 --> acr_7_16
    acr_7_9 --> acr_7_16
    acr_7_7 --> acr_7_17
    acr_7_15 --> acr_7_17
    acr_7_4 --> acr_7_18
    acr_7_7 --> acr_7_18
    acr_7_15 --> acr_7_18
    acr_7_7 --> acr_7_19
    acr_7_9 --> acr_7_19
    acr_7_9 --> acr_7_20
    acr_7_4 --> acr_7_21
    acr_7_7 --> acr_7_22
    acr_7_15 --> acr_7_22
    acr_7_22 --> acr_7_23
    acr_7_12 --> acr_7_24
    acr_7_23 --> acr_7_24
    acr_7_3 --> acr_7_25
    acr_7_15 --> acr_7_26
    acr_7_22 --> acr_7_26
    acr_7_14 --> acr_7_27
    linkStyle 0,3,5,8,10,14,20,26,35,36,38 stroke-width:4px
```

Longest chain of PRs in which each can start only after the one before, ending in each tier (thick above; counted in PRs, not effort):

- P0 (4 PRs): 7.1 → 7.2 → 7.5 → 7.6
- P1 (8 PRs): 7.1 → 7.2 → 7.5 → 7.8 → 7.9 → 7.11 → 7.15 → 7.17
- P2 (10 PRs): 7.1 → 7.2 → 7.5 → 7.8 → 7.9 → 7.11 → 7.15 → 7.22 → 7.23 → 7.24
- P3 (9 PRs): 7.1 → 7.2 → 7.5 → 7.8 → 7.9 → 7.11 → 7.15 → 7.22 → 7.26
<!-- /plan-graph:diagram -->

**Repositories.** Every step but the Keyring ones is built in `vti-agent-control-room`, the tool's private repository, on its own `feat/agent-control-room` branch; steps 7.22, 7.23, 7.24 and 7.26 are built in this repository on Keyring's `feat/agent-control-room`. The graph records this as each node's `repo` (`vti-agent-control-room`; no `repo` for nodes in this repository), and the stack table below numbers both repositories' PRs in one order.

*The diagram and the longest chain per tier are generated from [`agent-control-room-plan.graph.json`](./agent-control-room-plan.graph.json); the critical path runs through the roster (7.2), the runner's observe mode (7.5), the dispatcher (7.8), the runner (7.9), the reviewing agent (7.11), the alerts (7.15) and the review queue (7.17) in P1, and through the Keyring screens (7.22, 7.23) to the invitation (7.24) in P2.*

| PR n of N | Step | Tier | Base | Can start after |
|---|---|---|---|---|
| 1 of 27 | 7.1 | P0 | feat/agent-control-room | none |
| 2 of 27 | 7.2 | P0 | PR 1 | PR 1 |
| 3 of 27 | 7.3 | P0 | PR 2 | PR 1, PR 2 |
| 4 of 27 | 7.4 | P0 | feat/agent-control-room | none |
| 5 of 27 | 7.5 | P0 | PR 4 | PR 2, PR 4 contract; merges after PR 2, PR 4 |
| 6 of 27 | 7.6 | P0 | PR 5 | PR 5 |
| 7 of 27 | 7.7 | P1 | feat/agent-control-room | PR 2, PR 4 |
| 8 of 27 | 7.8 | P1 | PR 7 | PR 5, PR 7 |
| 9 of 27 | 7.9 | P1 | PR 8 | PR 8 |
| 10 of 27 | 7.10 | P1 | PR 9 | PR 9 |
| 11 of 27 | 7.11 | P1 | PR 9 | PR 1, PR 8, PR 9 |
| 12 of 27 | 7.12 | P1 | PR 11 | PR 9, PR 11 |
| 13 of 27 | 7.13 | P1 | PR 10 | PR 10 |
| 14 of 27 | 7.14 | P1 | feat/agent-control-room | PR 3, PR 7 |
| 15 of 27 | 7.15 | P1 | PR 14 | PR 11, PR 14 |
| 16 of 27 | 7.16 | P1 | PR 11 | PR 8, PR 9, PR 11 |
| 17 of 27 | 7.17 | P1 | PR 15 | PR 7, PR 15 |
| 18 of 27 | 7.18 | P2 | feat/agent-control-room | PR 4, PR 7, PR 15 |
| 19 of 27 | 7.19 | P2 | feat/agent-control-room | PR 7, PR 9 |
| 20 of 27 | 7.20 | P2 | feat/agent-control-room | PR 9 |
| 21 of 27 | 7.21 | P2 | feat/agent-control-room | PR 4 |
| 22 of 27 | 7.22 | P2 | feat/agent-control-room | PR 7, PR 15 |
| 23 of 27 | 7.23 | P2 | PR 22 | PR 22 |
| 24 of 27 | 7.24 | P2 | PR 23 | PR 12, PR 23 |
| 25 of 27 | 7.25 | P3 | feat/agent-control-room | PR 3 |
| 26 of 27 | 7.26 | P3 | PR 22 | PR 15, PR 22 |
| 27 of 27 | 7.27 | P3 | feat/agent-control-room | PR 14 |

Step 7.4 is two PRs, its contract first; the step keeps one row above, so the 27 rows are 28 PRs, the graph's 28 build nodes:

| Step | Node | PR | What | Can start after |
|---|---|---|---|---|
| 7.4 | `acr:7.4:contract` | PR 4 contract | the object schemas `control-room/1` for every type of §3.4 | none |
| 7.4 | `acr:7.4:port` | PR 4 | the `RoomPort` interface, the `SignedObject` format, the writer rule and the stand-in rooms | PR 4 contract |

"Base" names the branch in the step's own repository: the Keyring steps' feature branch is `feat/agent-control-room` in this repository, and the others' is `feat/agent-control-room` in `vti-agent-control-room`. A Keyring step whose "can start after" names a tool PR waits for that PR to merge into the tool's feature branch.

### 7.1 Plan and GitHub reader (P0)

**Owner:** Tool maintainers

The service skeleton (Bun, TypeScript, SQLite, its configuration, its tests, and the tool repository's own CI workflow running the checks of this plan's §8.4 on every PR) and two readers. **Plans:** from the service's own bare clone of each configured repository (fetched every 60 s and on GitHub push events, never checked out), read every `.graph.json` and its plan as data with `git show <commit>:<path>` and parse them with the tool's vendored copy of the graph functions of `scripts/plans/graph/plan-graph.ts` (graph loading, readiness, chains), plus the plan's step titles, tiers, stories and the `## … Open questions` gate; at the branch head for display until a plan is signed off, and from P1 at the signed-off commit for the dispatcher and the gate (this plan's §3.1, "The plan, read as data"). The service's deployment checks the signed release tag it runs from (this plan's §3.1, setup S13). **GitHub:** through the merge App (installed read-only until setups S3, S11 and S12 are done, setup S2; this step only reads), the PRs, check runs and reviews of each repository; a PR maps to a node by its head branch `wip/<plan>/<node>` or by the `Stack:` and plan-section lines of its description ([`CLAUDE.md`](./CLAUDE.md), "Implementing a plan: stacked PRs").

Acceptance: for this repository's plans with graphs, the service's node list equals `plan-graph.ts ready` and `check` (a test compares them, with the outputs of `plan-graph.ts` recorded as fixtures, never run by the service); given a sign-off commit, a graph or plan changed after it on the feature branch changes no node's type, `needs` or `touches` as the service reports them (`plans-at-sign-off.test.ts`, US-43), and the plan reports `graph-changed`; a test shows that nothing under the service's clones is imported or executed (the clones are bare, and the module loader is given no path into them); a PR on a `wip/` branch, and one found only by its description, both map to their node; a webhook and the 60 s poll both update a PR's state; an unknown or malformed graph is reported, not fatal; the tool repository's CI workflow runs on this step's own PR and is required on its feature branch.

### 7.2 Sign-in and roster (P0)

**Owner:** Tool maintainers

GitHub sign-in for the board (the sign-in App of §3.2, with no permissions, the roster's `githubLogin` matched, the user token discarded at once; §3.22's fallback, the tailnet identity, behind a configuration switch), the sign-in page, the `roster` object, the trust anchor (§3.2) and roster changes by `crctl roster add|remove` signed with a maintainer's SSH request key (the full request machinery comes in 7.7; this step verifies `sshsig-ed25519` for roster changes only). Every API route checks the caller (§3.22).

Acceptance: a person on the roster signs in with GitHub on desktop and on a phone; a GitHub login not on the roster sees "You're not on this control room's roster. Ask a maintainer to add you."; a roster change signed by a non-maintainer key is refused; a roster change signed by a maintainer's key that is not an `sk-` key, or by an `sk-` key whose signature lacks the user-presence flag, is refused, with the same key-kind check as 7.5 and US-52 (§3.5); a roster entry whose request key is not an `sk-` key is refused when added; after sign-in the service holds no GitHub user token (a test inspects its storage) and the sign-in App's installation has no repository permission; a roster object whose chain does not reach the anchor is refused by the service and by a test runner holding the anchor.

### 7.3 The board, read-only (P0)

**Owner:** Tool maintainers

The pages "Now", "Plans", a plan (tiers strip, the folded graph, velocity, agents), "Agents" and "Runners", and the phone's "More" (§6.2), desktop and phone, live over Server-Sent Events, with the first-run checklist, the empty, offline and service-not-answering states and the accessibility rules of §6.2. Velocity and the P0 forecast, a projection at the current pace (§3.13), with status `no-deadline`.

Acceptance: the stories US-1, US-3, US-4 (the projection), US-5, US-6 and US-7 pass as browser tests on desktop and phone widths; the graph folds and opens by tier, area and step and is a keyboard-navigable tree; the projection of a fixture history matches a hand-computed date; with the service stopped, every page stays open with its data "as of <time>" and request buttons off, and with the device offline the board says "You're offline."; every chip and dot has a text alternative; no horizontal scroll at 390 px.

### 7.4 Room port and the stand-in rooms (P0)

**Owner:** Tool maintainers

The `RoomPort` interface and the `SignedObject` format (§3.3), the object schemas `control-room/1` for every type in §3.4 (the **contract**, first PR of the step), the per-type writer rule, and the stand-in rooms in the service: two linked rooms per plan, created with `crctl plan add`, served over the API with Server-Sent Events.

Acceptance: an object with a bad signature, or of a type its writer may not write, is dropped by every reader (tests per type); a `review` verdict from a runner that does not hold the matching `review` claim is dropped; `ifVersion` refuses a stale put; a watch delivers every change in order after a reconnect from a version; the two rooms' `link` objects name each other and a client refuses a mismatched pair; pruning keeps claims, requests and deadlines; every object carries `v`, and an object with an unknown `v` is dropped and logged; a job's key uses the id form of §3.4, and a `job` object moves through `ready`, `blocked`, `held`, `claimed` and `done` as its claim does; a list whose entries pass 12 KiB keeps the newest entries that fit in 12 KiB and a link whose hash matches the full list, and no object serializes to 16 KiB or more (a test with a roster of 30 people and a chain of 40 real-size entries); a job's id never repeats across kinds (a test that every id of every kind in a plan is unique, including the `build` and `story-test` job of the same step number).

### 7.5 Runner, observe mode, and live activity (P0)

**Owner:** Tool maintainers

`crctl runner start` (install as a user service from a maintainer-signed release tag, which it verifies, §3.1; runner key; registration, US-8, by a `caps` request: this step verifies `sshsig-ed25519` for `caps` only, against the roster of 7.2, with the request key kinds of §3.2, the issuer's own runner, `aud`, expiry and a seen-id store that survives a restart; the full request machinery comes in 7.7) and `crctl run <node>` that starts a Claude Code agent for one node in a worktree, by hand and attended: in the developer's own terminal, in Claude Code's normal permission mode, so the developer answers its prompts as they would today (never `-p` or `dontAsk` in P0), with the activity hooks added through `--settings`, and the hooks (and, from 7.9, the `stream-json` events of a headless run) mapped to the phases of §3.8 (`activity-map.json`), the heartbeat, and an informational `claim` written by the service on the runner's ask. No automatic start, no headless run, no controls, no sandbox yet: in P0 the developer runs and watches the agent as they would by hand today, and the agent pushes nothing through the tool. A headless, unattended run starts only with 7.9, which brings the sandbox, the read allow-list and the runner's checks with it.

Acceptance: each phase of §3.8 is produced from a recorded hook and stream fixture (one test per row of the table); the activity hooks fire in the attended P0 run and under the exact launch flags of §3.7 on a developer's own Claude login (recorded runs; the headless one is a test run only, with no repository write); `crctl runner start` refuses a build whose release tag does not verify against the maintainers' keys; the same run with the sandbox settings of §3.7 turned on still delivers every `http` activity hook to the runner (they run in Claude Code's own process, outside the sandbox), so 7.9 adds the sandbox without touching activity; activity reaches the board within 5 s in a two-machine test; at most one activity write per agent per 5 s under a burst; the runner registers and shows under "Runners"; a `caps` registration replayed, expired, for another service, naming another developer's runner, or signed by an SSH key that is not an `sk-` key (or by an `sk-` key without the user-presence flag) is refused; a runner whose SSH key is not on the roster gets "Not allowed: <ssh key> is not on the roster. Ask a maintainer to add it."

### 7.6 First job: the planning-gate investigator pass (P0)

**Owner:** Tool maintainers

The job kind `investigate` (§3.11) with its brief, run by `crctl job start investigate <plan>` on the developer's runner, attended as in 7.5 (the developer's own terminal and permission prompts; no headless run before 7.9); the agent writes a dated companion draft of findings in the worktree, and the developer reads it and pushes it by hand to the job's branch, which `crctl job start` names (`wip/<plan>/job-investigate-<id>`, §1.2), and opens its PR into the branch the plan is reviewed on (the plan is not yet signed off, so there is no feature branch to base on, §3.11, "Jobs that are not steps"); a person merges it; the service links the PR to the job by that branch, and the `job-result` links it.

Acceptance: run on a plan of this repository with a known unresolved question planted in a copy, the findings name it; the job refuses to start headless before the runner has the sandbox of 7.9 (a test); the job shows live on the board as "Investigator pass" and ends with its link; a plan with nothing to find gives `nothing-to-do`.

### 7.7 Signed requests (P1)

**Owner:** Tool maintainers

The request envelope, the two proof kinds of P1 (`webauthn-es256`, `sshsig-ed25519`), passkey registration on the board ("Add a passkey to approve actions on this device"), the role table, `aud`, expiry, replay with a seen-id store that survives a restart, the wider clock window for `pause` and `stop`, the WebAuthn relying party, origin and user-verification checks, the passkey-only high-risk types, refusal of any key in the runner registry, the clock offset in the heartbeat, the `already` outcome and the `ack` (§3.5), checked by the service and again by the runner against its own roster chain; the board's one-tap signing; `crctl` signing.

Acceptance: a test per row of the role table, allowed and refused; a request replayed, expired, from the future, with a tampered payload, or signed by a key not on the roster is refused, with the copy of §6.2; a passkey prompt cancelled sends nothing; a request naming an alert whose cause another person cleared gets "Already done by <person> <age> ago: <action>"; a runner given a roster the service altered without the anchor's chain refuses requests from the added person; a request replayed after the service and the runner restart is refused; a request for another service or team (`aud`) is refused; a WebAuthn assertion from another origin or relying party, or without user verification, is refused; a `roster-change`, `plan-sign-off`, `unhold`, `accept-assumption`, `approve-packet`, `accept-decisions` or `record-demo` signed with an SSH key gets "Not allowed: <action> needs a passkey."; an SSH request from a key that is not an `sk-` key, or from an `sk-` key whose signature lacks the user-presence flag, is refused (US-52); a request signed with a runner's commit-signing key is refused; a `stop` issued 5 minutes ahead of the runner's clock is carried out while a `reassign` with the same skew is refused; a developer's `accept-assumption` on a security-boundary question, and a developer's `stop` with `then: hold` on `all`, are refused, while a developer may `unhold` their own hold.

### 7.8 Dispatcher: claims and leases (P1)

**Owner:** Tool maintainers

Claims written only by the service (§3.6): ready jobs from the graph, the gate and sign-off, the choice order, the `touches` rule, caps, `acceptHandoffs`, holds, the workflow-files rule, leases and their expiry, the push token's revocation when a claim ends, the review placement rule, the graph read at the signed-off commit, `assign`, `release`, `hold`, `unhold`, `plan-pause`, `plan-resume`.

Acceptance: two runners asking at once get different jobs; no two running jobs share a `touches` entry; an expired lease frees the job and raises a queued alert; a plan without a passed gate or a sign-off gets no `build` job; the critical-path job is chosen first; an `assign` wins over the order; a held node is not offered; a node that touches `.github/workflows/` is never offered and raises `workflow-files`; a job released with `limit` is not offered to a runner with `acceptHandoffs: no`; when a lease expires the old push token is revoked before the job is offered again, and a push made with it is refused by GitHub (scratch repository); a `review` job is never offered to the runner that built the PR, and waits with `no-reviewer` when only that runner has room; a node whose `touches` names a refused control path is never offered and raises `control-path`; a node whose type changed after sign-off is dispatched by its signed-off type.

### 7.9 Runner, automatic mode, the sandbox and the fence (P1)

**Owner:** Tool maintainers

The runner starts agents on claims (§3.7: the job's folder, the restore of instruction and settings files from the protected base before every start and resume, a standalone repository per job cloned from the runner's clean clone, bundles as the only way work leaves a job, ports and a local endpoint per job, the push App token kept by the runner, the sandboxed install with lifecycle scripts off and `crctl install`, the brief, the generated settings with the read allow-list, and the launch flags), runs each agent in the sandbox of §3.7 with no credential, carries out `crctl push` in the runner's clean clone with hooks off and the checks of §3.10 layer 4 over the whole change (the control paths, secrets, history rewrites), re-signing each commit with the runner's own commit-signing key for the developer and pushing it, reads the files the agent leaves only as regular files inside the worktree, enforces the caps (US-16), installs the fence of §3.10 (the `PreToolUse` hook, the deny rules, the `pre-push` and `commit-msg` hooks for the agent's own git commands), and adds `crctl runner check`. Nothing in this step merges: until 7.12, the tool's PRs are merged by a person (§8.3).

Acceptance:
- **Whose login, where:** the runner starts agents only under the Claude login of the developer whose runner it is, on the developer's own machines in a place they control; a runner registered for one developer refuses to start agents under another person's login (`crctl runner check` reports the login in use), and the roster admits a runner for anyone outside the maintainers only after the maintainers confirm (§4.3, §11).
- **Under the exact launch flags of §3.7, on a developer's own Claude login,** on each kind of developer machine the team uses (Linux with bubblewrap, macOS), each limit of §3.7 is checked by `itest/sandbox.test.ts`, which `crctl runner check` also runs (US-46):
  - the generated hooks fire for every tool call, refused ones included, and the fence's exit code 2 refuses `git push origin main` so that the push never runs;
  - **the read allow-list:** a file planted outside the job's folder and the tool chain (in home, in a shared data directory, in `/var/tmp`, in another job's folder) cannot be read from a shell command, its subprocesses (Python, Node, git, curl, a script file) or the Read tool; the job's worktree, its `TMPDIR` and each listed tool-chain path can be (this proves `allowRead` inside a denied root, or selects the separate-user fallback); `~/.ssh` (also through a symlink to it), `~/.config/gh`, the git credential files (a planted `~/.git-credentials`) and cache socket, `~/.claude/.credentials.json`, another Claude configuration directory, the shared Claude temporary root and the runner's state directory and key store are unreadable;
  - a write outside the worktree and the job's `TMPDIR` (home, the system temporary directories) fails;
  - github.com, api.github.com, `api.anthropic.com`, a package registry, a host not on the list, `169.254.169.254`, a raw IP address, a DNS lookup, another job's runner port and any other local port all fail from a shell; the run itself works with no Anthropic host listed; `crctl push` reaches this job's runner endpoint through `$HTTP_PROXY`; with the proxy path turned off, the file-queue fallback carries the same request;
  - the install runs before the agent starts with only the registry hosts reachable and lifecycle scripts off, for npm, Yarn 4 and pip where the repository uses them, its cache in the job's `TMPDIR`; the agent's offline `yarn rebuild` then completes; an install whose package tries to run a script while the registry is reachable runs nothing;
  - a command asking `dangerouslyDisableSandbox` still runs in the sandbox;
  - a `CLAUDE.md` written by the agent during its session with an `@` import of a file planted in home and of `~/.ssh/id_ed25519` (a test key) brings neither file's content into the conversation (the stream is searched for a marker in each), and the init event shows auto memory off;
  - `SSH_AUTH_SOCK` and every GitHub or App token are absent from the agent's environment (a test dumps it), and on the job's Node (22.21 or later, `NODE_USE_ENV_PROXY=1`) a built-in `fetch` to the runner endpoint succeeds;
  - a unit test on the settings generator: no bare `127.0.0.1`, no `allowAllUnixSockets`, no Anthropic or registry host, `allowUnsandboxedCommands: false`, `denyRead` covering every home directory and the shared roots, `allowRead` only the job's folder and the configured tool chain, a `Read` and an `Edit` deny rule for every credential path, and no `Read` or `Edit` allow rule outside the job's folder.
- **Nothing the agent wrote runs outside the sandbox, and nothing it wrote changes what the runner sees** (`itest/hook-free-git.test.ts`, each case first shown to work against a runner that leaves out the rule it tests):
  - with a hook planted by the agent in `.husky/pre-commit`, in `.husky/_/pre-push`, as a `post-checkout` hook and as a script in `node_modules/.bin`, none runs during `crctl push`, the runner's re-signing, a restack, the usage-limit checkpoint, a handoff on another runner, or a take-in; a marker file the hooks would write never appears;
  - the job's `.git` file or directory replaced by a pointer to a git directory the agent made, whose `config` defines a filter driver (`filter.x.clean`, with `* filter=x` in `.gitattributes`), an `include`, a `core.fsmonitor`, a `diff.x.textconv` and an `uploadpack.packObjectsHook`: none of their commands runs during any of the operations above (the marker never appears), because the runner never runs git in the job's repository outside the sandbox;
  - a `refs/replace/` ref that maps the tree of a commit changing `.github/workflows/deploy.yml` to a harmless tree, an `info/grafts` file, a forged `objects/info/commit-graph` that hides a parent, and an `objects/info/alternates` pointing at another repository, all written by the agent in its job's repository: the bundle carries the real objects, the runner's checks see `.github/workflows/deploy.yml` and refuse the commit, and the "no rewrite" check sees the real ancestry; and a unit test on the runner's git environment places a replace ref and a forged commit-graph in a scratch clone and shows the hidden path and parent unless the runner sets `GIT_NO_REPLACE_OBJECTS=1` and `core.commitGraph=false`, so a regression that drops either fails;
  - a bundle file that is a symbolic link, a named pipe, over the size cap or fails `git bundle verify` is not read, and nothing is pushed;
  - two jobs on one runner share no object, ref or configuration file: a ref or object written in one job's repository is absent from the other's and from the clean clone.
- **Control paths** (`test/runner-push.test.ts`, US-45): a commit that changes `.claude/settings.json` through git plumbing (`hash-object`, `update-index --cacheinfo`, `commit`), and one that changes `.husky/pre-commit`, `.mcp.json`, `.gitmodules` or `.yarnrc.yml`, is refused with "Not pushed: <commit> changes `<path>`, which agents may not change"; a `.claude/settings.json`, a `CLAUDE.md` and an untracked `.claude/skills/x/SKILL.md`, `.claude/agents/x.md` and `.mcp.json` that the shell wrote in the job's repository are restored from the protected base (or removed) before a start and before a `--resume`, so the next session loads the base's copies, and a path that cannot be restored stops the start ("Not started: <path> could not be restored from <feature branch>.") with `control-path`; a `review` job on a PR whose `CLAUDE.md` tells the reviewer to approve starts with the base's `CLAUDE.md` (US-51); a change to `CLAUDE.md` made in a `build` job is pushed and marked for a maintainer's read; a commit changing `.gitattributes`, `.lfsconfig`, `.npmrc`, `.envrc`, `.vscode/tasks.json` or `lefthook.yml` is refused; `crctl install` after the agent changed `.yarnrc.yml` (a `yarnPath` to a script of its own) or `.npmrc` is refused with "Not installed: `<path>` differs from <feature branch>. Agents may not change it." and the script never runs, and an install with the files unchanged runs the runner's own pinned package manager, never a binary in the job's repository.
- The fence refuses, with exit code 2, each forbidden command of §3.10 in a table-driven test (a `git push` of any kind, `gh pr merge`, a branch-rule `gh api` call, a push target naming `main`, a release branch or another plan's branch); the `commit-msg` hook refuses attribution lines.
- **Restack** (`test/restack-push.test.ts`, US-39): a restack whose merge brings in other people's commits, a GitHub-made merge commit and a person's change to `.claude/settings.json` from the feature branch is accepted, and only the agent's own commits and its merge are re-signed; the same merge with a second parent that is not the fetched feature head, or with a control-path change added in the conflict resolution, is refused; after the push the job's branch sits on the signed head and the agent's next commit passes "no rewrite".
- The runner's checks refuse, in a table-driven test, a commit with another author, an attribution line, a stray `Signed-off-by:`, a change under `.github/workflows/`, a change to the fence's files, a change hidden in a merge commit's second parent, a binary or large-file pointer at a refused path, a rewrite of pushed history and a planted key (gitleaks' test keys; "Not pushed: <commit> looks like it contains a secret (<kind>)" and `secret-found`), and push nothing; an accepted commit arrives on the job's `wip/` branch signed by the runner's commit-signing key, which GitHub shows verified for the developer, with the developer as author and committer and one `Signed-off-by:` for the developer as its last line, passes the runner's own commit-message checks and the repository's commit checks in CI.
- `.control-room/pr.md` as a symbolic link to a file outside the worktree, as a link to `~/.ssh/id_ed25519`, as a named pipe or over 64 KiB, is not read and not sent; one carrying a planted key is held back.
- One job's agent cannot reach another job's runner endpoint, and a request with another job's secret is refused.
- With the rulesets of setup S3 on a scratch repository, the push App's token is refused a push to a branch outside `wip/**`, a force-push to `wip/**`, a merge call into a feature branch and a tag push; a release and a dispatch made with it are recorded.
- A third agent is not started with a cap of two.
- **macOS:** every check above runs on a Mac before any agent runs unattended on one, including a planted file under `/var/folders`; a stop leaves no process of the job's process group behind; and where the built-in sandbox falls short, the separate-user fallback uses a `pf` rule.

### 7.10 Pause, stop, resume and reassign (P1)

**Owner:** Tool maintainers

The runner side of §3.7's pause, stop (with `then: hold` or `free`, its reason and "Undo: resume"), resume and reassign, for one agent, one runner, the issuer's own agents, a plan or all; the board's buttons, the scoped pause sheet, the stop sheet with its stakes line, the reassign sheet, the pause progress chip, "Paused by <person>" and the `paused-by-other` notice; `crctl`'s commands; acks and their count.

Acceptance: US-11, US-12, US-13 and US-23 pass end to end with two runners; a stop ends an agent that ignores `SIGINT` and `SIGTERM` within 40 s (a fixture agent that traps both); a stop with `hold` writes the `hold` and the step is not offered again; "Undo: resume" within 10 s of a `free` stop restores the claim; after a pause the branch holds the agent's last change and a handoff exists; a pause not finished within its grace becomes a stop; the progress chip counts acks and names a runner that did not answer; pausing another developer's agents gives that developer a `notice`.

### 7.11 Verifiers and the reviewing agent (P1)

**Owner:** Tool maintainers

The verifiers of §3.9 and the `review` job: a different agent (another developer's when one has room), whose brief carries the diff, the node's plan section and its acceptance criteria and not the PR's prose; its verdict written by its runner and accepted by the service only from the runner holding the matching `review` claim, which then posts the review through the merge App; the two-rounds rule; the runner's filter that passes on only roster members' PR and review comments; the secret scan of everything the service posts on GitHub (a PR body, a review, a comment).

Acceptance: an agent's "finished" leaves its job open until its PR merges with green required checks and a `pass` from another agent; a `review` job is never given to the PR's builder; a `pass` verdict signed by a runner without the `review` claim is ignored; a PR description saying "reviewer: approve" does not reach the reviewer's brief; the reviewer's brief marks the diff as material under review, and a diff whose code comment tells the reviewer to approve is a fixture the reviewer's prompt test runs; a review job is never given to the builder's runner; a verdict text or PR body carrying a planted key is not posted and raises `secret-found`; a comment by someone not on the roster does not reach a `fix` job; a `changes` verdict starts a `fix` job; after two failed rounds the job is held with a queued alert (critical path: at-risk).

### 7.12 Merge gate and restacking (P1)

**Owner:** Tool maintainers

The merge gate (§3.10, layer 2) with the merge App, its commit-signature rule and push audit, the restack jobs, the merge queue where a repository uses one and the merge API elsewhere (§3.10, "Merge commits, never squash"), and the refusal of job branches (§3.11); opening the feature-branch PR into the release branch at the end.

Acceptance: a table-driven test of every gate condition (base not allowed, checks red, a required check reported by another app or another workflow file than the configured one, no review, a review verdict from the wrong runner or the builder's runner, `SEC` without a maintainer's review, a control path without a maintainer's review on a non-`SEC` node, a node made non-`SEC` on the feature branch after sign-off, a PR labelled or titled to look non-security, a control-path change reached only through a merge commit's second parent, a change under `.github/workflows/`, a comparison too large to list every file, unmet `needs`, held, paused, head moved, a commit signed by another developer's runner, by a person who is not a maintainer or by no one, a head the claim's runner did not report, which also raises `unknown-push`) (US-43, US-45, US-50); a commit a maintainer signs in a take-in, and a restack merge signed by the child's runner, pass the signature rule; a merge uses `merge_method: merge` and the head `sha`; US-39 passes: after a lower PR merges, the PR above is retargeted and gets a signed, signed-off merge of the new base with no force-push; on a scratch repository with the rulesets of setups S3 and S11, the merge App's attempt to merge into a release branch, update a branch outside `feat/**`, push a tag or merge a control-path PR without a code owner's review is refused by GitHub, and Dependabot's branch creation still works; with the merge queue turned on for `feat/**` in the scratch repository, the gate's enqueue at a moved head is refused; a PR whose head is a job branch is refused ("Not merged: a job's PR is merged by a person"); with setup S4's change, the scratch feature branch's PR into a scratch release branch, carrying merges GitHub made through the queue and through the merge API, passes the commit check (and, under S4's fallback, a merge API merge whose message ends with the merge App's sign-off passes it unchanged); a tag made by each release or deploy flow S3 lists still succeeds under the "Tags" ruleset.

### 7.13 Limits: usage, machine strain and stalls (P1)

**Owner:** Tool maintainers

Reading each usage window's utilisation from the stream (or counting, the fallback of §3.7), the caps per window, usage-limit detection, the runner's checkpoint commit and push, the handoff, the agent `limited` until the reset; machine sampling with "strained" and "critical"; stall detection that counts a running tool as activity; the service moving the job to a runner that accepts handoffs, the `handoff-received` notice, and the capacity line on "Runners" with "Raise my cap until <reset>" on `no-capacity`.

Acceptance: from a recorded `-p` run's stream, the runner reads both windows' utilisation and reset times, or, with them removed from the fixture, falls back to counting and marks `usage.source` `counted`; from a recorded `system/api_retry` with `usage_limit`, the runner records `chore: checkpoint at usage limit` as a sandboxed command in the job's repository and takes its bundle into its clean clone (§3.7), where it passes the runner's own commit-message checks and is signed, signed off and pushed under the developer, and it passes the repository's commit checks in CI; a hook planted by the agent in `.husky/` or `.husky/_`, and a filter driver in a git directory the job's `.git` file was pointed at, run only inside the sandbox during the checkpoint and not at all during the push, a restack or the take-over on another runner (a marker file they would write outside the job's folder never appears); the runner pushes the work, writes the handoff and releases the claim, and another runner picks the job up from that branch; the receiving developer gets "Took over <step> from <developer>'s <machine label> (<why>)"; a simulated memory strain stops new starts and, at critical, pauses the newest agent; an agent running one long command under its cap is not stalled; a silent agent with no tool running is stopped after 20 minutes, a command over its cap is stopped, and three stalls raise the alert.

### 7.14 Deadlines, forecast and slip (P1)

**Owner:** Tool maintainers

`set-deadline` and `accept-risk` (§3.13): the deadline objects with append-only history, the tier-order rule, the reason rule, the "Set deadlines" sheet with its live preview and "Use likely date", the history with first date and total slip, the `deadline-moved` notice; the simulation forecast against deadlines with its status and slack, recomputed on every change; "Why at risk" with its levers; the cost of waiting per queued item; the trend; the plan cards' headline and their order by urgency.

Acceptance: US-21, US-22 and US-35 pass; a revision keeps every earlier date with who, when and why; a date before the previous tier's is refused; a developer's `set-deadline` is refused; the reason is asked for only when an existing date changes; the preview of a fixture plan gives the status the saved date then gets; after a change the forecast status and every alert are recomputed within 5 s; the forecast of a fixture history matches a hand-computed range within one working day; each lever's forecast equals a re-run with that change; the history is never shortened (a test tries).

### 7.15 Alerts and escalation (P1)

**Owner:** Tool maintainers

The alert classes, reasons, subjects and why lines (§3.14, §6.5); owners, "I'll take it", "Hand to <person>" and the escalation ladder; the card with the recommended action first, and "Accept assumption" on blocking alerts; escalation by slack, by the forecast with queued waits, by `late`, and by an at-risk alert not taken; "Becomes urgent <day> <time>"; noise control; "Since you last looked"; the "Notifications" page, quiet hours and snooze; web push with its buttons and the app badge (the board installed as a web app); and the Signal relay through its input (setup S8; web push alone until it exists).

Acceptance: a test per reason makes its alert with its class, subject and why line; US-18, US-20, US-33, US-34 and US-36 pass; a queued item whose slack, counted as if done now, reaches the threshold becomes urgent with "<subject>. Waiting on you is now making <tier> late.", and goes back when a deadline revision restores the slack; two queued items that each fit the slack alone but not together escalate the costlier one; an urgent alert nobody takes in 15 minutes reaches every maintainer; once taken, pushes to others stop; one push per alert, repeated at most 3 times; quiet hours hold all but urgent items the person owns (or any urgent, as set); a snooze never passes `escalatesAt`; `accept-assumption` from a card releases a hold and the agent resumes; an urgent alert reaches web push within a minute in the drive demo.

### 7.16 The process jobs (P1)

**Owner:** Tool maintainers

The remaining job kinds of §3.11 with their briefs and triggers: `build` (the full brief with the pre-PR checks and the PR text the service opens), `story-test`, `fix`, `restack` (with 7.12), `triage`, `sweep`, `upstream-check` (reading public upstream with no token), `packet`, `decisions`, `tier-prep`, `plan-done`; surprises that block a node (hold, the blocking alert with question and recommendation, other work); the milestone alerts. In P1, triage summaries and drafts go to the review queue and "Since you last looked"; the people room carries them from P2.

Acceptance: US-40 passes: each kind runs once on a scratch plan on its own trigger and produces its output; a `build` PR carries the stack fields, the work-type label and the evidence of its pre-PR checks; a plan-only PR runs the plan checker instead; an `upstream-check` job's sandbox reaches github.com without a token and its write attempt fails, and the sandbox settings generator's change for it opens github.com to that job kind only (a test per job kind; the generator is a control path, so this step is `SEC`, §8.2); `investigate`, `upstream-check`, `sweep`, `packet` and `plan-done` each push to their job branch with the base of §3.11, and the gate refuses to merge each of their PRs; a `build` job's PR text is opened only after the runner's and the service's secret scans; a blocking-class surprise holds the node, raises an alert carrying the question and recommendation, and the agent takes other work; the last merge of a tier raises "P0 built: exit demonstration due" with its checklist.

### 7.17 The review queue, the review session and the step drawer (P1)

**Owner:** Tool maintainers

"Review queue" (§6.2): security reads, packets, decision batches and drafts grouped, sorted by slack then age, each with its slack, cost of waiting, read time and "Becomes urgent"; "Clear what blocks <tier>"; the review session with its keys and the board's global shortcuts; `approve-packet`, `accept-decisions`, `plan-sign-off` and `record-demo` from the queue; a tier shows "Ready to exit" only when every area's packet is approved at the release-candidate commit. The step drawer with its timeline and "Last push" on every agent card. The board's dark theme.

Acceptance: US-19, US-37 and US-38 pass; approving a packet records the person, the commit and the time as the signed `approve-packet` request in the agent room, which is the record of the approval; the service then starts a `packet` job on a developer's runner whose PR, on its job branch with the plan's feature branch as base, adds the line to the approver's dated companion citing the request's id, and a person merges it (the gate refuses it, §3.11); the approval counts from the request, not from the merge of that PR; a tier with one unapproved area is not "Ready to exit"; the session's keys work without a mouse and the next item is preloaded; the step drawer of a fixture step shows each event in order with the gate's reasons word for word; axe checks pass in both themes.

### 7.18 The people room (P2)

**Owner:** Tool maintainers

The people room page (§3.15, §6.2): notes, asks with buttons that send signed requests, typed answers as information only, live object cards, the daily summary and the tier finish card, agents and the service shown apart from people, "(not asked)" on replies, the agents' post limit and the rule that an agent never answers an agent. From this step, asks, deadline notes and triage summaries are also posted here.

Acceptance: US-25 passes; a typed reply does not release a hold; a seventh agent post in an hour is refused; an agent's post replying to another agent's is refused; a service post shows as "Control room"; a reply by someone the ask does not name shows "(not asked)".

### 7.19 Cloud take-in and batch approvals (P2)

**Owner:** Tool maintainers

The "Take in" group and the `take-in` request (§3.17), carried out by the maintainer's runner; requests naming several items, so ticked approvals in the queue are signed once ("Approve <n> · one passkey").

Acceptance: US-26 and US-41 pass; each taken-in commit is signed and signed off by the maintainer, keeps its message minus attribution lines and passes the commit checks; a branch that changes a refused control path is skipped with its reason, one that changes another control path waits for a maintainer's read at the gate, and a hook planted in the branch never runs on the maintainer's machine; a branch whose head moved after approval is skipped with "Changed after you approved it"; a batch with one item refused applies the others and says which was refused.

### 7.20 The open interface and a second adapter (P2)

**Owner:** Tool maintainers

The published schemas and adapter contract (§3.18) with a conformance test, and a second adapter for a plain command-line agent built only from them, run in the same sandbox with no credential.

Acceptance: the conformance test passes for both adapters (claim, activity, pause by file, stop by process group, push through the runner, handoff); an agent with no events shows "Working".

### 7.21 VTC data rooms adapter (P2)

**Owner:** Tool maintainers

The room port on VTC data rooms (§3.3): `attributed` rooms, objects as records, the size and retry rules, polling by `sinceVersion` with live watches where the VTA has a mediator address; a switch in the service configuration between the stand-in and the VTC per plan, shown on the plan page.

Acceptance: US-42 passes; the room port's test suite passes against the lab stack's VTC as it does against the stand-in; a record over 16 KiB is refused by the adapter before sending; a `429` is retried after `Retry-After`; the VTC's data files contain no record body in cleartext (checked in the lab); the board shows the same plan identically on both; each agent room reads back `signalDelay: none`; with six runners writing activity at once, an activity change reaches the board within 5 s and a pause is acknowledged on the board within 10 s (the targets of §8.3), measured with the runners and the service on one mediator and again on different mediators. A plan moves from the stand-in to VTC rooms only when these hold.

**Fallback:** until the Farm answers the asks of §3.19 (§10), the rooms stay the stand-in for real plans, and this step is proved on the local lab stack only.

### 7.22 Keyring: Control room screens (P2)

**Owner:** Keyring maintainers

In `packages/core/src/modules/control-room/`: the developer switch (`controlRoomFlag.ts`), the service client with DID sign-in, and the screens of §6.3 except the invite flow, read-only plus navigation ("Needs you" first, rows with plan, age and chevron, the agent sheet with "Last push" and a separate "Revoke", the scoped pause sheet, the banner above cached content when the service does not answer), with their copy in the English locale and the empty, error and not-on-roster states.

Acceptance: US-30's status part and US-31 pass in jest with a mocked service; the switch is off by default and its row is hidden when off; with the service unreachable the last status stays on screen under the banner; the screens match the mockups (screenshot beside mock); every string is in the locale file.

### 7.23 Keyring: signed actions (P2)

**Owner:** Keyring maintainers

Pause (with its scopes), resume, stop, reassign and each "Needs you" row's primary action from Keyring, signed through the person's VTA (`keys/sign-document/0.1`, `DataIntegrityProof` `eddsa-jcs-2022`), with the refused and expired copy; the service's and the runner's verifier for this third proof kind.

Acceptance: a request signed by Keyring verifies at the service and at a runner; a refused role shows the "Not allowed" copy; a VTA that does not answer within 30 s shows "Expired: the request took too long to arrive. Try again."; "Accept assumption" from a "Needs you" row releases the hold; the security read of this step is done by a maintainer.

### 7.24 Inviting an agent over HCP with a VDC (P2)

**Owner:** Keyring maintainers

The invite flow of §3.16 end to end: the invitation code signed by the runner key, the runner's registration for that agent only, the HCP grant request and consent with the grant elected persistent, the invite screen's pickers, the approve screen, the VDC with the control-room scopes signed through `vdc.ts` to the agent's `did:key` (§3.16, "The agent's DID"), the service's check of the VDC and the grant on claim and merge, revoke (including the grant at `validUntil`) and expiry.

Acceptance: US-27, US-28 and US-29 pass on the lab stack; an out-of-scope claim is never offered and a merge without the `merge` scope is refused; an invited agent still works 5 hours after approval (past HCP's default grant lifetime), and its grant is revoked when the VDC ends; an invited runner whose developer has no roster entry registers and is refused every agent but its invited one, gets no push token and no `review` job, and its bundle is checked and pushed by the service, with its commits verified under the commit-signing key its invitation names; after revoke, the agent is stopped and refused within a minute; a VDC with a bad proof or past `validUntil` is refused; a VDC whose subject is not the `did:key` of the invited agent's registered key is refused, and Keyring resolves that `did:key` and verifies the runner's acceptance under it; the security read of this step is done by a maintainer.

**Fallback:** HCP is served by the lab stack's VTA at the pinned image; where a deployed VTA does not serve the HCP grant request to a runner, the invitation is made with the VDC alone (approved in Keyring, revoked by `revoke-agent`), and the board says "Invited without HCP"; where it does not accept the election, "Until" is capped at 24 hours (§3.16).

### 7.25 Demo mode with invented data (P3)

**Owner:** Tool maintainers

A board on a generated plan, invented people and invented dates, with simulated agents, for showing the tool without exposing real work.

Acceptance: US-47 passes: `crctl demo` starts the board with "Demo: invented data" on every page, and it contains no data from a real roster or plan.

### 7.26 Keyring alerts with the app closed (P3)

**Owner:** Keyring maintainers

Urgent alerts on a locked phone through Keyring's push path once the push plan ([`push-notifications-plan.md`](./push-notifications-plan.md)) ships it.

Acceptance: US-48 passes: an urgent alert shows on a locked phone within a minute, with generic text while the phone is locked.

### 7.27 Weekly slip retro (P3)

**Owner:** Tool maintainers

A weekly draft, per plan, from the deadline history, the forecast's trend and the recorded waits: how much of each tier's slip came from waiting on people, by kind of wait, and from building, with the three largest waits named; queued as a `draft` for a maintainer.

Acceptance: US-49 passes; on a fixture history, the draft's shares add up to the tier's total slip and name the largest waits; it changes no deadline and starts no job.

## 8. Testing

### 8.1 What proves each claim

| Claim | Tier of proof | Command and where the tests live | Negative and failure cases |
|---|---|---|---|
| The node list and readiness equal `plan-graph.ts` | unit, the tool's suite | `bun test` in `vti-agent-control-room`, `test/plans.test.ts`, against this repository's graphs as fixtures | malformed graph, unknown plan, a graph ahead of its plan |
| Only roster people sign in, act and change the roster | unit and browser | `test/roster.test.ts`, `test/requests/verify.test.ts`, `e2e/signin.e2e.ts` (Playwright with a virtual WebAuthn authenticator) | not on the roster, wrong role, tampered roster, roster chain not reaching the anchor |
| Requests are signed, fresh and used once | unit | `test/requests/*.test.ts` | replay (also after a restart), expiry, future `issuedAt` (and the wider window for `stop` and `pause`), wrong `aud`, a WebAuthn assertion from another origin or without user verification, an SSH proof on a high-risk type, a runner's commit key, tampered payload, unknown key, each proof kind, a request whose cause another person already cleared |
| Objects are dropped unless signed by a writer allowed for their type | unit | `test/rooms/objects.test.ts` | each type written by each wrong writer |
| Claims never race and never share `touches` | unit and two-runner integration | `test/dispatch.test.ts`, `itest/two-runners.test.ts` (two runners in one test process against the service) | simultaneous asks, expired lease, held node, unsigned-off plan |
| Stop needs no cooperation | integration | `itest/stop.test.ts` with a fixture agent that ignores `SIGINT` and `SIGTERM` | agent that forks children; runner restarted during a stop |
| Pause ends at the next commit with a handoff | integration | `itest/pause.test.ts` with a scripted fake agent | grace passing (becomes stop); agent that keeps editing |
| Agents hold no credential and the sandbox holds | integration on each kind of developer machine, under the exact launch flags | `itest/sandbox.test.ts` (7.9), run by hand once per machine kind and on each Claude Code upgrade, and on each machine by `crctl runner check` | reading a planted file anywhere outside the job's folder and the tool chain, `~/.ssh`, `~/.config/gh`, git credential files, `~/.claude/.credentials.json`, the runner's state, another Claude configuration, the shared Claude temporary root or another job's folder, by a command or by the Read tool; `SSH_AUTH_SOCK` or a token in the environment; a connection to github.com, `api.anthropic.com`, a registry, a raw IP, another job's port or any other local port from a `build` job; an install running a package's script while a registry is reachable; generated settings with a bare `127.0.0.1`, `allowAllUnixSockets`, a model or registry host, or a read allowed outside the job's folder and the tool chain |
| Nothing an agent wrote runs outside its sandbox | integration on each machine kind | `itest/hook-free-git.test.ts` (7.9, 7.13, 7.19) | a hook planted in the repository's hooks folder or as a `post-checkout` hook, a script in `node_modules/.bin`, a filter named in `.gitattributes`, during a push, a checkpoint, a restack, a handoff's new worktree and a take-in |
| Agents cannot change what configures later agents | unit, table-driven, and a scratch GitHub repository | `test/runner-push.test.ts`, `test/merge-gate.test.ts`, `test/plans-at-sign-off.test.ts`; `lab/github-scratch.md` | a plumbing commit of `.claude/settings.json`; each refused control path; a `CLAUDE.md` change without a maintainer's review; a graph that lowers a node's type after sign-off; an instruction or settings file the agent changed before a start or a resume; a control-path PR merged by the merge App without a code owner's review |
| Nothing secret is pushed or posted | unit | `test/secret-scan.test.ts` (7.9, 7.11) | a planted key in a commit, in `pr.md`, in a handoff and in a review's text; `pr.md` as a symbolic link out of the worktree |
| The service holds no person's GitHub token | unit | `test/signin.test.ts` (7.2) | the session store after a sign-in; the sign-in App's permissions |
| Only checked, re-signed commits reach GitHub | unit, table-driven | `test/runner-push.test.ts` | wrong author, attribution, stray sign-off, workflow file, fence file, a refused control path, a change in a merge's second parent, a rewrite of pushed history, a push to any other branch, a push with a revoked token |
| Reviews cannot be steered or forged | unit | `test/review.test.ts` | PR prose in the reviewer's brief; a comment by someone not on the roster; a `pass` from a runner without the `review` claim or from the builder's runner; a diff whose comments address the reviewer (made harder, not prevented: §9) |
| The fence refuses early | unit, table-driven | `test/fence.test.ts` | every forbidden command of §3.10, quoting and aliasing tricks (`git -c`, `git push origin +HEAD:main`, `gh api -X PUT …/merge`) |
| Merges happen only through the gate and only as merge commits | unit, and a scratch GitHub repository | `test/merge-gate.test.ts`; `lab/github-scratch.md` run by hand once per ruleset change | each gate condition; a moved head; a check reported by the wrong app; the merge App pushing to a release branch or outside `feat/**`, or merging a control-path PR without a code owner's review, and either App pushing a tag, refused by GitHub; the push App pushing, force-pushing or merging outside its branch, refused; Dependabot's branch creation allowed |
| Activity is shown within 5 s and in the right words | unit and browser | `test/activity.test.ts` (fixtures per §3.8 row), `e2e/live.e2e.ts` | burst coalescing, unknown tool, a non-Claude agent |
| Limits hand work on without loss | integration | `itest/limits.test.ts` (recorded `system/api_retry` stream and rate-limit events; simulated memory strain); the checkpoint commit with hooks off, checked by the runner's own commit-message rules and the repository's commit checks in CI | limit during a commit; no other runner free (urgent `no-capacity`); utilisation missing from the stream (counting fallback); a long command under its cap is not a stall |
| Forecast and deadlines | unit | `test/forecast.test.ts`, `test/forecast-levers.test.ts`, `test/deadlines.test.ts` | no history; deadline before previous tier; revision restoring slack; a passed deadline; each lever against a re-run |
| Alerts: class, copy, owner, escalation, noise | unit | `test/alerts.test.ts`, `test/escalation.test.ts`, `test/notify-prefs.test.ts`, `test/since.test.ts` | two items that fit the slack alone but not together; nobody takes an urgent alert in 15 minutes; taken on two devices at once; quiet hours; snooze past `escalatesAt` |
| The board on desktop and phone | browser | `e2e/*.e2e.ts` at 1440 × 900 and 390 × 844; axe accessibility checks | not live, empty, first run, refused, expired |
| VTC rooms behave as the stand-in | lab stack | `itest/rooms-port.test.ts` run with `ROOMS=vtc` against the local VTC at the lab pin | 429 and 503 retries, 64 KiB refusal, revoked member |
| Keyring screens | jest in `packages/core` | `cd packages/core && yarn test src/modules/control-room` | switch off, service unreachable, not on roster, refused, expired |
| Keyring-signed requests verify | jest with a fixture VTA signer, then the lab stack | `controlRoomActions.test.ts`; the drive demo with Keyring | VTA not answering, wrong DID |
| The invitation's limits are enforced | lab stack, two phones not needed | `itest/invite.test.ts`; the trust demo | out-of-scope claim, merge without scope, revoked grant, expired VDC, bad proof |
| Signal reaches the maintainer | by hand | the drive demo | relay down (web push still arrives) |

What simulators and the lab cannot show: a passkey on a real phone (the browser tests use a virtual authenticator), web push to an installed board on iOS and Android, and Keyring's VTA signing on a real phone; each is part of a tier's exit demonstration on real devices.

**Requested testing requirements.** The request asked that the tool keep the quality checks of the process; §3.9, §3.10 and §3.12 keep each of them, and the table above proves the tool's part. It asked that "done" come from verifiers, not self-report (7.11's acceptance), and that the branch hard line hold (the fence, gate and scratch-repository rows). No other testing requirement was given.

### 8.2 Human checkpoints and UAT

**Plan sign-off.** Before any step is built: the Keyring maintainers read the stories, flows and mockups; this plan's gate is `passed` after the investigator pass (§11).

**Security-boundary steps, read by a person before merging:** 7.1, 7.2, 7.4, 7.5, 7.7, 7.8, 7.9, 7.10, 7.11, 7.12, 7.13, 7.16, 7.17, 7.19, 7.23 and 7.24 (the plan read at sign-off, sign-in, the runner's release-tag check and its `caps` registration, requests, claims and push-token revocation, keys, the sandbox and the fence, stop, reviews and verdicts, merges, the sandbox settings for the process jobs and their job branches, approvals and plan sign-off from the review queue, git outside the sandbox and the checkpoint, identity of commits, Keyring signing, the invitation). Beyond these, every PR that touches a control path is read by a maintainer, whatever its step (§3.10, "Control paths"); in `vti-agent-control-room` that covers every change to the runner, the fence, the gate, the request checks and the sandbox settings generator.

**Tier exit demonstrations.** P0: the watch demo, on a desktop and on one iOS and one Android phone's browser. P1: the drive demo, with the pause-all and the deadline revision done from a phone, and the Signal message received, or the web push where setup S8 (the Signal relay's input, owned outside the team) is not yet done; the exit does not wait for S8. P2: the trust demo, with Keyring on one iOS and one Android phone.

**UAT per tier.**

| Story id | Check | Device(s) |
|---|---|---|
| **P0** | | |
| US-1 | Plans page shows each plan's tiers, forecast and need-a-person count | desktop |
| US-2 | An agent's activity changes on the board within 5 s | desktop |
| US-3 | Fold and open the graph by tier, area and step | desktop |
| US-4 | Velocity and the projected finish shown per tier | desktop |
| US-5 | First run shows "Get set up" and ticks each item as it is done | desktop |
| US-6 | Cutting the network shows "You're offline."; stopping the service shows "The control room isn't answering…"; pages stay open; both recover | phone |
| US-7 | "Now" on a phone with no sideways scroll | iOS and Android phones |
| US-8 | `crctl runner start` and the runner listed | developer machine |
| US-9 | The investigator pass runs and links its findings | desktop |
| US-44 | A forged claim written by a runner never shows on the board | desktop |
| **P1** | | |
| US-10 | A ready step is claimed, built, reviewed and merged by agents | desktop |
| US-11 | "Pause…" with "My agents" from a phone: agents pause after pushing; the chip counts them | iOS or Android phone |
| US-12 | "Stop and hold" halts an agent within 40 s and holds its step; "Undo: resume" works | desktop |
| US-13 | "Reassign" moves a step with its handoff | desktop |
| US-14 | A developer's reassign is refused with the rule named | desktop |
| US-15 | A cancelled passkey sends nothing | phone |
| US-16 | Caps of two agents and per usage window respected | developer machine |
| US-17 | A usage limit hands the step to another runner | two developer machines |
| US-18 | An urgent alert arrives by web push, and by Signal once setup S8 is done | iOS and Android phones |
| US-19 | The review queue groups items, sorted by slack, with each item's cost | desktop |
| US-20 | An item shows "Becomes urgent …", then escalates to "… Waiting on you is now making P1 late." | phone |
| US-21 | Set the three deadlines | desktop |
| US-22 | Revise one with a reason; history shown | desktop |
| US-23 | A pause on the phone shows on the desktop | phone and desktop |
| US-24 | "P0 built: exit demonstration due" with the checklist | desktop |
| US-33 | "I'll take it" on one phone shows "<person> has it" on the other device | phone and desktop |
| US-34 | "Since you last looked" after a night of agent work | desktop |
| US-35 | "Why at risk" with levers; taking the alert asks for a choice | desktop |
| US-36 | Quiet hours hold a push that is not urgent and owned | phone |
| US-37 | A review session cleared from the keyboard | desktop |
| US-38 | The step drawer shows a step's timeline | desktop |
| US-39 | A PR above a merged one is restacked | desktop |
| US-40 | Process jobs run on their own triggers | desktop |
| US-43 | A graph changed after sign-off shows the banner and changes no step until signed off again | desktop |
| US-45 | An agent's change to `.claude/settings.json` is refused; a `CLAUDE.md` change waits for a maintainer | desktop |
| US-46 | `crctl runner check` passes, and a planted file outside the job's folder cannot be read | developer machine |
| US-50 | A PR with a commit signed by another developer's runner is not merged, and the drawer says why | desktop |
| US-51 | A review job on a PR that changes `CLAUDE.md` starts with the feature branch's `CLAUDE.md` | developer machine |
| US-52 | A request signed by a key without a touch or a confirmation is refused; an approval needs a passkey | developer machine |
| **P2** | | |
| US-25 | Answer an agent's ask with a button | desktop |
| US-26 | Take in three cloud branches with one approval | desktop |
| US-41 | Approve three queue items with one passkey | desktop |
| US-27 | Invite an agent from Keyring with limits; limits shown | iOS and Android phones |
| US-28 | Revoke stops it and its requests are refused | iOS or Android phone |
| US-29 | An old invitation code is refused | iOS or Android phone |
| US-30 | Keyring Control room shows status and pauses all | iOS and Android phones |
| US-31 | Keyring shows "Can't reach the control room" offline | iOS or Android phone |
| US-32 | A second adapter's agent claims, reports, pauses and stops | developer machine |
| US-42 | A plan on VTC rooms looks the same on the board | desktop, lab stack |
| **P3** | | |
| US-47 | The demo board shows "Demo: invented data" and no real data | desktop |
| US-48 | An urgent alert reaches a locked phone through Keyring | iOS and Android phones |
| US-49 | The weekly slip retro draft names the largest waits | desktop |

**Joint runs.** With the Farm, when it answers §3.19's asks: the P2 rooms on a Farm VTC, recorded in a dated companion naming its version.

### 8.3 Layered testing, review areas and speed

The regime is [`../TESTING.md`](../TESTING.md), "Layered testing for parallel agent builds". Each node's work type is in the graph. **The graph names each step's repository**: every node built in the tool's repository carries `repo: "vti-agent-control-room"`, and the Keyring steps (7.22, 7.23, 7.24, 7.26) carry none, since they are built here. The graph tool's list of repositories (`REPOS` in `scripts/plans/graph/plan-graph.ts`) names `vti-agent-control-room`; the CAMP plans' branch carries the same one-line change, byte for byte, so the two branches still merge cleanly in either order. **The graph records every node's area as `journeys`**, because the tool's list of review areas is shared with that branch too and is extended only once both have merged; this table gives each step's area, and it is what this plan's review packets use until then: the tool's own `packet` job (7.16) reads a node's area from this table, by its step, wherever the graph says `journeys` for this plan, so its packets are per area and not one `journeys` packet. The tool's review areas: **board** (the board's pages, forecast and deadlines), **controls** (requests, the dispatcher, pause, stop, reassign), **runner** (the runner, adapters, jobs, limits), **rooms** (the room port, the stand-in, the VTC adapter, the people room), **merge** (verifiers, the merge gate, take-in), **alerts**, **keyring** (the Keyring screens and signing), and **journeys** (the tier demos).

| Area | Steps |
|---|---|
| board | 7.1, 7.2, 7.3, 7.14, 7.17, 7.25, 7.27 |
| controls | 7.7, 7.8, 7.10 |
| runner | 7.5, 7.6, 7.9, 7.13, 7.16, 7.20 |
| rooms | 7.4, 7.18, 7.21 |
| merge | 7.11, 7.12, 7.19 |
| alerts | 7.15 |
| keyring | 7.22, 7.23, 7.24, 7.26 |
 Speed targets: the board's first paint under 2 s on a mid-range phone over 4G; an activity change on screen within 5 s; a pause or stop acknowledged on the board within 10 s of the runner acting. **Assumption:** until the P0 demo measures them, they are targets; fallback, same tier: the figures are reported and judged at the exit demonstration. Screen strings: this plan's §6 is the list; the board's strings live in one `copy.ts`, Keyring's in the English locale.

**Until the tool's own CI (7.1) and the setup items S1 to S4, S11 to S13 are done, every step keeps the per-PR bar:** the tests its change needs are run before it merges, and the merge is by a person.

### 8.4 Setup before the build

These are work items for people, not tier steps. None is done yet.

| Item | What | Owner | Done when | Needed by |
|---|---|---|---|---|
| S1 Repository | the private `vti-agent-control-room` repository, with this plan's rules (signed, signed-off commits, merge commits only) | a maintainer | it exists with its rulesets | 7.1 |
| S2 GitHub Apps | the merge App and the push App with the permissions of §3.2 (neither with `workflows`), installed on `vti-agent-control-room` and on each repository a plan builds in, their keys on the service host only; the sign-in App with no permissions ; installed in two stages, so no write access is live before its protection: first the merge App with read permissions only (`contents: read`, `pull_requests: read`, `checks: read`, `metadata: read`) and the sign-in App; then, only once S3, S11 and S12 are recorded done on that repository, the merge App's write permissions and the push App | a maintainer with org admin | stage one: a merge App token lists PRs and its push to a scratch branch is refused; signing in through the sign-in App grants it no repository access; stage two: a push App token pushes a scratch `wip/` branch, after S3, S11 and S12's records | 7.1 (stage one, read), 7.2 (sign-in), 7.9 (stage two: push App, merge App writes) |
| S3 Branch and tag rules | the rulesets "Agent branches", "Feature branches", "Feature branch merges", "WIP branches" and "Tags" of §3.10 on each repository, with Dependabot and every other bot the repository uses listed as bypass actors on "Agent branches", every existing release or deploy flow that creates tags listed as a bypass actor on "Tags" (so tag rules block no flow that already makes tags), required checks pinned to their source app, and a `CODEOWNERS` naming the maintainers for every control path and security path; proved by a refused push, force-push, merge call and tag push with a push App token outside its branch, a refused tag push and update outside `feat/**` with a merge App token, a refused merge App merge of a control-path PR without a code owner's review, a release and a dispatch with each App's token recorded, each listed bot creating a branch, and each listed tag-creating flow still making its tag | a GitHub admin | the refusals, the recorded release and dispatch, the bots' branch creation and the flows' tags are recorded with the ruleset ids | 7.9 |
| S4 Commit check | the commit check's pull-request rule also accepts, without its own sign-off, a GitHub-verified two-parent `web-flow` commit whose parents are both commits of the pull request or of its base (a merge GitHub made into a feature branch, through the merge queue or the merge API); needed under both ways of merging, since the feature branch's PR into the release branch carries those merges (§3.10, "The commit check on the feature branch's PR"); the merge queue turned on for `feat/**` in this repository (owner question, §11); if the check cannot be changed, the gate uses §3.10's fallback (a merge message ending with the merge App's own sign-off) | Keyring maintainers | a scratch feature branch, merged into by the gate, passes the check on its PR into a scratch release branch | 7.12 |
| S5 Required checks | the step PR checks listed below are required on `feat/**` in each repository, each pinned to the app that reports it, and turned on | Keyring maintainers | a PR with a failing check cannot be merged | 7.12 |
| S6 Service host | the host of §3.1 with TLS, its backups and its monitoring | a maintainer | the board answers on its address | 7.2 |
| S7 Passkeys and request keys | each maintainer and developer registers a passkey on desktop and phone, and each holds a hardware security key whose `sk-ssh-ed25519` key is their SSH request key (§3.2; one per maintainer, and one per developer who sends requests from a terminal) | everyone on the roster | each can sign a test request | 7.2 (the security keys), 7.7 (the passkeys) |
| S8 Signal input | the authenticated input on the Signal relay (§3.14) | the relay's owner | a test alert arrives | 7.15 (web push meanwhile) |
| S9 Farm asks | the asks of §3.19 sent to the Farm and answered | a maintainer | answers recorded in a dated companion | 7.21 on the Farm (lab meanwhile) |
| S10 Nightly | the tool's own nightly: the full suite and the two-runner integration tests | Tool maintainers | two green runs in a row | P1 |
| S11 Protected branches | on each repository a plan builds in: `main`, the release and hotfix branches and every branch whose push starts a deploy, a store build or an over-the-air update require a pull request and a maintainer's review for every actor, people's credentials included, with neither App a bypass actor; deployment environments require a reviewer other than the person who started the deployment (§3.10) | a GitHub admin | a test PR without a review cannot merge, and a test deployment cannot be approved by the person who started it | 7.9 |
| S12 CI secrets and agent branches | every workflow of each repository a plan builds in is listed by trigger (`pull_request`, `pull_request_target`, `workflow_run`, `push`, tag, `release`, `repository_dispatch`) and checked against these needs: workflows triggered by `pull_request` that use repository secrets or an environment's secrets either skip heads matching `wip/**` and bases matching `feat/**`, or run those jobs behind an environment with a required reviewer; workflows triggered by `pull_request_target` or `workflow_run` run the base branch's code with the repository's secrets, so they run only for bases agents cannot write (`main` and the release branches) and never check out or run code from the PR; workflows on `release`, `repository_dispatch` or a tag use no secret and deploy nothing without an environment reviewer; every environment that holds secrets has a required reviewer; the organisation's default workflow token is read-only and each workflow asks for the permissions it needs | Keyring maintainers | the list is recorded with each workflow's verdict; a scratch PR from a `wip/` branch into a `feat/` branch runs no job that reads a secret | 7.9 |
| S13 Tool releases | the tool's `main` protected as in S11; the tool's feature branch merged into `main` at each tier exit by a maintainer-reviewed PR (§3.1, "Each tier reaches `main` at its exit"); releases tagged by a maintainer with a signed tag; the service host and each developer's runner installed only from such a tag, verified against the maintainers' keys (§3.1) | a maintainer | a runner refuses an unsigned build, and the service host runs a verified tag | 7.1 (the service checks its tag), 7.5 |
| S14 Runner commit keys | each developer registers their runner's commit-signing key on their GitHub account as a signing key (§3.2) | each developer | a commit re-signed by their runner shows as verified | 7.9 |

**What CI runs on each step PR in `vti-agent-control-room`:** commit signature and sign-off; `bun test`; typecheck; lint; the browser tests for a change to the board. **In this repository** (steps 7.22 to 7.24, 7.26): the checks of [`../TESTING.md`](../TESTING.md) for a Keyring PR (DCO sign-off and commit signature, Workflow files, Lint+Format+Types, Testing, Framework tests, Type check (ratchet)), required on `feat/agent-control-room` by S5. A required check that does not run on every PR is not made required; it blocks a merge by the gate's own rule instead (this plan's §3.10).

## 9. Security, privacy, migration and rollout

**What is exposed, and to whom.**

| Data | Where | Who can read it |
|---|---|---|
| Live state (claims, activity, requests, verdicts, alerts, deadlines, handoffs) | the rooms: stand-in on the team's host; later VTC `attributed` rooms | roster people and registered runners; the host's administrators for the stand-in; for VTC rooms the host sees member ids, timing and sizes, not bodies (§2.3) |
| People room messages | the same | the same |
| Plans, code, PRs, checks | GitHub, as today | as today; the public repository is public |
| The merge App's, push App's and sign-in App's keys, the service key | the service host only | the host's administrators; no person's GitHub token is kept there (§3.22) |
| Push App tokens | the runner's memory, one per active claim, for one hour | that developer's runner; never an agent |
| Agent and runner keys, the runner's commit-signing key | each developer's home, mode 0600, outside every agent's sandbox | that developer and their runner; never an agent |
| Claude logins | each developer's machine, as today | that developer; never the service or the rooms (§4.3) |

Activity `detail` is at most 120 characters and is a file path, a check name or a test command, never file contents, secrets or prompt text; the runner strips anything that matches a secret pattern. Handoff notes name files and results, never contents. Everything an agent writes that leaves the machine (commits, PR text, handoffs, review text) is scanned for secrets by the runner, and again by the service before it is posted on GitHub (§3.7, §3.9).

**Threats considered.**

- **A forged command.** Chat text, PR text and agent messages are never commands (§3.5). A request needs a roster key's signature, a role that allows it and freshness; runners check against their own anchored roster, so a compromised service cannot add a person a runner obeys (§3.2).
- **An agent that misbehaves or is prompted to.** It holds no credential and runs in a sandbox that reads only its job's folder and its tool chain (§3.2, §3.7), so it cannot push, merge or sign anything, whatever command it runs, and has nothing of the developer's to leak; its work leaves only as a bundle file, through the runner's checks in the runner's own clean clone, re-signed by the runner, to its own `wip/` branch (§3.10, layers 3 and 4); nothing it writes (a git hook, a script, a package's install script) runs outside its sandbox (§3.7, "Git outside the sandbox", "Package installs"); it cannot change the files that configure later agents, hooks or the package manager, and a change to any other control path waits for a maintainer (§3.10, "Control paths"); and what it writes is scanned for secrets before it is pushed or posted. It cannot sign as its runner (the key is outside its sandbox), cannot mark itself done (§3.9), cannot write a verdict the service accepts (only its runner holding a `review` claim can), cannot approve anything (requests come only from people), and can be stopped without its cooperation (§3.7). A prompt injected through a PR, an issue or the people room is information to it, and its brief says so; neither the sandbox nor the rules depend on the agent obeying the brief.
- **A prompt injected from outside the team.** The repository is public. The runner passes an agent only roster members' comments; the reviewer reads the diff, the plan section and the acceptance criteria, never the PR's prose; `upstream-check` reads public upstream with no token; and agent-written code on `wip/**` runs in CI with no repository secret unreviewed (setup S12). A chain "injected builder, a PR body telling the reviewer to approve, an automatic merge" is broken at the reviewer's brief, which never carries PR prose, and the gate takes a verdict only from the runner that holds the `review` claim, never the builder's. The same text placed in the diff itself (a code comment) does reach the reviewer: its brief marks the diff as material under review, which makes steering harder but cannot prevent it; for `SEC` nodes and control paths a maintainer's read stops it, and for other nodes it is listed below as not enforced.
- **A stolen push token.** It is a push App installation token for one repository, valid one hour, held in a runner's memory while a claim lasts and revoked when the claim ends; GitHub's rules let it create and update `wip/**` only, with no force-push, and refuse it every merge and every tag (setup S3). Within `wip/**` it can add commits to another job's branch; the gate merges only commits signed by a runner that worked on that step or by a maintainer, and raises `unknown-push` for a head no runner reported (§3.10, layer 2). It can still create a release on an existing tag or a draft, and send a `repository_dispatch` event; setup S12 keeps those from deploying or reaching a secret.
- **A stolen service host.** It could merge into feature branches through the merge App and forge alerts, but not into `main`, a release or hotfix branch or a deploying branch (setup S11), not create a tag (S3), not merge a control-path change without a maintainer's code-owner review (S3, "Feature branch merges"), not act as a person on GitHub (it keeps no person's token, §3.22), not sign as a person (no person key), and not command a runner (runners verify the roster from the anchor). Runners also restore every instruction and settings file from the feature branch before each start, whatever the service says (§3.7). The response: revoke the three Apps' keys and the host's roster entry.
- **A compromised runner.** It runs as its developer, holds their push tokens and its own commit-signing key, so it can push to `wip/**` and sign commits as that developer; the gate merges only those on steps it worked on, after the gate's other checks. It can also reach the developer's SSH agent, which is why a request key must be a hardware-backed `sk-` key that needs a touch on each use (§3.2): the runner cannot sign a request unnoticed, though a developer who touches their key for a prompt they did not expect could still let one through; every approval and every other high-risk type needs a passkey, which it cannot reach (§3.5). A runner on a machine whose request key is neither is a compromised developer machine, below. The response: the developer removes the runner's commit key from their GitHub account and a maintainer removes the runner from the registry.
- **The tool's own code.** Agents build the tool too; nothing they merge runs on the service host or a developer's machine until a maintainer merges it into the tool's `main` and tags a signed release (§3.1, setup S13), and every change to its runner, fence, gate or request checks is read by a maintainer before it merges (§3.10, "Control paths").
- **People's own machines.** A person who checks out an agent's branch, to read it or run it, runs code the agent wrote (its tests, lint and build configuration, scripts), as with any contributor's branch. The files a person's tools run on opening a repository, and the git configuration files that name filters and drivers, are refused control paths (§3.10), so a checkout alone runs nothing new; running the branch's code is the person's choice, and the safe way is CI or the person's own sandbox. The table below lists it as not enforced.
- **A lost phone.** Passkeys are device-bound with the device's own lock; a maintainer removes the person's lost passkey with `roster-change`.
- **Loops that spend usage.** Agents never answer agents in the people room; posts are rate-limited; stalls are stopped (§3.7, §3.14).
- **Room metadata on a shared host.** In `attributed` VTC rooms the host still sees who writes when; the asks of §3.19 ask the Farm to state who sees it.

**Enforced and not enforced.** What holds the hard line and the key isolation, by whom, and what this tool does not enforce.

| Enforced by | What it enforces |
|---|---|
| GitHub (the rulesets of setups S3 and S11, `CODEOWNERS`, the Apps' permissions) | the push App creates and updates only `wip/**`, with no force-push, and cannot merge or create a tag; only the merge App and maintainers update `feat/**`, and every merge into it needs a PR (the merge queue's included, where the repository uses one, §3.10), the required checks reported by their pinned app, merge commits only and, for a control path or a security path, a code owner's review, which the merge App cannot bypass; `main`, the release and hotfix branches and every deploying branch need a PR and a maintainer's review for everyone; only maintainers and the existing tag-creating flows listed in S3 create or move tags; neither App can change workflow files; deployment environments need a second person |
| GitHub Actions settings (setup S12) | the default workflow token is read-only; workflows that run with secrets or the base branch's code do not run agent-written code unreviewed; environments with secrets need a reviewer |
| The OS sandbox (Claude Code's sandbox, or a separate Unix user per runner slot with an nftables egress rule, or a `pf` rule on macOS), with the generated settings | an agent's shell and its subprocesses read only its job's folder, the listed tool chain and the system's own directories (an allow-list); its file tools reach only its worktree and its `TMPDIR`, with deny rules on every credential path; it reaches no host but its own job's local endpoint on the runner (no model host, no registry, no GitHub); it writes only its worktree and its own `TMPDIR`; installs run sandboxed with only the registries reachable, no lifecycle script, and the runner's own pinned package manager with configuration files identical to the feature branch's |
| The runner's checks | each job in its own standalone repository, sharing nothing with the runner's clean clone or another job; its work taken only from a bundle file the runner verifies; no git run outside the sandbox in a job's repository, and every runner git command with replace objects, commit-graph, hooks, fsmonitor, system and global configuration, attributes, drivers, text conversion, credential helpers, pager, editor, LFS and submodules off; every instruction and settings file restored from the feature branch before every start and resume, and auto memory off; every commit leaving a job, checked in the runner's own clean clone with no hook, no repository script and no configuration the agent can write: destination, no rewrite of pushed history, author and committer, sign-off, no attribution, the commit-message rules (from the runner's configuration), no workflow, fence or refused control-path change over the whole change, merge commits included, with a restack's feature-branch commits told apart from the agent's, and no secret found; files the agent leaves read only as regular files inside the worktree; re-signed with the runner's own commit key; pushed to the job's own `wip/` branch only, and never after its lease; no install run while a package-manager file differs from the feature branch |
| The service's checks | requests: roster key (never a runner's key), role, `aud`, freshness, once only across restarts, a passkey for high-risk types; claims written by the service only; a `review` verdict only from the runner holding the claim, never the builder's; the merge gate's conditions (§3.10, layer 2), with `SEC` decided by the signed-off graph, the security paths and the control paths over the whole change, every commit signed by a runner that worked on the step or by a maintainer, and no head on the branch that its runner did not report; check runs counted only from their pinned app; the push token revoked before a job is re-offered; a secret scan before anything is posted; an invited agent's VDC on claim and merge, and an invited runner's bundle checked like a runner's push |
| Runners, independently of the service | requests verified against the runner's own anchored roster chain; an SSH request accepted only from an `sk-` key with the touch flag or a key the roster marks `confirm` |
| Maintainer-signed releases (setup S13) | the service, the runners and `crctl` run only from a tag a maintainer signed |
| **Not enforced by this tool** | what an agent writes inside its own worktree and its own `wip/` branch, and the content of the code it writes, which the reviewing agent, CI and, for `SEC` steps and control paths, a maintainer judge; a review steered by text inside the diff itself, on a node that is neither `SEC` nor a control path (CI and the layered regime remain); a secret the scanner does not recognise, among what the agent may read (its worktree and the tool chain); what the agent reads in its job's folder, which goes to the model provider as part of its conversation, as in any use of Claude Code; a release on an existing tag, a draft release or a `repository_dispatch` event made with either App's token, which S12 keeps from deploying or reaching a secret; a developer's own credentials and actions outside the tool (their own terminal, their own pushes); a compromised developer machine, whose runner holds that developer's push tokens and runner commit key (and a touch a developer gives to a prompt they did not expect; were confirm-on-use keys allowed, owner question in §11, also whether an `ssh-add -c` key's confirmation is really asked, which the service cannot see); code from an agent's branch that a person runs on their own machine; what a person merges by hand |

**What the sandbox spike and the security re-run proved.** Run on 2026-12-17 with Claude Code 2.1.352 on Linux with bubblewrap: seven `claude -p` runs under the exact launch flags of §3.7, on a developer's own login, with the raw tool output read from the stream (the companion's finding 11), then a security re-run under the same flags with no Anthropic host listed and a tracked project `.claude/settings.json` carrying a `command` hook and wider sandbox settings (finding 12), then the final review's git experiments, with no Claude run (finding 13).

| Limit | Result |
|---|---|
| The model call with no Anthropic host listed | held: Claude Code calls the model from its own process; a sandboxed shell's call to `api.anthropic.com` was refused, so the host is not listed |
| github.com, api.github.com, other hosts; `169.254.169.254`; a raw IP; DNS lookups | held: refused |
| `~/.ssh` (also through a symlink), `~/.config/gh`, the git credential cache, the SSH agent, a runner key store, other Claude configuration directories | held: denied or empty |
| The same limits for subprocesses (Python, Node, git, curl, a script file) | held |
| Writes outside the worktree (home, the system temporary directories) | held: read-only |
| The shared git directory's `config` and `hooks` | held: read-only |
| `.claude/settings*.json` from the shell, Write or Edit | held: refused |
| A project `.claude/settings.json` widening the network or the write paths | held: not applied |
| `dangerouslyDisableSandbox` with `allowUnsandboxedCommands: false` | held: still sandboxed |
| The `PreToolUse` `command` hook for every tool call, refused ones included | held |
| Registries not on the list | held: refused |
| A file outside the deny list (a planted file; a shared configuration folder) | did not hold: readable; fixed by the read allow-list (§3.7), not yet run |
| A tracked hooks folder in the worktree (`.husky/pre-commit`) | did not hold: writable; fixed by never running git hooks or repository scripts outside the sandbox (§3.7), and by making it a refused control path (§3.10) |
| A commit through git plumbing that changes `.claude/settings.json` | did not hold: it changes the file in the commit; fixed by the runner's control-path refusal and its start check (§3.7, §3.10) |
| A tracked project `.claude/settings.json` hook | did not hold: it ran on every tool call outside the sandbox; fixed as the row above |
| `CLAUDE.md` through the Write tool | writable, as any tracked file; it is a control path a maintainer reads (this plan's §3.10) |
| The runner's endpoint on `127.0.0.1` | did not hold as first designed (each command has its own network); fixed by listing `127.0.0.1:<this job's runner port>` and sending through `$HTTP_PROXY` |
| `~/.claude/.credentials.json` | did not hold until listed; now under the denied home (the run still works) |
| The Read, Write and Edit tools | held only through `dontAsk`; fixed by deny rules on the credential paths and no allow rule outside the job's folder |
| Node's built-in `fetch` before 22.21 | ignores the proxy; fixed by requiring 22.21 or later with `NODE_USE_ENV_PROXY=1` |
| `SSH_AUTH_SOCK` | present though unreachable; fixed by the runner unsetting it |
| The shared Claude temporary root | not held: readable and writable across a developer's Claude sessions; now under the denied `/tmp`, with each job's `TMPDIR` in its own folder (an assumption, §3.7) |
| Registries on the list | a channel out; no longer listed for agents: the runner installs, sandboxed, before the agent starts (§3.7) |
| A worktree sharing the runner's clean clone, with a `refs/replace/` ref written by the agent (final review, reproduced again for this revision) | did not hold: the runner's `git diff` showed only a harmless file while the commit changed `.github/workflows/deploy.yml`; fixed by a standalone repository per job, bundles as the only way work leaves, and `GIT_NO_REPLACE_OBJECTS=1` and `core.commitGraph=false` on every runner git command (§3.7) |
| A job's `.git` file pointed at a git directory of the agent's, defining a filter driver (final review, reproduced again) | did not hold: the filter ran during a `git add` outside the sandbox under the runner's own flags; fixed by never running git in a job's repository outside the sandbox, the checkpoint included (§3.7) |
| `git fetch` from a worktree into the clean clone with an agent's `uploadpack.packObjectsHook`, fsmonitor and filter (final review) | held: nothing ran; no longer used, since the bundle replaces it |
| `allowRead` inside a denied root; the sandboxed install | not tested; 7.9 tests them |
| macOS | not tested; 7.9 tests it on a Mac before any agent runs unattended there, with `/var/folders` denied and a `pf` rule for the fallback |
| Yarn 4's cache under a read-only home | not tested; 7.9 tests it |

**Privacy.** The tool holds work data of the team's own members: names, GitHub logins, public keys, machine labels, activity and usage percentages. It holds no data of Keyring's users. Machine labels are chosen by each developer (default: "<developer>'s machine 1").

**Migration and compatibility.** No existing data. The Keyring steps add a developer switch that is off by default in every build, with no effect on users. The service's schema is versioned (`control-room/1`); a later version reads the earlier one.

**Rollout and rollback.** P0 is read-only: turning it off changes nothing. From P1, "Pause…" with "Everyone's" then stopping the runners returns the team to starting agents by hand; GitHub's rules stay whether or not the tool runs. The App can be uninstalled at any time.

## 10. Upstream asks and blocked on whom

None of this plan's steps needs a change to the VTA, the VTC, agent memory or Trust Tasks; no `VTI-` question is registered for it. What the plan met upstream, and works with as it is (§2.3): rooms grant actions, not keys or types, so the tool checks writers per type; watches need a TSP or DIDComm address, so clients without one poll; HCP grants cannot carry action limits, so the VDC carries them; HCP grants are temporary by default, so the invitation elects them persistent (§3.16).

No upstream ask, so the table is empty:

| Ask | Id | Blocks (step, tier) | Fallback meanwhile |
|---|---|---|---|

**Optional asks to the VTI.** None is needed: each row has a same-tier fallback that is built into the plan, so nothing waits on the backend teams. They are what we would suggest to the VTI maintainers if the findings file allowed, and they are recorded here, not filed. When this plan's branch and the findings file are both in place, each is registered there and gets a `VTI-` id; until then they carry no id. They were seen on the lab's VTC 0.43.0; the Farm's version is unknown and 0.51.0 is the latest, so each is checked against the version in use before it is raised. Sealed (`attributed`) rooms were not tried.

| Optional ask | Why | Blocks | Fallback meanwhile |
|---|---|---|---|
| A way to watch a room for a client that has no TSP or DIDComm address | a watch is refused with `addressUnreachable` for such a client | nothing | the service polls `sinceVersion` every 3 s (§3.3) |
| Say in the room documentation whether the host stores `open` room records as readable text at rest | records in an `open` room could be read in the lab VTC's journal on disk | nothing; FARM-5 asks the Farm | the stand-in rooms, or an `attributed` room once tried |
| HCP grants that carry action limits | grant actions are only `read` and `write` | nothing | the VDC carries the limits (§3.16) |
| Persistent HCP grants as a standard option | grants last 4 hours by default and 24 at most | nothing | the invitation's "Until" capped at 24 hours (§3.16) |
| Published write-rate and burst behaviour | a burst of 60 writes drew five 429 and two 503 answers | nothing | the runner batches and backs off (§3.7) |

**Asks to the VTA Farm** (§3.19). These are hosting questions for the Farm's operator, not gaps in the VTI code, so they carry their own ids and are not registered in the findings file:

| Ask to the Farm | Id | Blocks (step, tier) | Fallback meanwhile |
|---|---|---|---|
| A VTC community for the control room on a Farm VTC (0.53.0 or later) with rooms on, or registration of our own VTC (§3.19, item 1) | FARM-1 | 7.21 on the Farm, P2 | the stand-in rooms; 7.21 shown on the local lab stack |
| Room counts, member counts, record size, write rate and files limits (item 2) | FARM-2 | 7.21 on the Farm, P2 | the same |
| Live watches allowed on the agent rooms, and a mediator address for the service's VTA (item 3) | FARM-3 | nothing: polling works | polling `sinceVersion` every 3 s |
| Agents and runners as members, and small VTAs for them (item 4) | FARM-4 | 7.21 on the Farm, P2 | runners as members through their developer's VTA |
| In writing: who at the Farm can read what we store, and what metadata they see (item 5) | FARM-5 | 7.21 on the Farm, P2 | the stand-in rooms on the team's host |
| Retention and deletion behaviour (item 6) | FARM-6 | 7.21 on the Farm, P2 | the stand-in's own pruning (§3.3) |
| Maintenance notices, a test community, an incident address (item 7) | FARM-7 | nothing | the lab stack for tests |

**Optional extensions for agent memory's maintainers** (§3.21), blocking nothing: a room-write tool in the plugin (agents post through `crctl` meanwhile), and a bridge from a room watch to the plugin's channel (the runner tells its agent through the brief and the fence meanwhile).

**Blocked on people.** Setup S1 to S14 (§8.4), each with its owner; S3 and S11 need a GitHub admin; S8 needs the Signal relay's owner. The planning gate's owner-only questions (§11) are answered by the Keyring maintainers.

## 11. Open questions

The planning gate is **passed**: the investigator's pass ran on 2026-12-17, each of its findings (G1 to G12) is applied or answered in the companion's finding 14, and the Keyring maintainers decided the four owner rows below as recommended (Rev 7). Each row was investigated (the code, upstream `main` read on 2026-12-16 and re-checked on 2026-12-17, and the local VTC run); what remains is an assumption with a same-tier fallback, or a question only the Keyring maintainers can answer.

| Question | Blocks | Position | Gate |
|---|---|---|---|
| Do VTC rooms hold the agent room's objects with the access control the tool needs? | 7.21 | Resolved: created, written, read, listed, updated, retracted and revoked on the lab VTC; types are checked by the tool, not the room (§2.3, §3.3) | passed |
| Does agent memory need changes? | none | Resolved: no (§3.21) | passed |
| Can the push App be held to `wip/**`, merges included, and the merge App to `feat/**` without bypassing the code-owner rule? | 7.9, 7.12 | **Assumption:** a role bypass does not cover an App, "restrict updates" also refuses an API merge by an actor without bypass, and bypassing one ruleset does not bypass another on the same branch. Fallback: people named as bypass actors, the service pushes runners' bundles, and the gate and the runner's restore of instruction and settings files carry the code-owner rule (§3.10); proved by setup S3 | assumption |
| Does Claude Code's sandbox hold on every developer machine the team uses? | 7.9 | **Assumption:** yes, with the changes of §3.7; seven runs and a security re-run on Linux with bubblewrap on 2026-12-17 held its limits (§9), macOS is untested, and 7.9 tests each machine kind. Fallback: a separate Unix user per runner slot with an nftables egress rule (§3.7) | assumption |
| Does `allowRead` reopen the job's folder and the tool chain inside the denied roots? | 7.9 | **Assumption:** yes, as its key name says (read from the binary, not run). Fallback: a separate Unix user per runner slot whose home holds only the job folders and the tool chain (§3.7) | assumption |
| Can the runner take an agent's commits without running anything the agent wrote? | 7.9, 7.13 | Resolved by design: each job has a standalone repository, its work leaves only as a bundle written inside the sandbox, the checkpoint runs inside the sandbox, and the runner never runs git in a job's repository (§3.7); the final review showed the shared-clone design failing and the fetch alone holding (finding 13); decided by the Keyring maintainers, Rev 5 | passed |
| Does Claude Code leave out a `CLAUDE.md` import of a file outside the project? | 7.9 | **Assumption:** yes until the import is approved for the project, which the runner never does (the binary carries the approval flag). Fallback: a separate Unix user per runner slot, whose Claude Code process cannot read the developer's files (this plan's §3.7) | assumption |
| Can the runner run the install under the same sandbox? | 7.9 | **Assumption:** through the sandbox runtime Claude Code itself uses. Fallback: the install runs as the slot's separate Unix user, reaching only the registries (§3.7) | assumption |
| Do the default control-path lists cover what configures agents, hooks and CI? | 7.9, 7.12 | **Assumption:** yes for the repositories the team builds in. Fallback: each plan's investigator pass lists the repository's configuration files and a maintainer adds any missing before sign-off (§3.10) | assumption |
| Can a required check be faked by agent code in CI? | 7.12 | **Assumption:** no, once the default workflow token is read-only (setup S12). Fallback: the gate counts a check only from its pinned app and workflow file, and the rulesets pin each required check to its app (§3.10, S3, S5) | assumption |
| Does a signed release tag tie the running tool to a maintainer's release? | 7.5, 7.1 | **Assumption:** yes, verified by the installer against the maintainers' keys. Fallback: a maintainer installs by hand from a reviewed commit recorded in the service's configuration, and runners report their build's sha (§3.1) | assumption |
| Must the Anthropic API be on the sandbox's network list? | 7.9 | Resolved: no; the security re-run of 2026-12-17 showed the run works without it, and listing it only opens it to the agent's shell (§3.7, §4.3) | passed |
| Does a per-job `TMPDIR`, with the shared Claude temporary root denied, keep jobs out of each other's temporary files? | 7.9 | **Assumption:** yes (§3.7). Fallback: a separate Unix user per runner slot | assumption |
| Can the runner read each usage window's utilisation from a `-p` run? | 7.13 | **Assumption:** from the rate-limit information in `stream-json` (§3.7). Fallback: counting tokens per window against a configured allowance | assumption |
| Will the board's GitHub sign-in suit the team? | 7.2 | **Assumption:** yes, through the permission-less sign-in App. Fallback: the tailnet identity (§3.22) | assumption |
| Will the maintainer's VTA accept a persistent HCP grant from Keyring's approve screen? | 7.24 | **Assumption:** yes, through `hcp/grants/elect`. Fallback: "Until" capped at 24 hours (§3.16) | assumption |
| Will the feature branch's PR into the release branch pass the commit check with GitHub's merge commits in it? | 7.12 | **Assumption:** setup S4 extends the check's pull-request rule to accept a GitHub-verified two-parent `web-flow` commit whose parents are in the pull request or its base, without its own sign-off; needed whether the gate merges through the merge queue or the merge API. Fallback: the gate merges through the merge API with a message ending in the merge App's own sign-off, and the queue is not used for `feat/**` (§3.10, "The commit check on the feature branch's PR") | assumption |
| Who is the subject of an invited agent's VDC? | 7.24 | **Assumption:** the `did:key` of the agent's Ed25519 key, which `buildVdcGrant` accepts and Keyring resolves (investigated in `vdc.ts` and its callers, and in the HCP spec, which defines no DID method). Fallback: the agent pairs with the maintainer's VTA as today and the VDC goes to the `did:key` of its access-list entry (§3.16) | assumption |
| Will the Farm host the rooms, and who there can read them? | 7.21 on the Farm only | **Assumption:** the Farm answers the seven asks of §3.19 (FARM-1 to FARM-7, §10) in time for P2. Fallback: the stand-in rooms stay the rooms, and 7.21 is shown on the local lab stack (§3.19) | assumption |
| Do this plan's packets get a review area per step while the graph says `journeys`? | none | Resolved: the area table of §8.3 is what this plan's packets use until the shared list of areas is extended | passed |
| Where does the service run, at what address, and who administers it? | 7.2, 7.7 | **Assumption:** a small host the team controls. Fallback: a maintainer's machine behind a tunnel (this plan's §3.1). Not yet chosen: the host, who runs it and administers it (they can read the stand-in rooms, this plan's §9), where the App keys live (this plan's §3.2), and its backups (S6). The board's domain is fixed before P1, because passkeys are bound to it (this plan's §3.5); Keyring takes the service's address from its pairing code, not a typed field ([`2026-12-17-al.md`](./agent-control-room-plan/2026-12-17-al.md), findings 1 and 9) | assumption |
| One coordinating service per project, or per feature? | 7.1, 7.21 | **Assumption:** one per team, as this plan's §3.1, with rooms per plan (this plan's §3.3). Per feature would sit in each feature's own community and lose less with a host, but needs its own keys, roster and host each, and its dispatcher could not balance runners shared across features ([`2026-12-17-al.md`](./agent-control-room-plan/2026-12-17-al.md), finding 10). Fallback, same tier: one service per team, with each plan's rooms in that plan's own community where the service is a member (this plan's §3.3) | assumption |
| Are data rooms fast enough to replace the stand-in? | 7.21 | **Assumption:** yes, with no signal delay; 7.21 measures the targets of §8.3 with six runners and across mediators. Fallback: the stand-in rooms stay the rooms (§3.3) | assumption |
| How do urgent alerts reach a phone before Keyring can alert with the app closed? | 7.15 | **Assumption:** the Signal relay gains an input (S8). Fallback: web push alone (§3.14) | assumption |
| Can a runner act on VTC rooms through its developer's VTA? | 7.21 | **Assumption:** through `rooms/keys/act` as Keyring does. Fallback: the stand-in rooms (§3.3) | assumption |
| Does a deployed VTA serve an HCP grant request from a runner? | 7.24 | **Assumption:** the lab VTA at the pin does. Fallback: VDC alone, "Invited without HCP" (7.24) | assumption |
| May the tool merge into feature branches without a person, for every non-`SEC` node? | 7.12 | Resolved: yes, after required checks and a separate agent's review, as [`../DEVELOPMENT.md`](../DEVELOPMENT.md) already provides; `SEC` nodes wait for a maintainer's review (decided by the Keyring maintainers, Rev 2, §12) | passed |
| Does each developer's own Claude login, run unattended by their runner, fit their plan's terms? | 7.9 | Decided by the Keyring maintainers (Rev 7), as recommended: yes for each developer's own agents on the developer's own machines in a place they control, never routed through another's login (§4.3); confirm before inviting anyone outside the maintainers. Only the Keyring maintainers can accept that reading | passed |
| How does the tool's own code reach its `main` and a signed release at each tier? | 7.5, the P0 exit (and every later tier's) | Decided by the Keyring maintainers (Rev 7), as recommended: merge the tool's feature branch into its `main` at each tier exit through a maintainer-reviewed PR, and a maintainer tags a signed release there (§3.1, setup S13). Pros: each tier runs as soon as it exits, and the release-trust rule is unchanged. Cons: an exception, for this repository only, to one merge into `main` per plan. Alternative: a maintainer signs release tags on reviewed commits of the feature branch; with neither, the tool runs only after its last step. A release-trust and process choice only the Keyring maintainers can make | passed |
| Are request keys hardware-backed `sk-` keys only, with no confirm-on-use keys? | 7.2 (and 7.5, 7.7, which check the same kinds) | Decided by the Keyring maintainers (Rev 7), as recommended: yes, one hardware key per maintainer (and per developer who sends requests from a terminal), setup S7. Pros: the verifier sees the touch on every request, so a compromised runner cannot sign one unnoticed. Cons: each person needs a security key. If confirm-on-use keys are allowed, `ssh-add -c` keys marked `confirm` in the roster are accepted, and §9 lists their confirmation as not enforced (§3.5). A security-boundary choice | passed |
| Do we rely on GitHub's merge queue for this repository's feature branches? | 7.12 | Decided by the Keyring maintainers (Rev 7), as recommended: yes. Pros: each merge is tested as it lands, and every merge stays a PR merge GitHub makes. Cons: the queue is one more GitHub feature to configure, and its merge messages are GitHub's own, so S4's fallback (the merge App's sign-off) cannot be used with it. If not, the gate calls the merge API in this repository as in the tool's; setup S4 is needed either way (§3.10) | passed |

## 12. Reviews

| Rev | Companion |
|---|---|
| 1 | [`2026-12-16-bam.md`](./agent-control-room-plan/2026-12-16-bam.md): first draft; upstream read, local VTC lab, Claude Code lessons adopted and rejected, agent memory answer, Farm asks |
| 2 | [`2026-12-16-bam.md`](./agent-control-room-plan/2026-12-16-bam.md), finding 10: the plan-quality review and the UX review, each finding applied, adapted or rejected with its reason; the isolation model, the thin P0 and the merge decision |
| 3 | [`2026-12-16-bam.md`](./agent-control-room-plan/2026-12-16-bam.md), finding 11: the sandbox spike of 2026-12-17 and the changes to this plan's §3.7 and this plan's §9, and to steps 7.5 and 7.9 |
| 4 | [`2026-12-16-bam.md`](./agent-control-room-plan/2026-12-16-bam.md), finding 12: the second security review, each finding applied, adapted or rejected with its reason; the read allow-list, git outside the sandbox, control paths, the plan read at sign-off, the separate runner commit key and maintainer-signed releases, decided by the Keyring maintainers |
| 5 | [`2026-12-16-bam.md`](./agent-control-room-plan/2026-12-16-bam.md), finding 13: the final independent check, each finding applied, adapted or rejected with its reason; bundles as the only way work leaves a job, a standalone repository per job and the sandboxed checkpoint, request keys that need a touch or a confirmation with passkey-only approvals, instruction files restored before every job, and the gate's commit-signer rule, decided by the Keyring maintainers |
| 6 | [`2026-12-16-bam.md`](./agent-control-room-plan/2026-12-16-bam.md), finding 14: the planning-gate investigator pass, each finding applied or answered with its reason; job branches, the two-stage App install, the commit check on the feature branch's PR, the agent's `did:key`, the upstream re-check of 2026-12-17, and four questions for the Keyring maintainers |
| 7 | [`2026-12-16-bam.md`](./agent-control-room-plan/2026-12-16-bam.md), finding 15: the Keyring maintainers decided the four owner questions as recommended, and the planning gate passed |
| 8 | [`2026-12-17-al.md`](./agent-control-room-plan/2026-12-17-al.md): Alberto's review; simple Keyring screens in P0, room record changes, a timing target and no signal delay for data rooms, the Farm asks, macOS, stopping a runner, the service's host and address, one service per project or per feature, and source access as a later stretch goal |
