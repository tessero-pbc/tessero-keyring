// Attended device test for the approver key on a PHYSICAL Android phone, driven with adb and uiautomator (no Appium
// server: the approver key lab build has its own application ID and no onboarding). Run it with
//   yarn e2e:approver-key:devices [flags]      (e2e/README.md, "Approver key on a real Android phone")
// It needs the lab APK (scripts/approver-key-test/build-android.sh): a test build, never a store build. Checklist:
// docs/plans/approver-key-android-plan.md §8.3 (L-A1..L-A8). The pure parts are in logic.mjs and tested in
// logic.test.mjs; this file is the I/O around them.
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, closeSync, existsSync, mkdirSync, openSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  LOG_TAGS,
  PACKAGE,
  backupFlagVerdict,
  assertCancelled,
  fingerSuccessesBetween,
  assertFailure,
  assertPrompted,
  assertSigned,
  biometricPrompt,
  bundleHasLab,
  centre,
  check,
  classify,
  chooseDevice,
  decideWait,
  failedIds,
  mergeSteps,
  parseReport,
  rerunCommand,
  findByTestId,
  hasStrongBoxFeature,
  logcatLines,
  parseAdbDevices,
  parseCapability,
  parseEnrolled,
  parseRecords,
  parseScreenLog,
  parseSignedPair,
  parseUiNodes,
  renderReport,
  resultOf,
  screenLogText,
  sealModeFromLogcat,
} from "./logic.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));

const E2E = resolve(HERE, "..");
const ROOT = resolve(E2E, "..");

const ID = (k) => `ApproverKeyTest${k}`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const USAGE = `Approver key device test: a physical Android phone, adb and uiautomator. ATTENDED: it asks for fingers.

  yarn e2e:approver-key:devices [flags]

  --check                 prerequisites only (adb, the lab APK, one physical phone); exit 3 when no phone is attached
  --only L-A1,L-A2        run just these steps (L-A1..L-A8)       --skip L-A6      leave these steps out
  --failed                re-run only the steps the report shows as FAIL, merging the results into the report
  --lock-removal          L-A6 may remove the screen lock (it deletes all fingerprints)
  --no-lock-removal       never run L-A6 (the default is to ask)
  --report FILE           the results file (default e2e/artifacts/approver-key/results.md, or $APPROVER_KEY_REPORT)
  --apk FILE              the lab APK (default: $APPROVER_TEST_APK, $APPROVER_TEST_OUT/tessero-keyring-approver-test.apk,
                          then Gradle's release output; it must be the approver key lab build)
  --serial S              which phone, when several are attached (emulators are always refused)
  --no-install            use the build already on the phone
  --human-seconds N       how long to wait for each touch (default 120)
  --prompt-seconds N      fail a step with "no prompt appeared" after N seconds without a system prompt (default 30)
  --help                  this text

Keep the phone unlocked with the screen on, and run it from a terminal (Enter is read from stdin). Details and the
expected result per step: e2e/README.md, "Approver key on a real Android phone".
`;

export function parseArgs(argv) {
  const a = {
    check: false,
    skip: [],
    report: process.env.APPROVER_KEY_REPORT || join(E2E, "artifacts", "approver-key", "results.md"),
    humanSeconds: 120,
    promptSeconds: 30,
    install: true,
    lockRemoval: "ask",
    failed: false,
    reportGiven: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    const v = () => argv[++i] ?? "";
    if (k === "--check" || k === "--dry-run") a.check = true;
    else if (k === "--apk") a.apk = v();
    else if (k === "--serial") a.serial = v();
    else if (k === "--only") a.only = v().split(",");
    else if (k === "--skip") a.skip = v().split(",");
    else if (k === "--report") (a.report = v()), (a.reportGiven = true);
    else if (k === "--failed") a.failed = true;
    else if (k === "--human-seconds") a.humanSeconds = Number(v());
    else if (k === "--prompt-seconds") a.promptSeconds = Number(v());
    else if (k === "--no-install") a.install = false;
    else if (k === "--lock-removal") a.lockRemoval = "yes";
    else if (k === "--no-lock-removal") a.lockRemoval = "no";
    else if (k === "--help" || k === "-h") a.help = true;
    else throw new Error(`unknown argument ${k}`);
  }
  return a;
}

// ---------- process helpers ----------
function run(cmd, timeoutMs = 60_000) {
  const p = spawnSync(cmd[0], cmd.slice(1), {
    timeout: timeoutMs,
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
  });
  return {
    code: p.status ?? 1,
    out: p.stdout ?? "",
    err: (p.stderr ?? "") + (p.error ? String(p.error.message) : ""),
  };
}

let SERIAL = "";

const adb = (args, timeoutMs) => run(["adb", ...(SERIAL ? ["-s", SERIAL] : []), ...args], timeoutMs);

const sh = (cmd) => adb(["shell", cmd]).out.trim();
const sha256 = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");

/**
 * Where the lab APK is when --apk is not given: $APPROVER_TEST_APK, then the copy build-android.sh makes when
 * $APPROVER_TEST_OUT is set, then Gradle's own release output. The preflight then checks that the file really is the
 * approver key lab build, so a default release APK found at the last path is refused, not installed.
 */
