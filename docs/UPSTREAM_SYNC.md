# Syncing with upstream, and the DCO check

Tessero Keyring is a fork of two upstream repositories, and we keep taking their changes:

| Remote | Repository |
|---|---|
| `berkman` | https://github.com/berkmancenter/keyring-wallet |
| `mickens` | https://github.com/Mickens-Lab/keyring-wallet |

An upstream sync is a **merge commit** of the upstream's `main` into a branch of `release/tessero`. Upstream commits are never rewritten.

## The DCO rule and its one exemption

Every commit in a pull request's range (`base..head`) must carry a `Signed-off-by: Name <email>` trailer whose name and email match the commit's author or its committer. That includes merge commits.

The one exemption: a commit that is **reachable from an upstream ref** is not judged. The refs are listed in `scripts/ci/dco-upstream-refs.json` (default `berkman/main` and `mickens/main`).

Why:

- A sign-off is an attestation by the person who made the commit. We cannot add one to an upstream author's commit, and we must not rewrite it to add one: that changes its hash and its author's signature, and breaks the merge history with the upstream for every later sync.
- What we can attest to is our own act of merging, so the merge commit is signed off by whoever made it and is checked like any other commit.
- The exemption is by reachability, not by author name or email, so it cannot be claimed by putting an upstream author's name on a new commit. A commit is exempt only when it is in the history of a ref that was fetched from the upstream.
- The check fails closed. A ref that is configured but does not exist locally is an error (exit 2), never a silent exemption.

The check lists what it did: the commits checked, the exempt ones with the ref they are reachable from, and the failing ones with the reason.

```sh
node scripts/ci/dco-check.mjs --base origin/release/tessero --head HEAD
node scripts/ci/dco-check.mjs --base origin/release/tessero --head HEAD --refs berkman/main   # other refs, for a one-off
```

Exit 0: all good. Exit 1: a commit lacks a matching sign-off. Exit 2: usage, config or ref error (fetch the remotes first).

CI runs it as `.github/workflows/dco.yml` on every pull request. It fetches `berkman/main` and `mickens/main` and checks `base..head`. See "A pull request cannot change its own check" below for which copy of the script runs. A local `commit-msg` hook (`.husky/commit-msg`, and the same job in `lefthook.yml`) rejects a message with no `Signed-off-by:` trailer before the commit is made.

## Runbook: take upstream changes

Work from a clean checkout; use a worktree if the main one is busy.

1. Add the remotes once, and fetch:

   ```sh
   git remote add berkman https://github.com/berkmancenter/keyring-wallet
   git remote add mickens https://github.com/Mickens-Lab/keyring-wallet
   git fetch berkman main
   git fetch mickens main
   git config rerere.enabled true      # remember conflict resolutions, so the next sync repeats them
   ```

2. Create the sync branch from `release/tessero`:

   ```sh
   git fetch origin release/tessero
   git switch -c sync/upstream-$(date +%F) origin/release/tessero
   ```

3. Merge each upstream, one merge commit each, signed off:

   ```sh
   git merge --no-ff --signoff berkman/main
   git merge --no-ff --signoff mickens/main
   ```

   Never `--squash`, never rebase the merged commits.

4. Resolve conflicts keeping Tessero branding and `release/tessero`'s additions (the endpoints, names and identifiers Tessero changed stay Tessero's; take the upstream's change around them). Then `git add` the files and `git commit -s` to finish the merge (a merge that stopped on conflicts takes its sign-off from `-s` here). Test and lint as usual.

5. Run the DCO check locally:

   ```sh
   node scripts/ci/dco-check.mjs --base origin/release/tessero --head HEAD
   ```

   Expected: the merge commits are "checked", the upstream commits are "exempt" with their ref, nothing failing. If a merge commit fails, it was made without `--signoff`: re-sign only that commit (`git commit --amend -s` if it is the tip; for an earlier merge, redo the merge). Do not touch the upstream commits.

6. Push the branch and open a pull request into `release/tessero`.

7. **Land it with a merge commit, never a squash and never a rebase merge.** A squash makes one new commit that replaces the upstream authors, and rebase merging rewrites every commit; both fail the DCO check and sever the history with the upstream, so the next sync re-conflicts on everything.

## A pull request cannot change its own check

The workflow runs the **base commit's** copy of `scripts/ci/dco-check.mjs` and `scripts/ci/dco-upstream-refs.json` (read with `git show <base sha>:<path>` into a temporary directory, the pattern the docs-only guard uses in `framework.yml`), against the PR's `base..head` range. A PR that edits the script or the ref list is therefore still judged by the old rules; its change takes effect for later PRs once merged. `scripts/ci/dco-workflow.test.mjs` guards this shape of the workflow.

**One-time bootstrap.** When the base has no `scripts/ci/dco-check.mjs` (the PR that introduces the check), there is nothing to run, so that run uses the PR's own copy and prints a `DCO bootstrap` warning annotation. That run is not a protection against changes to the check; review those files by hand in that PR. If the base has the script but not the ref list, the run fails rather than falling back.

Limit: GitHub runs the workflow file from the PR's own head, so a PR can still edit `dco.yml` itself. Close that gap outside this repo: require review of `.github/workflows/dco.yml` and `scripts/ci/` (CODEOWNERS plus a branch rule), or mark the DCO job required in branch protection.

## Our own commits

Your own commits on `release/tessero` follow `CONTRIBUTING.md`: `git commit -s`, signed (`commit.gpgsign true`). If one is missing its sign-off, fix it on your own branch with `git rebase --signoff <base>` before the pull request is merged. Only rewrite commits that are yours and not yet merged.

## Adding or changing an upstream

Edit `scripts/ci/dco-upstream-refs.json` and the remote list in `.github/workflows/dco.yml` together (the workflow fetches each remote's `main`), and the table above.

## Other checks

The `Commit Requirements` workflow (`commit-checks.yml`) also checks sign-off and signatures. It has no upstream exemption, so it cannot pass a sync pull request; keep it disabled for sync PRs, or give it the same exemption before it is re-enabled.
