// node --test scripts/sync/name-divergence.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";

import { divergentLines, namePatterns } from "./name-divergence.mjs";

// Two made-up products, so the test names neither real one.
const DENYLIST = {
  entries: [
    {
      id: "a",
      brand: "alpha",
      category: "name",
      pattern: "alpha[ _-]?app",
      flags: "i",
    },
    {
      id: "a-host",
      brand: "alpha",
      category: "host",
      pattern: "alpha\\.example",
      flags: "i",
    },
    {
      id: "b",
      brand: "beta",
      category: "name",
      pattern: "beta[ _-]?app",
      flags: "i",
    },
  ],
};
const patterns = namePatterns(DENYLIST, "alpha");

test("a line naming our product, where upstream names its own on the same line, is listed", () => {
  const ours = "one\n// Alpha App reads this\nthree";
  const upstream = "one\n// Beta App reads this\nthree";
  assert.deepEqual(divergentLines(ours, upstream, patterns), [
    { line: 2, text: "// Alpha App reads this" },
  ]);
});

test("a name matched with or without the family word counts as the same name", () => {
  const short = namePatterns(
    {
      entries: [
        {
          id: "a",
          brand: "alpha",
          category: "name",
          pattern: "alpha",
          flags: "i",
        },
        ...DENYLIST.entries.slice(2),
      ],
    },
    "alpha",
  );
  assert.deepEqual(
    divergentLines(
      "Alpha Keyring reads this",
      "Beta App Keyring reads this",
      short,
    ).map((l) => l.line),
    [1],
  );
});

test("a line upstream made neutral, or does not have, is not listed", () => {
  assert.deepEqual(
    divergentLines(
      "// Alpha App reads this",
      "// The app reads this",
      patterns,
    ),
    [],
  );
  assert.deepEqual(
    divergentLines("// Alpha App reads this", "something else", patterns),
    [],
  );
});

test('only "name" entries count, and our own brand is told from upstream', () => {
  assert.equal(patterns.own.length, 1);
  assert.equal(patterns.other.length, 1);
  // control: with the brands swapped, the same pair is read from the other side.
  const swapped = namePatterns(DENYLIST, "beta");
  assert.deepEqual(
    divergentLines(
      "// Beta App reads this",
      "// Alpha App reads this",
      swapped,
    ).map((l) => l.line),
    [1],
  );
});
