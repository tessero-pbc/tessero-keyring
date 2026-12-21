// node --test e2e/approver-key/logic.test.mjs (node:test and node:assert only: no install, no phone)
import { describe, test } from "node:test";

import { expect } from "./expect.mjs";
import {
  LAB_MARKERS,
  PACKAGE,
  bundleHasLab,
  allowsBackup,
  backupFlagVerdict,
  packageFlagLines,
  assertCancelled,
  assertFailure,
  assertPrompted,
  assertSigned,
  biometricPrompt,
  centre,
  chooseDevice,
  classify,
  decideWait,
  failureEntry,
  fingerSuccessesBetween,
  emulatorReason,
  findByTestId,
  parseAdbDevices,
  parseCapability,
  parseEnrolled,
  parseRecords,
  parseScreenLog,
  parseSigned,
  parseSignedPair,
  parseUiNodes,
  renderReport,
  failedIds,
  mergeSteps,
  parseReport,
  rerunCommand,
  resultOf,
  screenLogText,
  sealModeFromLogcat,
  stepPassed,
} from "./logic.mjs";
const phone = {
  serial: "R5CN70Q6PDP",
  qemu: "0",
  hardware: "qcom",
  model: "SM-G986U1",
  characteristics: "default",
};
describe("devices", () => {
  test("parses adb devices -l", () => {
    const d = parseAdbDevices(
      "List of devices attached\nR5CN70Q6PDP   device usb:3-1 product:y2quew model:SM_G986U1\nemulator-5554 offline\n\n",
    );
    expect(d).toHaveLength(2);
    expect(d[0]).toMatchObject({
      serial: "R5CN70Q6PDP",
      state: "device",
      details: { model: "SM_G986U1" },
    });
    expect(d[1].state).toBe("offline");
  });
  test("daemon start noise is ignored", () => {
    expect(
      parseAdbDevices(
        "* daemon not running; starting now at tcp:5037\n* daemon started successfully\nList of devices attached\n",
      ),
    ).toEqual([]);
  });
  test("no device is a clear message", () => {
    const r = chooseDevice([], () => phone);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.message).toContain("no device attached");
  });
  test("unauthorized is explained", () => {
    const r = chooseDevice(parseAdbDevices("List of devices attached\nabc unauthorized\n"), () => phone);
    expect(!r.ok && r.message).toContain("unauthorized");
  });
  test("two devices refused", () => {
    const r = chooseDevice(parseAdbDevices("List of devices attached\na device\nb device\n"), () => phone);
    expect(!r.ok && r.message).toContain("exactly one");
  });
  test("emulators refused", () => {
    expect(emulatorReason({ ...phone, serial: "emulator-5554" })).toContain("emulator");
    expect(emulatorReason({ ...phone, hardware: "ranchu" })).toContain("ranchu");
    expect(emulatorReason({ ...phone, qemu: "1" })).toContain("qemu");
    expect(emulatorReason({ ...phone, model: "sdk_gphone64_x86_64" })).toContain("sdk_gphone");
    const r = chooseDevice(parseAdbDevices("List of devices attached\nemulator-5554 device\n"), (s) => ({
      ...phone,
      serial: s,
    }));
    expect(!r.ok && r.message).toContain("refuses emulators");
  });
  test("a physical phone is accepted", () => {
    expect(emulatorReason(phone)).toBeNull();
    expect(chooseDevice(parseAdbDevices("List of devices attached\nR5CN70Q6PDP device\n"), () => phone)).toEqual({
      ok: true,
      serial: "R5CN70Q6PDP",
    });
  });
});
const xml = `<?xml version='1.0'?><hierarchy>
<node text="" resource-id="com.x:id/ApproverKeyTestCapability" package="${PACKAGE}" clickable="true" bounds="[100,200][300,260]" />
<node text="09:01:02.003  Capability: approverKeysAvailable() = true; approverKeyCapability() = ready; android API 33&#10;09:01:01.000  Capability: started" resource-id="" package="${PACKAGE}" bounds="[0,0][10,10]" />
<node text="Cancel" resource-id="com.android.systemui:id/button_negative" package="com.android.systemui" bounds="[0,1000][200,1100]" />
<node text="Touch the fingerprint sensor" resource-id="com.android.systemui:id/biometric_prompt_title" package="com.android.systemui" bounds="[0,0][1,1]" />
</hierarchy>`;
describe("ui", () => {
  const nodes = parseUiNodes(xml);
  test("finds by test id and centre", () => {
    const n = findByTestId(nodes, "ApproverKeyTestCapability", PACKAGE);
    expect(n && centre(n)).toEqual({ x: 200, y: 230 });
    expect(findByTestId(nodes, "Nope")).toBeUndefined();
  });
  test("decodes the log text with newlines", () => {
    expect(parseScreenLog(screenLogText(nodes))).toHaveLength(2);
  });
  test("detects the system prompt and not the app", () => {
    const p = biometricPrompt(nodes);
    expect(p.present).toBe(true);
    expect(p.cancel && centre(p.cancel)).toEqual({ x: 100, y: 1050 });
    expect(p.offersDeviceCredential).toBe(false);
    expect(biometricPrompt(nodes.filter((n) => n.pkg === PACKAGE)).present).toBe(false);
  });
  test("flags a device-credential button", () => {
    const withPin = parseUiNodes(
      `<node text="Use PIN" resource-id="com.android.systemui:id/button_use_credential" package="com.android.systemui" bounds="[0,0][1,1]" />`,
    );
    expect(biometricPrompt(withPin).offersDeviceCredential).toBe(true);
  });
});
describe("screen log", () => {
  const log = [
    "09:05:10.100  Sign twice quickly: second signed in 1200 ms; signature VERIFIES against the did:key; second prompt began 5 ms or less after the first signature",
    "09:05:08.000  Sign twice quickly: first signed in 900 ms; signature VERIFIES against the did:key",
    "09:05:00.000  Enrol a key: enrolled did:key:z6MkAbc (Android: that was the seal prompt; the next signature is the second)",
    "09:04:59.000  Enrol a key: started",
    "09:04:00.000  Sign a test message: ApproverKeyFailure: cancelled",
    "09:03:00.000  Is the key still usable?: did:key:z6MkAbc: ApproverKeyFailure: lost (native code NOT_FOUND)",
  ].join("\n");
  const entries = parseScreenLog(log);
  test("parses entries", () => expect(entries).toHaveLength(6));
  test("resultOf ignores started", () => {
    expect(resultOf(entries, "Enrol a key")?.text).toStartWith("enrolled");
    expect(resultOf(parseScreenLog("09:04:59.000  Enrol a key: started"), "Enrol a key")).toBeUndefined();
  });
  test("classify", () => {
    expect(classify("ApproverKeyFailure: cancelled")).toEqual({
      kind: "failure",
      reason: "cancelled",
      nativeCode: undefined,
    });
    expect(classify("did:key:z: ApproverKeyFailure: lost (native code NOT_FOUND)")).toMatchObject({
      reason: "lost",
      nativeCode: "NOT_FOUND",
    });
    expect(classify("error (code E_X): Error: boom").kind).toBe("error");
    expect(classify("error: Error: no enrolled test key").kind).toBe("error");
    expect(classify("enrolled did:key:z").kind).toBe("ok");
  });
  test("capability", () => {
    expect(parseCapability("approverKeysAvailable() = true; approverKeyCapability() = ready; android API 33")).toEqual({
      available: true,
      capability: "ready",
      api: "33",
    });
    expect(
      parseCapability("approverKeysAvailable() = false; approverKeyCapability() = noLock; android API 34")?.capability,
    ).toBe("noLock");
    expect(parseCapability("garbage")).toBeNull();
  });
  test("enrolled and signed", () => {
    expect(parseEnrolled(resultOf(entries, "Enrol a key").text)).toBe("did:key:z6MkAbc");
    expect(parseSigned("did:key:z6Mk: signed in 850 ms; signature VERIFIES against the did:key")).toEqual({
      did: "did:key:z6Mk",
      ms: 850,
      verifies: true,
    });
    expect(parseSigned("signed in 5 ms; signature DOES NOT VERIFY against the did:key")?.verifies).toBe(false);
    const pair = parseSignedPair(entries);
    expect(pair.first?.ms).toBe(900);
    expect(pair.second?.ms).toBe(1200);
  });
  test("records", () => {
    expect(parseRecords("Records: did:key:z6MkAbc [enrolled]")).toEqual([
      { did: "did:key:z6MkAbc", state: "enrolled" },
    ]);
    expect(parseRecords("Records: none")).toEqual([]);
  });
});
describe("assertions", () => {
  test("failure checks", () => {
    expect(assertFailure("c", "ApproverKeyFailure: cancelled", ["cancelled"]).pass).toBe(true);
    expect(assertFailure("c", "ApproverKeyFailure: lost (native code NOT_FOUND)", ["lost"], "NOT_FOUND").pass).toBe(
      true,
    );
    expect(assertFailure("c", "ApproverKeyFailure: lost (native code X)", ["lost"], "NOT_FOUND").pass).toBe(false);
    expect(assertFailure("c", "signed in 5 ms", ["lost"]).pass).toBe(false);
  });
  test("signature checks", () => {
    expect(
      assertSigned("s", "did:key:z1: signed in 900 ms; signature VERIFIES against the did:key", "did:key:z1").pass,
    ).toBe(true);
    expect(
      assertSigned("s", "did:key:z2: signed in 900 ms; signature VERIFIES against the did:key", "did:key:z1").pass,
    ).toBe(false);
    expect(assertSigned("s", "signed in 9 ms; signature DOES NOT VERIFY against the did:key").pass).toBe(false);
  });
  test("a signature with no prompt is too fast", () => {
    expect(assertPrompted("p", "signed in 40 ms; signature VERIFIES against the did:key").pass).toBe(false);
    expect(assertPrompted("p", "signed in 1400 ms; signature VERIFIES against the did:key").pass).toBe(true);
  });
});
describe("logcat", () => {
  test("StrongBox, TEE, and fallback", () => {
    expect(sealModeFromLogcat("12-19 09:00:00.1 I/VRC:ApproverKey( 1): Approver key sealed (StrongBox)")).toBe(
      "StrongBox",
    );
    expect(sealModeFromLogcat("I/VRC:ApproverKey( 1): Approver key sealed (TEE)")).toBe("TEE");
    expect(
      sealModeFromLogcat(
        "I/VRC:ApproverKey( 1): StrongBox refused the approver key, using the TEE\nI/VRC:ApproverKey( 1): Approver key sealed (TEE)",
      ),
    ).toBe("TEE-after-StrongBox-refused");
    expect(sealModeFromLogcat("nothing")).toBeNull();
  });
  describe("backup flag", () => {
    const a13 = "    flags=[ DEBUGGABLE HAS_CODE ALLOW_CLEAR_USER_DATA ]\n    pkgFlags=[ DEBUGGABLE HAS_CODE ALLOW_CLEAR_USER_DATA ]";
    const a17 = [
      "    flags=0x0",
      "    flags=[ HAS_CODE ALLOW_CLEAR_USER_DATA ]",
      "    pkgFlags=[ HAS_CODE ALLOW_CLEAR_USER_DATA ]",
      "        android.permission.CAMERA: granted=false, flags=[ USER_SENSITIVE_WHEN_GRANTED ]",
    ].join("\n");
    test("Android 13 style passes", () => {
      expect(allowsBackup(a13)).toBe(false);
      expect(backupFlagVerdict(a13).pass).toBe(true);
    });
    test("Android 17 style with the hex line first still reads the bracketed lines", () => {
      const v = backupFlagVerdict(a17);
      expect(v.pass).toBe(true);
      expect(packageFlagLines(a17)).toHaveLength(2);
      expect(v.detail).toContain("pkgFlags=[ HAS_CODE");
      expect(v.detail).not.toContain("0x0");
    });
    test("ALLOW_BACKUP in flags fails", () => {
      expect(allowsBackup("flags=[ HAS_CODE ALLOW_BACKUP ]")).toBe(true);
      expect(backupFlagVerdict("flags=[ HAS_CODE ALLOW_BACKUP ]").pass).toBe(false);
    });
    test("ALLOW_BACKUP in pkgFlags only fails", () => {
      const d = "    flags=0x0\n    flags=[ HAS_CODE ]\n    pkgFlags=[ HAS_CODE ALLOW_BACKUP ]";
      expect(allowsBackup(d)).toBe(true);
      expect(backupFlagVerdict(d).pass).toBe(false);
    });
    test("no flags at all is not a pass", () => {
      const v = backupFlagVerdict("");
      expect(v.pass).toBe(false);
      expect(v.detail).toBe("no readable flags line");
      expect(backupFlagVerdict(undefined).pass).toBe(false);
    });
    test("hex-only flags is not a pass", () => {
      const v = backupFlagVerdict("    flags=0x0");
      expect(v.pass).toBe(false);
      expect(v.detail).toBe("no readable flags line");
    });
    test("permission-line flags are ignored", () => {
      const d = "    flags=[ HAS_CODE ]\n        android.permission.X: granted=true, flags=[ ALLOW_BACKUP ]";
      expect(backupFlagVerdict(d).pass).toBe(true);
    });
  });
});
describe("report", () => {
  test("renders pass, fail and skipped", () => {
    const steps = [
      {
        id: "L-A1",
        title: "Capability",
        mode: "unattended",
        checks: [{ name: "ready", pass: true, detail: "" }],
        notes: [],
      },
      {
        id: "L-A5",
        title: "Biometric change",
        mode: "attended",
        checks: [{ name: "lost", pass: false, detail: "got x" }],
        notes: ["n"],
      },
      {
        id: "L-A6",
        title: "Lock",
        mode: "attended",
        skipped: "--skip L-A6",
        checks: [],
        notes: [],
      },
    ];
    expect(stepPassed(steps[0])).toBe(true);
    expect(stepPassed(steps[2])).toBe(false);
    const r = renderReport({ Phone: "SM-G986U1" }, steps);
    expect(r).toContain("| L-A1 Capability | unattended | PASS |");
    expect(r).toContain("| L-A5 Biometric change | attended | FAIL |");
    expect(r).toContain("SKIPPED (--skip L-A6)");
    expect(r).toContain("- Phone: SM-G986U1");
  });
});
describe("decideWait (a wait never hangs)", () => {
  const e = (name, text) => ({ time: "00:00:00.000", name, text });
  const base = {
    name: "Sign a test message",
    promptNow: false,
    idleMs: 0,
    elapsedMs: 0,
    promptTimeoutMs: 30_000,
    totalTimeoutMs: 120_000,
  };
  test("keeps waiting while a prompt is up, even past the idle limit", () => {
    expect(
      decideWait({ ...base, entries: [e(base.name, "started")], promptNow: true, idleMs: 99_000, elapsedMs: 50_000 })
        .kind,
    ).toBe("continue");
  });
  test("a failure line ends the wait at once with that line", () => {
    const d = decideWait({ ...base, entries: [e(base.name, "ApproverKeyFailure: held")] });
    expect(d).toMatchObject({ kind: "failed", why: "log-failure", text: "ApproverKeyFailure: held" });
  });
  test("an error line ends the wait at once", () => {
    const d = decideWait({ ...base, entries: [e(base.name, "error (code E_X): boom")] });
    expect(d).toMatchObject({ kind: "failed", why: "log-failure" });
  });
  test("a failure in the first of a pair ends the pair wait", () => {
    const n = "Sign twice quickly";
    const d = decideWait({
      ...base,
      name: n,
      entries: [e(n, "first ApproverKeyFailure: held")],
      wantEntries: () => false,
    });
    expect(d.kind).toBe("failed");
  });
  test("a result ends it", () => {
    const d = decideWait({ ...base, entries: [e(base.name, "signed in 900 ms; signature VERIFIES")] });
    expect(d.kind).toBe("done");
  });
  test("a result that is not yet the wanted one keeps waiting", () => {
    const n = "Sign twice quickly";
    const d = decideWait({
      ...base,
      name: n,
      entries: [e(n, "first signed in 900 ms; signature VERIFIES")],
      wantEntries: () => false,
    });
    expect(d.kind).toBe("continue");
  });
  test("no prompt and nothing logged for the idle limit fails with no prompt appeared", () => {
    const d = decideWait({ ...base, entries: [e(base.name, "started")], idleMs: 30_000, elapsedMs: 31_000 });
    expect(d).toMatchObject({ kind: "failed", why: "no-prompt" });
    expect(d.text).toContain("no prompt appeared");
  });
  test("the total cap ends it even with a prompt up", () => {
    const d = decideWait({ ...base, entries: [], promptNow: true, elapsedMs: 120_000 });
    expect(d).toMatchObject({ kind: "failed", why: "timeout" });
  });
  test("failureEntry ignores other buttons and started lines", () => {
    expect(
      failureEntry([e("Enrol a key", "ApproverKeyFailure: held"), e(base.name, "started")], base.name),
    ).toBeUndefined();
  });
});
describe("re-running only what failed", () => {
  const step = (id, pass, extra = {}) => ({
    id,
    title: `T ${id}`,
    mode: "attended",
    checks: [{ name: `c ${id}: with colon`, pass, detail: "d" }],
    notes: ["n1"],
    ...extra,
  });
  const old = [
    step("L-A1", true, { ranAt: "t1" }),
    step("L-A4", false, { ranAt: "t1" }),
    step("L-A6", true, { ranAt: "t1" }),
  ];
  test("report round-trips and keeps each step's time", () => {
    const md = renderReport({ Date: "t1", Phone: "p" }, old);
    const back = parseReport(md);
    expect(back.meta.Phone).toBe("p");
    expect(back.steps.map((s) => [s.id, stepPassed(s), s.ranAt])).toEqual([
      ["L-A1", true, "t1"],
      ["L-A4", false, "t1"],
      ["L-A6", true, "t1"],
    ]);
    expect(renderReport({ Date: "t1", Phone: "p" }, back.steps)).toBe(md);
  });
  test("an old three-column report is read, with the Date as the time", () => {
    const md = renderReport({ Date: "2026-12-19T17:41:50.204Z" }, [step("L-A1", true), step("L-A4", false)]);
    const back = parseReport(md);
    expect(failedIds(back.steps)).toEqual(["L-A4"]);
    expect(back.steps[0].ranAt).toBe("2026-12-19T17:41:50.204Z");
  });
  test("failedIds ignores passes, skipped and unknown steps", () => {
    expect(
      failedIds([step("L-A3", false), step("L-A1", true), step("L-A6", false, { skipped: "not confirmed" })]),
    ).toEqual(["L-A3"]);
    expect(failedIds([])).toEqual([]);
  });
  test("merge keeps earlier passes and takes the latest result per step, in walk order", () => {
    const m = mergeSteps(old, [step("L-A4", true)], "t2");
    expect(m.map((s) => [s.id, stepPassed(s), s.ranAt])).toEqual([
      ["L-A1", true, "t1"],
      ["L-A4", true, "t2"],
      ["L-A6", true, "t1"],
    ]);
    expect(failedIds(m)).toEqual([]);
  });
  test("merge adds a step never run before in walk order, and a skip never hides a real result", () => {
    const m = mergeSteps(old, [step("L-A2", true), step("L-A6", true, { skipped: "x", checks: [] })], "t2");
    expect(m.map((s) => s.id)).toEqual(["L-A1", "L-A2", "L-A4", "L-A6"]);
    expect(m[3].ranAt).toBe("t1");
  });
  test("rerunCommand lists the failed steps, or nothing", () => {
    expect(rerunCommand(["L-A4"])).toBe("yarn e2e:approver-key:devices --only L-A4");
    expect(rerunCommand(["L-A3", "L-A4"], "run.sh", ["--report", "r.md"])).toBe(
      "run.sh --only L-A3,L-A4 --report r.md",
    );
    expect(rerunCommand([])).toBeNull();
  });
});
describe("assertCancelled", () => {
  test("cancelled passes", () => {
    expect(assertCancelled("c", "ApproverKeyFailure: cancelled").pass).toBe(true);
  });
  test("a completed signature is reported as a finger touch, not a generic fail", () => {
    const c = assertCancelled("c", "did:key:z6Mk1: signed in 3019 ms; signature VERIFIES against the did:key");
    expect(c.pass).toBe(false);
    expect(c.detail).toContain("finger touched during a cancel step");
  });
  test("no result and other failures still fail plainly", () => {
    const n = assertCancelled("c", "(no result)");
    expect(n.pass).toBe(false);
    expect(n.detail).not.toContain("finger touched");
    expect(assertCancelled("c", "ApproverKeyFailure: lost").pass).toBe(false);
  });
});
describe("fingerSuccessesBetween", () => {
  const log = [
    "12-19 10:03:24.480  1234  3796 I power_partial_wake_state: [REL,2,LockoutResetMonitor:SendLockoutReset:android]",
    "12-19 10:03:36.693  1234  5012 I power_partial_wake_state: [REL,3,LockoutResetMonitor:SendLockoutReset:android]",
    "12-19 10:04:29.968  1234  5009 I sysui_multi_action: [757,803,799,key_back_press,802,1]",
  ].join("\n");
  test("finds the success inside the window only", () => {
    expect(fingerSuccessesBetween(log, "12-19 10:03:30.000", "12-19 10:04:10.000")).toEqual(["12-19 10:03:36.693"]);
  });
  test("a Back press is not a fingerprint", () => {
    expect(fingerSuccessesBetween(log, "12-19 10:04:20.000", "12-19 10:04:40.000")).toEqual([]);
  });
});

describe("bundleHasLab (a default release APK is refused before it is installed)", () => {
  const lab = LAB_MARKERS.join(" ... ");
  test("a bundle with every marker is the lab build", () => {
    expect(bundleHasLab(lab)).toBe(true);
    expect(bundleHasLab(Buffer.from(`\u0000\u0001${lab}\u0002`))).toBe(true);
  });
  test("a bundle with some or none of the markers is not", () => {
    expect(bundleHasLab("var a = 1;")).toBe(false);
    expect(bundleHasLab(LAB_MARKERS.slice(1).join(" "))).toBe(false);
    expect(bundleHasLab(Buffer.alloc(0))).toBe(false);
  });
});