function defaultApk() {
  const candidates = [
    process.env.APPROVER_TEST_APK,
    process.env.APPROVER_TEST_OUT && join(process.env.APPROVER_TEST_OUT, "tessero-keyring-approver-test.apk"),
    join(ROOT, "app", "android", "app", "build", "outputs", "apk", "release", "app-release.apk"),
  ];
  return candidates.find((f) => f && existsSync(f));
}

/** Whether the APK's JS bundle carries the lab (null: cannot tell, e.g. no `unzip`). */
function apkIsLabBuild(apk) {
  const p = spawnSync("unzip", ["-p", apk, "assets/index.android.bundle"], {
    maxBuffer: 512 * 1024 * 1024,
    timeout: 120_000,
  });
  if (p.error || p.status !== 0 || !p.stdout) return null;
  return bundleHasLab(p.stdout);
}

// ---------- preflight ----------
function facts(serial) {
  const prop = (p) => run(["adb", "-s", serial, "shell", "getprop", p]).out.trim();
  return {
    serial,
    qemu: prop("ro.kernel.qemu"),
    hardware: prop("ro.hardware"),
    model: prop("ro.product.model"),
    characteristics: prop("ro.build.characteristics"),
  };
}

function preflight(args) {
  const lines = [];
  const problems = [];
  const ok = (s) => lines.push(`  ok    ${s}`);
  const bad = (s) => {
    lines.push(`  FAIL  ${s}`);
    problems.push(s);
  };
  const major = Number(process.versions.node.split(".")[0]);
  if (major < 20) bad(`node ${process.versions.node}: the repo needs >=20.19.2`);
  else ok(`node ${process.versions.node}`);
  const v = run(["adb", "version"]);
  if (v.code !== 0) bad("adb not found on PATH");
  else ok(v.out.split("\n")[0]);
  const apk = args.apk ?? defaultApk();
  let apkSha;
  if (!apk || !existsSync(apk))
    bad(
      `APK not found (${apk ?? "no --apk, no $APPROVER_TEST_APK, no $APPROVER_TEST_OUT copy, no Gradle release output"}); build the approver key lab APK with scripts/approver-key-test/build-android.sh`,
    );
  else {
    const lab = apkIsLabBuild(apk);
    if (lab === false)
      bad(
        `${apk} is not the approver key lab build (its bundle has no lab): build it with scripts/approver-key-test/build-android.sh`,
      );
    else if (lab === null)
      lines.push("  note  could not read the APK's bundle (no unzip?): not checked that it is the lab build");
    else ok("APK carries the approver key lab (a test build)");
    apkSha = sha256(apk);
    ok(`APK ${apk} (${statSync(apk).size} bytes) sha256 ${apkSha}`);
    const side = `${apk}.sha256`;
    if (existsSync(side)) {
      const want = readFileSync(side, "utf8").trim().split(/\s+/)[0];
      if (want === apkSha) ok("APK hash matches its .sha256 file");
      else bad(`APK hash ${apkSha} does not match ${side} (${want})`);
    } else lines.push("  note  no .sha256 file next to the APK; hash recorded only");
  }
  let serial;
  let noDevice = false;
  if (v.code === 0) {
    const devices = parseAdbDevices(run(["adb", "devices", "-l"]).out).filter(
      (d) => !args.serial || d.serial === args.serial,
    );
    const chosen = chooseDevice(devices, facts);
    if (chosen.ok) {
      serial = chosen.serial;
      ok(`one physical device: ${serial} (${facts(serial).model})`);
    } else {
      lines.push(`  ${/no device attached/.test(chosen.message) ? "NONE " : "FAIL "} ${chosen.message}`);
      if (/no device attached/.test(chosen.message)) noDevice = true;
      else problems.push(chosen.message);
    }
  }
  return { lines, problems, serial, noDevice, apk, apkSha };
}

// ---------- uiautomator ----------
async function dump() {
  for (let i = 0; i < 4; i++) {
    const r = adb(["shell", "uiautomator", "dump", "/sdcard/akt-ui.xml"], 20_000);
    if (r.code === 0 && /dumped/i.test(r.out + r.err)) {
      const x = adb(["exec-out", "cat", "/sdcard/akt-ui.xml"], 20_000).out;
      if (x.includes("<hierarchy")) return parseUiNodes(x);
    }
    await sleep(500);
  }
  return [];
}

const tapXY = (x, y) => adb(["shell", "input", "tap", String(x), String(y)]);

async function tapId(key, timeoutMs = 15_000) {
  const end = Date.now() + timeoutMs;
  let swiped = false;
  while (Date.now() < end) {
    const n = findByTestId(await dump(), key, PACKAGE);
    const c = n && centre(n);
    if (c) {
      tapXY(c.x, c.y);
      return;
    }
    if (!swiped) {
      adb(["shell", "input", "swipe", "540", "1500", "540", "700", "300"]);
      swiped = true;
    }
    await sleep(700);
  }
  throw new Error(`control ${key} not found on screen within ${timeoutMs / 1000}s`);
}

async function readScreen() {
  const nodes = await dump();
  const text = screenLogText(nodes);
  return { nodes, entries: parseScreenLog(text), text };
}

const launch = () => adb(["shell", "monkey", "-p", PACKAGE, "-c", "android.intent.category.LAUNCHER", "1"]);

