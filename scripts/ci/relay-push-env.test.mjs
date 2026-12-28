// node --test scripts/ci/relay-push-env.test.mjs
// The store build's relay-native push switch (scripts/ci/relay-push-env.sh): off unless asked for by name, never
// beside the gateway path, refused on the wrong Firebase project; and what staging.yaml does with it.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const script = fileURLToPath(new URL("./relay-push-env.sh", import.meta.url));
const workflow = fs.readFileSync(new URL("../../.github/workflows/staging.yaml", import.meta.url), "utf8");

// where: "root" (the repository root) or "app" (app/ via ../scripts/ci/..., as staging.yaml runs it). The script is
// copied into a scratch tree at scripts/ci/ so that finding the repository root from its own location is tested too.
const run = (env, where = "root") => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "relay-push-env-"));
  fs.mkdirSync(path.join(root, "app/android/app"), { recursive: true });
  fs.mkdirSync(path.join(root, "scripts/ci"), { recursive: true });
  fs.copyFileSync(script, path.join(root, "scripts/ci/relay-push-env.sh"));
  fs.writeFileSync(
    path.join(root, "app/android/app/google-services.json"),
    JSON.stringify({ project_info: { project_id: "test-project" } }),
  );
  fs.writeFileSync(path.join(root, "app/.env"), "MEDIATOR_URL=x\n");
  const [cwd, file] =
    where === "app" ? [path.join(root, "app"), "../scripts/ci/relay-push-env.sh"] : [root, "scripts/ci/relay-push-env.sh"];
  const r = spawnSync("bash", [file, "android"], {
    cwd,
    env: { PATH: process.env.PATH, ...env },
    encoding: "utf8",
  });
  const dotenv = fs.readFileSync(path.join(root, "app/.env"), "utf8");
  fs.rmSync(root, { recursive: true, force: true });
  return { code: r.status, out: `${r.stdout}${r.stderr}`, dotenv };
};

for (const where of ["root", "app"]) {
  test(`run from ${where}: the flag is written to app/.env`, () => {
    const r = run({ PUSH_RELAY_NATIVE: "true", PUSH_FCM_PROJECT_ID: "test-project" }, where);
    assert.equal(r.code, 0, r.out);
    assert.equal(r.dotenv, "MEDIATOR_URL=x\nPUSH_RELAY_NATIVE=true\n");
  });
  test(`run from ${where}: the wrong Firebase project is refused`, () => {
    const r = run({ PUSH_RELAY_NATIVE: "true", PUSH_FCM_PROJECT_ID: "another-project" }, where);
    assert.equal(r.code, 1);
    assert.match(r.out, /'test-project'/);
  });
}

for (const value of [undefined, "", "false"]) {
  test(`PUSH_RELAY_NATIVE ${JSON.stringify(value)}: nothing is written`, () => {
    const r = run(value === undefined ? {} : { PUSH_RELAY_NATIVE: value });
    assert.equal(r.code, 0);
    assert.equal(r.dotenv, "MEDIATOR_URL=x\n");
  });
}

test("true on the relay's Firebase project: the flag is written", () => {
  const r = run({ PUSH_RELAY_NATIVE: "true", PUSH_FCM_PROJECT_ID: "test-project" });
  assert.equal(r.code, 0);
  assert.match(r.dotenv, /^PUSH_RELAY_NATIVE=true$/m);
});

test("a gateway URL wins: nothing is written", () => {
  const r = run({ PUSH_RELAY_NATIVE: "true", PUSH_GATEWAY_URL: "https://gw.example", PUSH_FCM_PROJECT_ID: "test-project" });
  assert.equal(r.code, 0);
  assert.doesNotMatch(r.dotenv, /PUSH_/);
});

for (const project of [undefined, "another-project"]) {
  test(`PUSH_FCM_PROJECT_ID ${project ?? "unset"}: the build is refused`, () => {
    const r = run({ PUSH_RELAY_NATIVE: "true", ...(project ? { PUSH_FCM_PROJECT_ID: project } : {}) });
    assert.equal(r.code, 1);
    assert.doesNotMatch(r.dotenv, /PUSH_/);
  });
}

test("a value that is not exactly true is refused, not guessed at", () => {
  assert.equal(run({ PUSH_RELAY_NATIVE: "TRUE", PUSH_FCM_PROJECT_ID: "test-project" }).code, 1);
});

test("staging.yaml runs it on both platforms and gives iOS the push entitlement only when a push path is on", () => {
  assert.match(workflow, /bash \.\.\/scripts\/ci\/relay-push-env\.sh android/);
  assert.match(workflow, /bash \.\.\/scripts\/ci\/relay-push-env\.sh ios/);
  assert.match(workflow, /if: \$\{\{ vars\.PUSH_GATEWAY_URL != '' \|\| vars\.PUSH_RELAY_NATIVE == 'true' \}\}/);
});
