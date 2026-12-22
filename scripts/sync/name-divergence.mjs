#!/usr/bin/env node
// name-divergence.mjs: the lines on shared paths where this repository keeps its own product's name and upstream's
// same line names upstream's product. A merge from upstream keeps such a line as it is here, so they read the same
// as before; once upstream makes its line neutral, the next merge conflicts on it. This lists them, per file, so the
// list is recomputed from the trees rather than kept by hand.
//
//   node scripts/sync/name-divergence.mjs --upstream <ref> [--rev <ref>] [--json]
//
// The products' names come from .sync/brand-denylist.json (its "name" entries), and this repository's product is the
// pack brands/active.json names; every other brand in the list counts as upstream's. Shared paths are those of
// .sync/shared-paths.txt minus .sync/never-sync.txt (paths.mjs). Node built-ins only.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import { classify, validateLists } from "./paths.mjs";

const REPO = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);
const git = (args) =>
  execFileSync("git", ["-C", REPO, ...args], {
    maxBuffer: 1 << 28,
    stdio: ["ignore", "pipe", "ignore"],
  }).toString();
const showAt = (rev, p) => {
  try {
    return git(["show", `${rev}:${p}`]);
  } catch {
    return null;
  }
};

/** The "name" entries of the denylist, as { own: RegExp[], other: RegExp[] }, for the brand `own`. */
export const namePatterns = (denylist, own) => {
  const names = denylist.entries.filter((e) => e.category === "name");
  const re = (e) => new RegExp(e.pattern, `${e.flags.replace("g", "")}g`);
  return {
    own: names.filter((e) => e.brand === own).map(re),
    other: names.filter((e) => e.brand !== own).map(re),
  };
};

// One product's entry may match "Name" and another's "Name Keyring", so a name followed by the family's word is one.
const normalise = (line, patterns) =>
  patterns
    .reduce((s, r) => s.replace(r, "\u0000"), line)
    .replace(/\u0000[ _-]?keyring/gi, "\u0000");
const names = (line, patterns) =>
  patterns.some((r) => ((r.lastIndex = 0), r.test(line)));

/** The lines of `ours` that name our product while the same line in `upstream` names upstream's. */
export const divergentLines = (ours, upstream, { own, other }) => {
  const all = [...own, ...other];
  const theirs = new Set(
    upstream
      .split("\n")
      .filter((l) => names(l, other))
      .map((l) => normalise(l, all)),
  );
  return ours
    .split("\n")
    .map((line, i) => ({ line: i + 1, text: line }))
    .filter(({ text }) => names(text, own) && theirs.has(normalise(text, all)));
};

const main = () => {
  const { values } = parseArgs({
    options: {
      upstream: { type: "string" },
      rev: { type: "string" },
      json: { type: "boolean" },
    },
  });
  if (!values.upstream) {
    console.error(
      "usage: node scripts/sync/name-divergence.mjs --upstream <ref> [--rev <ref>] [--json]",
    );
    return 2;
  }
  const rev = values.rev ?? "HEAD";
  const files = git(["ls-tree", "-r", "--name-only", rev])
    .split("\n")
    .filter(Boolean);
  const lists = validateLists({
    sharedText: showAt(rev, ".sync/shared-paths.txt"),
    neverText: showAt(rev, ".sync/never-sync.txt"),
    files,
  });
  const own = JSON.parse(showAt(rev, "brands/active.json")).brand;
  const patterns = namePatterns(
    JSON.parse(showAt(rev, ".sync/brand-denylist.json")),
    own,
  );
  const report = [];
  const upstreamFiles = new Set(
    git(["ls-tree", "-r", "--name-only", values.upstream]).split("\n"),
  );
  // Only shared files both trees have, and only those whose text names our product.
  const named = new Set(
    git([
      "grep",
      "-l",
      "-I",
      "-i",
      "-E",
      patterns.own.map((r) => r.source).join("|"),
      rev,
    ])
      .split("\n")
      .map((l) => l.slice(rev.length + 1)),
  );
  for (const p of files.filter(
    (f) =>
      classify(f, lists) === "shared" && upstreamFiles.has(f) && named.has(f),
  )) {
    const ours = showAt(rev, p);
    const upstream = showAt(values.upstream, p);
    if (ours == null || upstream == null || ours.includes("\u0000")) continue;
    const lines = divergentLines(ours, upstream, patterns);
    if (lines.length) report.push({ path: p, lines: lines.map((l) => l.line) });
  }
  if (values.json) console.log(JSON.stringify(report, null, 1));
  else {
    for (const r of report) console.log(`${r.lines.length}\t${r.path}`);
    console.log(
      `${report.reduce((n, r) => n + r.lines.length, 0)} line(s) in ${report.length} file(s) keep this repository's name where ${values.upstream} names its own`,
    );
  }
  return 0;
};

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  process.exit(main());