async function openLab(fresh) {
  if (fresh) adb(["shell", "am", "force-stop", PACKAGE]);
  launch();
  const end = Date.now() + 40_000;
  while (Date.now() < end) {
    const nodes = await dump();
    if (findByTestId(nodes, ID("Capability"), PACKAGE)) return;
    const open = findByTestId(nodes, "ApproverKeyTestGateOpen", PACKAGE);
    const c = open && centre(open);
    if (c) tapXY(c.x, c.y);
    await sleep(1200);
  }
  throw new Error(
    'the lab screen did not open (chooser "Open the approver key test" or the Capability button not found)',
  );
}

function hideKeyboard() {
  if (/mInputShown=true/.test(sh("dumpsys input_method | grep mInputShown"))) adb(["shell", "input", "keyevent", "4"]);
}

// ---------- terminal I/O ----------
function banner(lines) {
  const w = Math.max(...lines.map((l) => l.length)) + 4;
  process.stdout.write(`\x07\n${"=".repeat(w)}\n${lines.map((l) => `  ${l}`).join("\n")}\n${"=".repeat(w)}\n`);
}

function ask(prompt, seconds) {
  return new Promise((res) => {
    process.stdout.write(`${prompt} `);
    let done = false;
    const finish = (v) => {
      if (done) return;
      done = true;
      clearTimeout(t);
      process.stdin.pause();
      process.stdin.off("data", onData);
      res(v);
    };
    const onData = (d) => finish(d.toString().trim());
    const t = setTimeout(() => finish(null), seconds * 1000);
    process.stdin.resume();
    process.stdin.on("data", onData);
  });
}

let PROMPT_SEC = 30;

/** Counts every system prompt the driver has seen this run, so the person can be told which one this is. */
let promptTotal = 0;

/**
 * Tap a button and wait, every wait bounded, for its result line. A failure or error line ends the wait at once; if no
 * system prompt shows (and nothing new is logged) within PROMPT_SEC it fails with "no prompt appeared". The person is
 * told to touch the sensor only when the prompt is actually on screen, and which prompt it is.
 */
async function press(id, name, opts) {
  await waitNoPrompt(10);
  await tapId(ID("ClearLog"));
  await sleep(300);
  await tapId(ID(id));
  if (opts.attended) process.stdout.write(`  ... ${opts.attended[0]} (waiting for the prompt)\n`);
  const seen = { prompts: 0, offeredPin: false };
  let inPrompt = false;
  const start = Date.now();
  let lastActive = start;
  let lastCount = 0;
  while (true) {
    const { nodes, entries } = await readScreen();
    const p = biometricPrompt(nodes);
    if (p.present && !inPrompt) {
      seen.prompts++;
      promptTotal++;
      if (opts.attended) banner([`PROMPT ${promptTotal} is on the phone now (${name}).`, ...opts.attended]);
    }
    inPrompt = p.present;
    if (p.present) lastActive = Date.now();
    if (p.offersDeviceCredential) seen.offeredPin = true;
    if (entries.length !== lastCount) {
      lastCount = entries.length;
      lastActive = Date.now();
    }
    const d = decideWait({
      entries,
      name,
      promptNow: p.present,
      idleMs: Date.now() - lastActive,
      elapsedMs: Date.now() - start,
      promptTimeoutMs: PROMPT_SEC * 1000,
      totalTimeoutMs: opts.timeoutSec * 1000,
      wantEntries: opts.wantEntries,
    });
    if (d.kind === "done") return { entry: d.entry, entries, seen };
    if (d.kind === "failed")
      return {
        entry: d.entry,
        entries,
        seen,
        failed: { why: d.why, text: d.text },
      };
    await sleep(800);
  }
}

const needEntry = (r, what) => r.entry?.text ?? r.failed?.text ?? `(no result for ${what} before the timeout)`;

/**
 * Wait (bounded) until no system prompt is on screen. A prompt that has just been answered fades out for a moment;
 * the next step must not mistake that fading prompt for its own (L-A4 did, and tapped Cancel on the old one).
 */
async function waitNoPrompt(seconds) {
  const end = Date.now() + seconds * 1000;
  while (Date.now() < end) {
    if (!biometricPrompt(await dump()).present) return true;
    await sleep(400);
  }
  return false;
}

/** Wait for the system prompt to show, then dismiss it with Cancel / Back / Home (automated). */
async function waitPrompt(seconds) {
  const end = Date.now() + seconds * 1000;
  while (Date.now() < end) {
    const p = biometricPrompt(await dump());
    if (p.present) return p.cancel ?? null;
    await sleep(500);
  }
  return null;
}

// ---------- evidence (L-A4 diagnostics) ----------
/** Full, unfiltered logcat (all buffers) streamed to a file until stopped. */
function startFullLogcat(file) {
  const fd = openSync(file, "w");
  const p = spawn("adb", [...(SERIAL ? ["-s", SERIAL] : []), "logcat", "-b", "all", "-v", "threadtime"], {
    stdio: ["ignore", fd, "ignore"],
  });
  return {
    stop: () => {
      p.kill();
      closeSync(fd);
    },
  };
}

