// node --test e2e/approver-key/driver.test.mjs: the driver's arguments and defaults, and that the committed code names
// no personal path. It never touches adb or a phone (the driver runs main() only when started directly).
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { USAGE, parseArgs } from "./driver.mjs";

const here = dirname(fileURLToPath(import.meta.url));

test("defaults: asks about the lock removal, bounded waits, report inside the e2e artifacts folder", () => {
  const a = parseArgs([]);
  assert.equal(a.lockRemoval, "ask");
  assert.equal(a.install, true);
  assert.equal(a.check, false);
  assert.equal(a.failed, false);
  assert.equal(a.humanSeconds, 120);
  assert.equal(a.promptSeconds, 30);
  assert.deepEqual(a.skip, []);
  assert.equal(a.only, undefined);
  assert.equal(a.reportGiven, false);
  if (!process.env.APPROVER_KEY_REPORT) assert.match(a.report, /e2e[\\/]artifacts[\\/]approver-key[\\/]results\.md$/);
});

test("every flag is read", () => {
  const a = parseArgs([
    "--check",
    "--only",
    "L-A1,L-A4",
    "--skip",
    "L-A6",
    "--failed",
    "--no-lock-removal",
    "--serial",
    "R5CN",
    "--apk",
    "x.apk",
    "--no-install",
    "--human-seconds",
    "30",
    "--prompt-seconds",
    "10",
    "--report",
    "r.md",
  ]);
  assert.deepEqual(
    { ...a },
    {
      check: true,
      only: ["L-A1", "L-A4"],
      skip: ["L-A6"],
      failed: true,
      lockRemoval: "no",
      serial: "R5CN",
      apk: "x.apk",
      install: false,
      humanSeconds: 30,
      promptSeconds: 10,
      report: "r.md",
      reportGiven: true,
    },
  );
  assert.equal(parseArgs(["--lock-removal"]).lockRemoval, "yes");
  assert.equal(parseArgs(["--help"]).help, true);
});

test("an unknown flag is refused, not ignored", () => {
  assert.throws(() => parseArgs(["--olny", "L-A1"]), /unknown argument --olny/);
});

test("the help text names every flag the parser reads", () => {
  for (const flag of [
    "--check",
    "--only",
    "--skip",
    "--failed",
    "--lock-removal",
    "--no-lock-removal",
    "--report",
    "--apk",
    "--serial",
    "--no-install",
    "--human-seconds",
    "--prompt-seconds",
    "--help",
  ]) {
    assert.ok(USAGE.includes(flag), flag);
  }
});

test("no personal path in the committed device test or its build script", () => {
  const files = [
    ...readdirSync(here)
      .filter((f) => /\.(mjs|md)$/.test(f))
      .map((f) => join(here, f)),
    join(here, "..", "..", "scripts", "approver-key-test", "build-android.sh"),
  ].filter((f) => !f.endsWith("driver.test.mjs"));
  assert.ok(files.length >= 4);
  for (const f of files) {
    const text = readFileSync(f, "utf8");
    assert.doesNotMatch(text, /\/var\/tmp\/|\/srv\/dev|\/home\/[a-z]|scratch\/|local\/android-approver/, f);
  }
});

test("every test ID the driver taps or reads exists in the lab build's screens", () => {
  const labDir = join(here, "..", "..", "app", "src", "approver-key-lab");
  const app = readdirSync(labDir)
    .filter((f) => f.endsWith(".tsx"))
    .map((f) => readFileSync(join(labDir, f), "utf8"))
    .join("\n");
  // The screen builds its button ids as `ApproverKeyTest${id}`, from the table of [label, id, handler] rows.
  const known = new Set([...app.matchAll(/testIdWithKey\('([A-Za-z]+)'\)/g)].map((m) => m[1]));
  for (const m of app.matchAll(/\['[^']+', '([A-Za-z]+)', \w+\]/g)) known.add(`ApproverKeyTest${m[1]}`);
  const driver = readFileSync(join(here, "driver.mjs"), "utf8");
  const named = new Set([
    ...[...driver.matchAll(/\bID\("([A-Za-z]+)"\)/g)].map((m) => `ApproverKeyTest${m[1]}`),
    ...[...driver.matchAll(/\bpress\("([A-Za-z]+)"/g)].map((m) => `ApproverKeyTest${m[1]}`),
    ...[...driver.matchAll(/"(ApproverKeyTest[A-Za-z]+)"/g)].map((m) => m[1]),
  ]);
  assert.ok(named.size >= 8, `found only ${[...named].join(", ")}`);
  for (const id of named) assert.ok(known.has(id), `${id} is not a test ID in app/src/approver-key-lab`);
});
