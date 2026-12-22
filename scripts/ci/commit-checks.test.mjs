// node --test scripts/ci/commit-checks.test.mjs
// Commit Requirements' per-commit rule (.github/workflows/commit-checks.yml, check()), run as the workflow runs it:
// its bash is read from the workflow file, so the test follows any edit there. Each case is one commit as GitHub's
// API lists it. The case that matters for merging VTI Keyring's main: a merge GitHub made on another repository's
// pull request (committer web-flow, two parents, GitHub's own "Merge pull request #N from" first line) carries no
// sign-off and must pass, while still being verified.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { test } from "node:test";

const workflow = fs.readFileSync(new URL("../../.github/workflows/commit-checks.yml", import.meta.url), "utf8");

// From the HEADER_WORD line to check()'s closing brace, at the run block's indent (10 spaces).
const lines = workflow.split("\n");
const from = lines.findIndex((l) => /^ {10}HEADER_WORD=/.test(l));
const start = lines.findIndex((l) => /^ {10}check\(\) \{$/.test(l));
const end = lines.findIndex((l, i) => i > start && /^ {10}\}$/.test(l));
assert.ok(from >= 0 && start > from && end > start, "commit-checks.yml: HEADER_WORD and check() not found where expected");
const functions = lines
  .slice(from, end + 1)
  .map((l) => l.slice(10))
  .join("\n");

// One commit through check(): "pr" is a pull request's own commit, as the workflow passes it. Returns whether the
// workflow would fail, and its ::error lines.
const run = (commit, kind = "pr") => {
  const row = Buffer.from(JSON.stringify(commit)).toString("base64");
  const r = spawnSync("bash", ["-c", `set -euo pipefail\nfail=0\n${functions}\ncheck "$ROW" "$KIND"\necho "fail=$fail"`], {
    env: { PATH: process.env.PATH, ROW: row, KIND: kind },
    encoding: "utf8",
  });
  assert.equal(r.status, 0, r.stderr);
  return { failed: /fail=1\s*$/.test(r.stdout), out: r.stdout };
};

const commit = ({ sha = "a".repeat(40), committer = "a-person", author = "a-person", parents = 1, message, verified = true }) => ({
  sha,
  author: { login: author },
  committer: { login: committer },
  parents: Array.from({ length: parents }, (_, i) => ({ sha: String(i).repeat(40) })),
  commit: { message, verification: { verified, reason: verified ? "valid" : "unsigned" } },
});

const signedOff = "fix: a change\n\nWhy it changes.\n\nSigned-off-by: A Person <a.person@example.org>\n";

// Shaped like the four merge-button commits on VTI Keyring's main (its PRs #2 to #5): GitHub wrote the message and
// committed it, two parents, verified, no sign-off.
for (const n of [2, 3, 4, 5]) {
  test(`a GitHub-made merge of another repository's pull request #${n} passes without a sign-off`, () => {
    const r = run(
      commit({
        committer: "web-flow",
        author: "a-maintainer",
        parents: 2,
        message: `Merge pull request #${n} from example/branch-${n}\n\nThe pull request's title`,
      }),
    );
    assert.equal(r.failed, false, r.out);
  });
}

test("control: an ordinary signed-off commit passes", () => {
  assert.equal(run(commit({ message: signedOff })).failed, false);
});

test("a one-parent commit GitHub made (a squash) with no sign-off still fails", () => {
  const r = run(commit({ committer: "web-flow", parents: 1, message: "A squash\n\n* one\n* two" }));
  assert.equal(r.failed, true, r.out);
  assert.match(r.out, /missing a Signed-off-by/);
});

test("an unverified GitHub-made merge still fails", () => {
  const r = run(commit({ committer: "web-flow", parents: 2, verified: false, message: "Merge pull request #9 from example/x" }));
  assert.equal(r.failed, true, r.out);
  assert.match(r.out, /not cryptographically verified/);
});

test("a merge GitHub made that is not the merge button (Update branch, a web-editor conflict fix) still fails", () => {
  const r = run(commit({ committer: "web-flow", parents: 2, message: "Merge branch 'release/x' into feature-y" }));
  assert.equal(r.failed, true, r.out);
  assert.match(r.out, /missing a Signed-off-by/);
});

test("a merge a person made, with no sign-off, still fails", () => {
  const r = run(commit({ committer: "a-person", parents: 2, message: "Merge branch 'main' into feature" }));
  assert.equal(r.failed, true, r.out);
  assert.match(r.out, /missing a Signed-off-by/);
});

test("a person's commit with two sign-offs still fails", () => {
  const r = run(commit({ message: `${signedOff}Signed-off-by: B Person <b.person@example.org>\n` }));
  assert.equal(r.failed, true, r.out);
});