/** A uiautomator dump (XML) and a PNG screenshot, saved as `<dir>/<label>.xml|png`. */
async function snapshot(dir, label) {
  adb(["shell", "uiautomator", "dump", "/sdcard/akt-ev.xml"], 20_000);
  writeFileSync(join(dir, `${label}.xml`), adb(["exec-out", "cat", "/sdcard/akt-ev.xml"], 20_000).out);
  const png = spawnSync("adb", [...(SERIAL ? ["-s", SERIAL] : []), "exec-out", "screencap", "-p"], {
    stdio: ["ignore", "pipe", "ignore"],
    timeout: 20_000,
    maxBuffer: 64 * 1024 * 1024,
  });
  writeFileSync(join(dir, `${label}.png`), png.stdout ?? Buffer.alloc(0));
}

/** The phone's clock as logcat prints it (`MM-DD HH:MM:SS.mmm`). */
const deviceTime = (end = false) => sh(`date '+%m-%d %H:%M:%S.${end ? "999" : "000"}'`);

const appPid = () => sh(`pidof ${PACKAGE}`);

const logSince = () => adb(["logcat", "-d", "-v", "time"], 30_000).out;

const approverLogcat = (full) =>
  full
    .split("\n")
    .filter((l) => LOG_TAGS.some((t) => l.includes(t)))
    .join("\n");
async function stepA1(ctx) {
  const r = {
    id: "L-A1",
    title: "Capability",
    mode: "unattended",
    checks: [],
    notes: [],
  };
  await openLab(true);
  await tapId(ID("Delete"));
  await sleep(1500);
  const res = await press("Capability", "Capability", { timeoutSec: 20 });
  const text = needEntry(res, "Capability");
  const cap = parseCapability(text);
  r.notes.push(`screen: ${text}`);
  r.checks.push(check("capability line parsed", !!cap, cap ? "" : text));
  if (cap) {
    r.checks.push(
      check(
        "approverKeysAvailable() = true and capability = ready",
        cap.available && cap.capability === "ready",
        `${cap.available}; ${cap.capability}`,
      ),
    );
    if (!cap.available)
      r.notes.push(
        "Phone needs a screen lock and an enrolled Class 3 (strong) fingerprint: Settings > Security. noLock / noBiometric / noHardware explain which is missing.",
      );
  }
  r.notes.push(`StrongBox feature (pm list features): ${ctx.strongboxFeature ? "present" : "absent"}`);
  return r;
}

async function enrolStep(ctx, r, label) {
  const e = await press("Enrol", "Enrol a key", {
    timeoutSec: ctx.humanSec,
    attended: [
      `${label}: the enrol prompt ("Approver key test: keep a new key")`,
      "Touch the fingerprint sensor now.",
      'It should show Cancel and NO "Use PIN / pattern" button.',
    ],
  });
  const text = needEntry(e, "Enrol a key");
  const did = parseEnrolled(text);
  r.checks.push(check(`${label} enrol result`, !!did, did ?? text));
  if (e.seen.prompts)
    r.checks.push(
      check(
        `${label} prompt offers no PIN / pattern fallback`,
        !e.seen.offeredPin,
        e.seen.offeredPin ? "a Use PIN / pattern button was seen" : "none seen",
      ),
    );
  else
    r.notes.push(
      `${label}: automation did not see the system prompt (uiautomator cannot always see it); the PIN-fallback check is for your eyes`,
    );
  if (did) ctx.did = did;
  return !!did;
}

/**
 * Every step that needs a key gets one here, so any step runs alone (--only / --failed): use the key an earlier step of
 * this run enrolled, otherwise delete any leftover and enrol a fresh one (that costs one touch, announced as usual).
 * main() deletes whatever key is left when the run ends.
 */
async function ensureKey(ctx, r) {
  if (ctx.did) return true;
  await tapId(ID("Delete"));
  await sleep(1000);
  const ok = await enrolStep(ctx, r, "enrol (this step's own key)");
  if (!ok) r.notes.push("no key to test with: the enrol did not complete");
  return ok;
}

async function stepA2(ctx) {
  const r = {
    id: "L-A2",
    title: "Enrol, two prompts",
    mode: "attended",
    checks: [],
    notes: [],
  };
  adb(["logcat", "-c"]);
  await tapId(ID("Delete"));
  await sleep(1000);
  ctx.did = undefined;
  if (!(await enrolStep(ctx, r, "enrol"))) return r;
  const s = await press("Sign", "Sign a test message", {
    timeoutSec: ctx.humanSec,
    attended: ["The signature prompt (the one after enrol)", "Touch the fingerprint sensor again."],
  });
  const text = needEntry(s, "Sign a test message");
  r.checks.push(assertSigned("second prompt then signature verifies", text, ctx.did));
  r.checks.push(assertPrompted("signature needed a touch (not silent)", text));
  const full = logSince();
  ctx.logcatAll.push("--- L-A2 ---", approverLogcat(full));
  return r;
}

async function stepA8(ctx) {
  const r = {
    id: "L-A8",
    title: "StrongBox or TEE",
    mode: "unattended",
    checks: [],
    notes: [],
  };
  let mode = sealModeFromLogcat(ctx.logcatAll.join("\n"));
  if (!mode) mode = sealModeFromLogcat(approverLogcat(logSince()));
  if (!mode && (await ensureKey(ctx, r))) {
    // Run alone, nothing has enrolled yet: enrol now so the logcat has the seal line to read.
    mode = sealModeFromLogcat(approverLogcat(logSince()));
  }
  r.checks.push(
    check(
      "logcat shows how the key was sealed (VRC:ApproverKey)",
      !!mode,
      mode ?? 'no "Approver key sealed (...)" line found',
    ),
  );
  r.notes.push(
    `sealed with: ${mode ?? "unknown"}; phone advertises android.hardware.strongbox_keystore: ${ctx.strongboxFeature}`,
  );
  if (mode && ctx.strongboxFeature && mode !== "StrongBox")
    r.notes.push("FINDING: the phone has StrongBox but the key was sealed in the TEE");
  if (mode === "StrongBox" && !ctx.strongboxFeature) r.notes.push("FINDING: StrongBox seal without the feature flag");
  r.notes.push("Run this phone and a second phone without StrongBox (if you have one) to cover both outcomes.");
  return r;
}

async function stepA3(ctx) {
  const r = {
    id: "L-A3",
    title: "One prompt per use, no reuse",
    mode: "attended",
    checks: [],
    notes: [],
  };
  if (!(await ensureKey(ctx, r))) return r;
  for (let i = 1; i <= 3; i++) {
    const s = await press("Sign", "Sign a test message", {
      timeoutSec: ctx.humanSec,
      attended: [`SIGN ${i} of 3: touch the sensor at the prompt`],
    });
    const t = needEntry(s, "Sign");
    r.checks.push(assertSigned(`sign #${i} verifies`, t, ctx.did));
    r.checks.push(assertPrompted(`sign #${i} prompted`, t));
    if (s.failed || classify(t).kind !== "ok") {
      r.notes.push(`stopped at sign #${i}: ${t}`);
      return r;
    }
  }
  const q = await press("SignTwice", "Sign twice quickly", {
    timeoutSec: ctx.humanSec * 2,
    attended: [
      "SIGN TWICE QUICKLY: two prompts back to back.",
      "Touch the sensor at the first prompt, then AGAIN at the second one.",
      "A second signature with no prompt is a FAIL.",
    ],
    wantEntries: (e) => !!parseSignedPair(e).second,
  });
  const pair = parseSignedPair(q.entries);
  r.checks.push(check("first of the pair verifies", !!pair.first?.verifies, JSON.stringify(pair.first)));
  r.checks.push(check("second of the pair verifies", !!pair.second?.verifies, JSON.stringify(pair.second)));
  r.checks.push(
    check("second signature took a prompt (not under 200 ms)", (pair.second?.ms ?? 0) >= 200, `${pair.second?.ms} ms`),
  );
  return r;
}

async function stepA4(ctx) {
  const r = {
    id: "L-A4",
    title: "Cancel (Cancel button, Back, Home)",
    mode: "attended",
    checks: [],
    notes: [],
  };
  if (!(await ensureKey(ctx, r))) return r;
  // Evidence for whoever reads the result: every cancel way is photographed, dumped and logged in full.
  const dir = join(dirname(ctx.args.report), `${new Date().toISOString().replace(/[:.]/g, "")}-L-A4-evidence`);
  mkdirSync(dir, { recursive: true });
  try {
    chmodSync(dir, 0o2775);
  } catch {}
  adb(["logcat", "-c"]);
  const logcat = startFullLogcat(join(dir, "logcat-full.txt"));
  r.notes.push(`evidence folder (screenshots, UI dumps, full logcat): ${dir}`);
  const ways = [
    [
      "Cancel button",
      async (c0, snap) => {
        // Tap the button, then look: if the prompt is still there the tap landed on something that was not ready
        // (Samsung's prompt animates in), so re-read where the button is and tap again, up to 3 times.
        let node = c0;
        for (let i = 1; i <= 3; i++) {
          const p = node && centre(node);
          if (!p) return i > 1;
          r.notes.push(`Cancel button: tap ${i} at ${p.x},${p.y}; node ${JSON.stringify(node)}`);
          tapXY(p.x, p.y);
          await sleep(400);
          await snap(`tap${i}-400ms`);
          await sleep(2100);
          const now = biometricPrompt(await dump());
          if (!now.present) {
            if (i > 1) r.notes.push(`Cancel button needed ${i} taps`);
            return true;
          }
          node = now.cancel;
        }
        return true;
      },
    ],
    ["Back key", async () => (adb(["shell", "input", "keyevent", "4"]), true)],
    [
      "Home key",
      async () => {
        adb(["shell", "input", "keyevent", "3"]);
        await sleep(1500);
        launch();
        return true;
      },
    ],
  ];
  const windows = [];
  const pid0 = appPid();
  r.notes.push(`app pid before the cancels: ${pid0 || "(not running)"}`);
  for (const [way, act] of ways) {
    const tag = way.replace(/\s+/g, "-").toLowerCase();
    const snap = (l) => snapshot(dir, `${tag}-${l}`);
    // The previous prompt may still be fading out; wait for a clear screen so this way acts on its own prompt.
    await waitNoPrompt(10);
    banner([
      `CANCEL (${way}): HANDS OFF THE PHONE AND THE SENSOR for the next 45 seconds.`,
      "A prompt is about to appear. Do NOT touch the sensor: the driver cancels it itself.",
      "A touch makes a signature, which is not a cancel, and fails this step.",
    ]);
    await tapId(ID("ClearLog"));
    const t0 = deviceTime();
    await tapId(ID("Sign"));
    let cancel = await waitPrompt(15);
    if (cancel) {
      await sleep(900); // let the prompt settle, then take the button's position from a fresh look
      cancel = biometricPrompt(await dump()).cancel ?? cancel;
    }
    await snap("1-before");
    const startedAt = Date.now();
    let automated = false;
    if (cancel) automated = await act(cancel, snap).catch(() => false);
    else
      banner([
        `CANCEL (${way}): automation did not see the prompt.`,
        "Dismiss the prompt yourself the same way (Cancel / Back / Home).",
      ]);
    await snap("2-after");
    const end = Date.now() + (automated && cancel ? 30 : ctx.humanSec) * 1000;
    let text = "";
    let last = "";
    let afterSnap = false;
    while (Date.now() < end) {
      const { entries, text: screenText } = await readScreen();
      last = screenText;
      if (!afterSnap && Date.now() - startedAt > 3000) {
        afterSnap = true;
        await snap("3-after-3s");
      }
      const e = resultOf(entries, "Sign a test message");
      if (e) {
        text = e.text;
        break;
      }
      await sleep(800);
    }
    if (!afterSnap) await snap("3-after-3s");
    writeFileSync(join(dir, `${tag}-lab-screen-log.txt`), `${last}\n`);
    r.notes.push(`${way}: lab screen log lines: ${JSON.stringify(last.split("\n"))}`);
    const pid = appPid();
    r.notes.push(
      `${way}: app pid now ${pid || "(not running)"}${pid !== pid0 ? " (CHANGED: the app process died or restarted)" : ""}`,
    );
    windows.push({ way, text: text || "(no result)", from: t0, to: deviceTime(true) });
    if (!text && biometricPrompt(await dump()).present) {
      r.notes.push(`${way}: the prompt was still up after 30 s; sent Back to clear it`);
      adb(["shell", "input", "keyevent", "4"]);
    }
  }
  logcat.stop();
  await sleep(500);
  const fullLog = readFileSync(join(dir, "logcat-full.txt"), "utf8");
  for (const w of windows) {
    const touches = fingerSuccessesBetween(fullLog, w.from, w.to);
    r.notes.push(
      `${w.way}: window ${w.from} .. ${w.to}; fingerprint successes in the system log: ${touches.length ? touches.join(", ") : "none"}`,
    );
    const name = `cancel via ${w.way} gives cancelled`;
    const c = assertCancelled(name, w.text);
    if (!c.pass && touches.length && !/finger touched/.test(c.detail))
      c.detail = `finger touched during a cancel step: the system log shows a fingerprint accepted at ${touches.join(", ")}; result was: ${w.text}. Hands off the sensor during cancels`;
    r.checks.push(c);
  }
  // The same log cut down to the app and the biometric services, for reading first.
  const pidNow = appPid();
  const fullText = fullLog;
  writeFileSync(
    join(dir, "logcat-app-and-biometric.txt"),
    fullText
      .split("\n")
      .filter(
        (l) =>
          (pidNow && l.includes(`(${pidNow})`)) ||
          /BiometricPrompt|BiometricService|BiometricManager|Fingerprint|ApproverKey|ReactNativeJS|StrongBox|keystore|AndroidRuntime|FATAL|am_(kill|crash|proc_died)|Process .* has died/i.test(
            l,
          ),
      )
      .join("\n"),
  );
  const s = await press("Sign", "Sign a test message", {
    timeoutSec: ctx.humanSec,
    attended: ["KEY STILL USABLE? Touch the sensor to sign once more."],
  });
  r.checks.push(assertSigned("key still signs after the cancels", needEntry(s, "Sign"), ctx.did));
  return r;
}

async function stepA7(ctx) {
  const r = {
    id: "L-A7",
    title: "Uninstall, no backup",
    mode: "unattended",
    checks: [],
    notes: [],
  };
  if (!(await ensureKey(ctx, r))) return r;
  const did = ctx.did;
  const pkg = sh(`dumpsys package ${PACKAGE} | grep -E '^ *(flags|pkgFlags)='`);
  const bf = backupFlagVerdict(pkg);
  r.checks.push(check("package flags do not list ALLOW_BACKUP", bf.pass, bf.detail));
  r.notes.push(`bmgr backupnow: ${sh(`bmgr backupnow ${PACKAGE} 2>&1 | head -3`).replace(/\s+/g, " ")}`);
  const un = adb(["uninstall", PACKAGE]);
  r.checks.push(check("adb uninstall", /Success/.test(un.out), un.out.trim() || un.err.trim()));
  if (!ctx.args.apk) throw new Error("internal: apk path missing");
  const inst = adb(["install", "-r", ctx.args.apk], 180_000);
  r.checks.push(check("adb install again", /Success/.test(inst.out), inst.out.trim() || inst.err.trim()));
  await openLab(true);
  const { text, nodes } = await readScreen();
  const recs = parseRecords(nodes.map((n) => n.text).join("\n"));
  r.checks.push(
    check("records say none after reinstall", recs.length === 0, recs.length ? JSON.stringify(recs) : "none"),
  );
  void text;
  const input = findByTestId(await dump(), ID("Did"), PACKAGE);
  const c = input && centre(input);
  if (!c) {
    r.checks.push(check("DID text box found", false, "not on screen"));
    return r;
  }
  tapXY(c.x, c.y);
  await sleep(500);
  adb(["shell", "input", "text", did]);
  await sleep(500);
  hideKeyboard();
  await sleep(500);
  const u = await press("StillUsable", "Is the key still usable?", {
    timeoutSec: 30,
  });
  r.checks.push(
    assertFailure("old DID reads lost (NOT_FOUND) after reinstall", needEntry(u, "StillUsable"), ["lost"], "NOT_FOUND"),
  );
  r.notes.push("Device-to-device transfer to a second phone is not covered by this driver.");
  await openLab(true);
  ctx.did = undefined; // the reinstall removed the key
  return r;
}

async function attendedLoss(ctx, id, title, instruction, expectAny) {
  const r = { id, title, mode: "attended", checks: [], notes: [] };
  await tapId(ID("Delete"));
  await sleep(1000);
  if (!(await enrolStep(ctx, r, "enrol"))) return r;
  const s = await press("Sign", "Sign a test message", {
    timeoutSec: ctx.humanSec,
    attended: ["Touch the sensor to sign once (the key works before the change)."],
  });
  r.checks.push(assertSigned("key works before the change", needEntry(s, "Sign"), ctx.did));
  banner([`${id}: YOUR TURN ON THE PHONE`, ...instruction, "Then come back here and press Enter."]);
  const a = await ask(`[${id}] press Enter when done (waits ${ctx.humanSec * 5}s)`, ctx.humanSec * 5);
  if (a === null) {
    r.checks.push(check("human step finished in time", false, "timed out waiting for Enter"));
    return r;
  }
  await openLab(false);
  const u = await press("StillUsable", "Is the key still usable?", {
    timeoutSec: 45,
    attended: ["If a fingerprint prompt appears now, that is a FAIL signal; Cancel it."],
  });
  const t = needEntry(u, "StillUsable");
  r.checks.push(assertFailure(`key now reads ${expectAny.join(" or ")}`, t, expectAny));
  r.checks.push(
    check(
      "no fingerprint prompt was needed to learn that",
      u.seen.prompts === 0,
      `${u.seen.prompts} prompt(s) seen by automation`,
    ),
  );
  await tapId(ID("Delete"));
  ctx.did = undefined;
  return r;
}
const stepA5 = (ctx) =>
  attendedLoss(
    ctx,
    "L-A5",
    "Biometric change ends the key",
    ["Settings > Security > Fingerprints: ADD a second fingerprint.", "Do not remove the first one yet."],
    ["lost"],
  );
const stepA6 = (ctx) =>
  attendedLoss(
    ctx,
    "L-A6",
    "Screen lock removed",
    [
      "Settings > Security > Screen lock > None (Android DELETES all your fingerprints).",
      "Then set a PIN again and enrol a fingerprint again.",
    ],
    ["lost"],
  );
// ---------- main ----------
async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    process.stdout.write(USAGE);
    return;
  }
  let prevMd;
  if (existsSync(args.report)) prevMd = parseReport(readFileSync(args.report, "utf8"));
  if (args.failed) {
    if (!prevMd) {
      process.stdout.write(`--failed: no earlier report at ${args.report}; run the walk (or --only STEP) first.\n`);
      process.exit(2);
    }
    const ids = failedIds(prevMd.steps);
    if (!ids.length) {
      process.stdout.write(`--failed: nothing to run; no step is FAILED in ${args.report}.\n`);
      process.exit(0);
    }
    args.only = args.only ? args.only.filter((i) => ids.includes(i)) : ids;
    process.stdout.write(`--failed: re-running ${args.only.join(", ")}\n`);
  }
  const pre = preflight(args);
  process.stdout.write(`Approver key device test: prerequisites\n${pre.lines.join("\n")}\n`);
  if (pre.problems.length) {
    process.stdout.write(`\nNot ready: ${pre.problems.length} problem(s) above.\n`);
    process.exit(1);
  }
  if (pre.noDevice || !pre.serial) {
    process.stdout.write(
      "\nNO DEVICE ATTACHED: prerequisites are fine, but there is no phone to test. Plug it in (USB debugging on) and re-run.\n",
    );
    process.exit(args.check ? 3 : 2);
  }
  if (args.check) {
    process.stdout.write("\nCheck passed: tools, APK and one physical phone are ready.\n");
    return;
  }
  SERIAL = pre.serial;
  PROMPT_SEC = args.promptSeconds;
  args.apk = pre.apk;
  const f = facts(SERIAL);
  const ctx = {
    args,
    logcatAll: [],
    humanSec: args.humanSeconds,
    strongboxFeature: hasStrongBoxFeature(sh("pm list features")),
    model: f.model,
    android: `${sh("getprop ro.build.version.release")} (API ${sh("getprop ro.build.version.sdk")})`,
  };
  const started = new Date();
  if (
    /mDreamingLockscreen=true|isStatusBarKeyguard=true|mShowingLockscreen=true/.test(
      sh('dumpsys window | grep -E "mDreamingLockscreen|isStatusBarKeyguard|mShowingLockscreen"'),
    )
  ) {
    banner(["The phone looks locked. Unlock it and leave the screen on."]);
  }
  adb(["shell", "svc", "power", "stayon", "usb"]);
  adb(["shell", "input", "keyevent", "224"]);
  if (args.install) {
    process.stdout.write(`Installing ${pre.apk}\n`);
    const inst = adb(["install", "-r", pre.apk], 180_000);
    if (!/Success/.test(inst.out)) {
      process.stdout.write(`install failed: ${inst.out}${inst.err}\n`);
      process.exit(1);
    }
  }
  adb(["logcat", "-c"]);
  const wanted = (id) => (!args.only || args.only.includes(id)) && !args.skip.includes(id);
  const plan = [
    ["L-A1", stepA1],
    ["L-A2", stepA2],
    ["L-A8", stepA8],
    ["L-A3", stepA3],
    ["L-A4", stepA4],
    ["L-A7", stepA7],
    ["L-A5", stepA5],
    ["L-A6", stepA6],
  ];
  const results = [];
  for (const [id, fn] of plan) {
    if (!wanted(id)) continue;
    if (id === "L-A6" && args.lockRemoval !== "yes") {
      let go = args.lockRemoval === "no" ? "n" : null;
      if (go === null) {
        banner([
          "L-A6 removes your screen lock, which makes Android DELETE ALL FINGERPRINTS on the phone.",
          "You would have to enrol them again. Type yes to run it, or just press Enter to skip.",
        ]);
        go = await ask("[L-A6] run it? (yes / Enter to skip)", 60);
      }
      if (go?.toLowerCase() !== "yes") {
        results.push({
          id,
          title: "Screen lock removed",
          mode: "attended",
          skipped: "not confirmed (use --lock-removal to run it unasked)",
          checks: [],
          notes: [],
        });
        continue;
      }
    }
    process.stdout.write(`\n>>> ${id}\n`);
    let res;
    try {
      // Each step finds the lab on screen itself, so --only L-A2 works from a cold start.
      if (id !== "L-A1" && id !== "L-A8" && id !== "L-A7") await openLab(false);
      res = await fn(ctx);
    } catch (e) {
      res = {
        id,
        title: id,
        mode: "unattended",
        checks: [check("step ran without a driver error", false, String(e))],
        notes: [],
      };
    }
    for (const c of res.checks)
      process.stdout.write(`    ${c.pass ? "PASS" : "FAIL"}  ${c.name}${c.detail ? ` (${c.detail})` : ""}\n`);
    if (res.skipped) process.stdout.write(`    SKIPPED ${res.skipped}\n`);
    results.push(res);
  }
  if (ctx.did) {
    // Leave the phone as found: delete the key a step enrolled for itself.
    await openLab(false).catch(() => undefined);
    await tapId(ID("Delete")).catch(() => undefined);
    ctx.did = undefined;
  }
  const full = logSince();
  const approver = approverLogcat(full);
  const partial = !!args.only || args.skip.length > 0;
  const stamp = started.toISOString();
  const logPath = args.report.replace(/\.md$/, partial ? `-logcat-${stamp.replace(/[:.]/g, "")}.txt` : "-logcat.txt");
  mkdirSync(dirname(args.report), { recursive: true });
  writeFileSync(logPath, `${approver}\n`);
  const mode = sealModeFromLogcat(ctx.logcatAll.join("\n") + approver);
  const apkSize = statSync(pre.apk).size;
  const merged = mergeSteps(prevMd && (partial || args.failed) ? prevMd.steps : [], results, stamp);
  const md = renderReport(
    {
      Date: started.toISOString(),
      Phone: `${ctx.model} (${SERIAL}), Android ${ctx.android}`,
      "Key sealed with": mode ?? prevMd?.meta["Key sealed with"] ?? "unknown",
      "Phone advertises StrongBox feature": String(ctx.strongboxFeature),
      APK: `${pre.apk} (${apkSize} bytes)`,
      "APK SHA-256": pre.apkSha ?? "",
      "Logcat (VRC:ApproverKey, ReactNativeJS)": logPath,
    },
    merged,
    [
      "",
      "## Logcat excerpt (VRC:ApproverKey)",
      "",
      "```",
      ...logcatLines(approver, "VRC:ApproverKey").slice(-60),
      "```",
    ],
  );
  writeFileSync(args.report, md);
  const failed = failedIds(merged);
  const extra = [];
  if (args.reportGiven) extra.push("--report", args.report);
  if (args.serial) extra.push("--serial", args.serial);
  if (args.apk && !args.install) extra.push("--no-install");
  const cmd = rerunCommand(failed, "yarn e2e:approver-key:devices", extra);
  const ranFailed = results.filter((s) => !s.skipped && !(s.checks.length && s.checks.every((c) => c.pass)));
  process.stdout.write(
    `\nReport: ${args.report}\nLogcat: ${logPath}\n${
      cmd
        ? `FAILED (latest result per step): ${failed.join(", ")}\nRe-run only these (copy and paste):\n  ${cmd}\n  (or: yarn e2e:approver-key:devices --failed)\n`
        : "Nothing left to run: no step is FAILED in the report.\n"
    }`,
  );
  process.exit(ranFailed.length ? 1 : 0);
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((e) => {
    process.stderr.write(`${e instanceof Error ? e.stack : e}\n`);
    process.exit(1);
  });
}
