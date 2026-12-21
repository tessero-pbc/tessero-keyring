// Pure logic for the approver key device test (driver.mjs, `yarn e2e:approver-key:devices`). No I/O here, so it can be
// unit tested without a phone: adb output parsing, uiautomator XML, the lab screen's log lines, logcat, and the
// per-step assertions.
export const PACKAGE = "network.tessero.openvti.keyring.approvertest";

/**
 * @typedef {{ serial: string, state: string, details: Record<string, string> }} AdbDevice
 * @typedef {{ serial: string, qemu: string, hardware: string, model: string, characteristics: string }} DeviceFacts
 * @typedef {{ text: string, resourceId: string, contentDesc: string, pkg: string, clickable: boolean,
 *   bounds: { x1: number, y1: number, x2: number, y2: number } | null }} UiNode
 * @typedef {{ time: string, name: string, text: string }} LogEntry  one line of the lab screen's log
 * @typedef {{ kind: "ok", text: string } | { kind: "failure", reason: string, nativeCode?: string }
 *   | { kind: "error", text: string }} Outcome
 * @typedef {"StrongBox" | "TEE" | "TEE-after-StrongBox-refused"} SealMode
 * @typedef {{ name: string, pass: boolean, detail: string }} Check
 * @typedef {{ id: string, title: string, mode: "unattended" | "attended", skipped?: string, checks: Check[],
 *   notes: string[], at?: string }} StepResult  one step's result (`at`: when it was produced, kept across merges)
 */

/**
 * The strings only the approver key lab build's JS bundle carries (the same three scripts/ci/check-no-approver-lab.sh
 * looks for). A default release APK has none of them, so it is refused before it is installed on a phone.
 */
export const LAB_MARKERS = ["APPROVER_KEY_LAB_BUILD", "Approver key lab screen", "ApproverKeyTestGateOpen"];

/** Whether this bundle (a string or a Buffer) carries every lab marker. */
export function bundleHasLab(bundle) {
  const buf = Buffer.isBuffer(bundle) ? bundle : Buffer.from(bundle);
  return LAB_MARKERS.every((m) => buf.includes(m));
}

export const LOG_TAGS = ["VRC:ApproverKey", "ReactNativeJS"];

export function parseAdbDevices(output) {
  const devices = [];
  for (const line of output.split(/\r?\n/)) {
    if (!line.trim() || line.startsWith("List of devices") || line.startsWith("*")) continue;
    const [serial, state, ...rest] = line.trim().split(/\s+/);
    if (!serial || !state) continue;
    const details = {};
    for (const part of rest) {
      const i = part.indexOf(":");
      if (i > 0) details[part.slice(0, i)] = part.slice(i + 1);
    }
    devices.push({ serial, state, details });
  }
  return devices;
}

/** Why this device is not an acceptable physical phone, or null if it is. */
export function emulatorReason(facts) {
  if (facts.serial.startsWith("emulator-")) return `serial ${facts.serial} is an emulator`;
  if (facts.qemu.trim() === "1") return "ro.kernel.qemu=1";
  if (/^(ranchu|goldfish|vbox86)/.test(facts.hardware.trim())) return `ro.hardware=${facts.hardware.trim()}`;
  if (/^(sdk_|Android SDK|google_sdk|Emulator)/i.test(facts.model.trim())) return `model ${facts.model.trim()}`;
  if (/emulator/.test(facts.characteristics)) return "ro.build.characteristics contains emulator";
  return null;
}

/** The one device to use, or a clear refusal. */
export function chooseDevice(devices, factsOf) {
  const online = devices.filter((d) => d.state === "device");
  const odd = devices.filter((d) => d.state !== "device");
  if (online.length === 0) {
    const hint = odd.length
      ? ` (${odd.map((d) => `${d.serial}: ${d.state}`).join(", ")}; unlock the phone and accept the USB debugging prompt)`
      : "";
    return {
      ok: false,
      message: `no device attached${hint}. Connect the phone with USB debugging on, then re-run.`,
    };
  }
  if (online.length > 1) {
    return {
      ok: false,
      message: `${online.length} devices attached (${online.map((d) => d.serial).join(", ")}); this test needs exactly one. Unplug the others or pass --serial.`,
    };
  }
  const reason = emulatorReason(factsOf(online[0].serial));
  if (reason) {
    return {
      ok: false,
      message: `${online[0].serial} is an emulator (${reason}). This test proves hardware claims and refuses emulators; attach a physical phone.`,
    };
  }
  return { ok: true, serial: online[0].serial };
}

const decode = (s) =>
  s
    .replace(/&#10;/g, "\n")
    .replace(/&#13;/g, "\r")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
export function parseUiNodes(xml) {
  const nodes = [];
  for (const m of xml.matchAll(/<node\b([^>]*?)\/?>/g)) {
    const attrs = {};
    for (const a of m[1].matchAll(/([\w-]+)="([^"]*)"/g)) attrs[a[1]] = decode(a[2]);
    const b = /\[(\d+),(\d+)\]\[(\d+),(\d+)\]/.exec(attrs.bounds ?? "");
    nodes.push({
      text: attrs.text ?? "",
      resourceId: attrs["resource-id"] ?? "",
      contentDesc: attrs["content-desc"] ?? "",
      pkg: attrs.package ?? "",
      clickable: attrs.clickable === "true",
      bounds: b ? { x1: +b[1], y1: +b[2], x2: +b[3], y2: +b[4] } : null,
    });
  }
  return nodes;
}

/** A node whose testID (resource-id or content-desc) ends with `key`, in `pkg` if given. */
export function findByTestId(nodes, key, pkg) {
  return nodes.find(
    (n) =>
      (!pkg || n.pkg === pkg) &&
      (n.resourceId === key ||
        n.resourceId.endsWith(`/${key}`) ||
        n.resourceId.endsWith(key) ||
        n.contentDesc.endsWith(key)),
  );
}

export function findByText(nodes, re, pkg) {
  return nodes.find((n) => (!pkg || n.pkg === pkg) && (re.test(n.text) || re.test(n.contentDesc)));
}

export const centre = (n) =>
  n.bounds
    ? {
        x: Math.round((n.bounds.x1 + n.bounds.x2) / 2),
        y: Math.round((n.bounds.y1 + n.bounds.y2) / 2),
      }
    : null;
/** The system biometric prompt (not the app): a system UI/auth node with a Cancel/Use PIN control or a biometric id. */
export function biometricPrompt(nodes) {
  const sys = nodes.filter((n) => n.pkg !== PACKAGE && /systemui|biometric|settings|auth/i.test(n.pkg + n.resourceId));
  const promptish = sys.filter(
    (n) =>
      /biometric|fingerprint|auth/i.test(n.resourceId) ||
      /fingerprint|touch the sensor|verify it'?s you|confirm/i.test(n.text + n.contentDesc),
  );
  const cancel = sys.find((n) => /^cancel$/i.test(n.text.trim()) || /button_negative|cancel/i.test(n.resourceId));
  const present = promptish.length > 0 && !!cancel;
  const offersDeviceCredential = sys.some(
    (n) => /^use (pin|pattern|password)/i.test(n.text.trim()) || /button_use_credential/i.test(n.resourceId),
  );
  return { present, cancel, offersDeviceCredential };
}

/** Entries from the screen's log text (newest first, as the screen shows them): `HH:MM:SS.mmm  Name: text`. */
export function parseScreenLog(screenText) {
  const entries = [];
  for (const line of screenText.split(/\r?\n/)) {
    const m = /^(\d\d:\d\d:\d\d\.\d{3})\s+(.*?): (.*)$/.exec(line.trim());
    if (m) entries.push({ time: m[1], name: m[2], text: m[3] });
  }
  return entries;
}

/** The text of the screen's log node(s): every node text that holds a timestamped line. */
export function screenLogText(nodes) {
  return nodes
    .filter((n) => n.pkg === PACKAGE && /\d\d:\d\d:\d\d\.\d{3}\s/.test(n.text))
    .map((n) => n.text)
    .join("\n");
}

/** Latest finished (not "started") entry for a button, or undefined while it is still running. */
export function resultOf(entries, name) {
  return entries.find((e) => e.name === name && e.text !== "started");
}

export function classify(text) {
  const f = /ApproverKeyFailure: (\w+)(?: \(native code (\w+)\))?/.exec(text);
  if (f) return { kind: "failure", reason: f[1], nativeCode: f[2] };
  if (/(^|: )error( \(code [^)]*\))?: /.test(text)) return { kind: "error", text };
  return { kind: "ok", text };
}

/** The first entry for this button that is a failure or an error, if any (such a line ends the wait at once). */
export function failureEntry(entries, name) {
  return entries.find((e) => e.name === name && e.text !== "started" && classify(e.text).kind !== "ok");
}

/**
 * One look at a press that waits for a result. Never waits for ever: a failure or error line ends it at once with that
 * line; no prompt (and no new line) within promptTimeoutMs ends it with "no prompt appeared"; totalTimeoutMs is the cap.
 */
export function decideWait(s) {
  const bad = failureEntry(s.entries, s.name);
  if (bad) return { kind: "failed", why: "log-failure", text: bad.text, entry: bad };
  const entry = resultOf(s.entries, s.name);
  if (entry && (!s.wantEntries || s.wantEntries(s.entries))) return { kind: "done", entry };
  if (s.elapsedMs >= s.totalTimeoutMs)
    return {
      kind: "failed",
      why: "timeout",
      text: `no result for ${s.name} within ${Math.round(s.totalTimeoutMs / 1000)}s`,
    };
  if (!s.promptNow && s.idleMs >= s.promptTimeoutMs)
    return {
      kind: "failed",
      why: "no-prompt",
      text: `no prompt appeared (nothing on screen or in the log for ${Math.round(s.promptTimeoutMs / 1000)}s after ${s.name})`,
    };
  return { kind: "continue" };
}

export function parseCapability(text) {
  const m = /approverKeysAvailable\(\) = (true|false); approverKeyCapability\(\) = (\w+); android API (\d+)/.exec(text);
  return m ? { available: m[1] === "true", capability: m[2], api: m[3] } : null;
}

export const parseEnrolled = (text) => /enrolled (did:key:\S+)/.exec(text)?.[1] ?? null;

export function parseSigned(text) {
  const m = /(?:(did:key:\S+): )?signed in (\d+) ms; signature (VERIFIES|DOES NOT VERIFY)/.exec(text);
  return m ? { did: m[1], ms: +m[2], verifies: m[3] === "VERIFIES" } : null;
}

/** From the "Sign twice quickly" pair of entries (first ..., second ...). */
export function parseSignedPair(entries) {
  const first = entries.find((e) => e.name === "Sign twice quickly" && e.text.startsWith("first "));
  const second = entries.find((e) => e.name === "Sign twice quickly" && e.text.startsWith("second "));
  return {
    first: first ? parseSigned(first.text) : null,
    second: second ? parseSigned(second.text) : null,
  };
}

/** The record line at the top of the screen: `did:key:... [state]` items, or none. */
export function parseRecords(screenText) {
  return [...screenText.matchAll(/(did:key:\S+?) \[(\w+)\]/g)].map((m) => ({
    did: m[1],
    state: m[2],
  }));
}

/** How the key was sealed, from `adb logcat -v time` lines for tag VRC:ApproverKey. Last enrolment wins. */
export function sealModeFromLogcat(logcat) {
  let mode = null;
  let refused = false;
  for (const line of logcat.split(/\r?\n/)) {
    if (/StrongBox refused the approver key/.test(line)) refused = true;
    const m = /Approver key sealed \((StrongBox|TEE)\)/.exec(line);
    if (m) {
      mode = m[1] === "StrongBox" ? "StrongBox" : refused ? "TEE-after-StrongBox-refused" : "TEE";
      refused = false;
    }
  }
  return mode;
}

export const logcatLines = (logcat, tag) => logcat.split(/\r?\n/).filter((l) => l.includes(`${tag}`));

export const hasStrongBoxFeature = (pmFeatures) => /android\.hardware\.strongbox_keystore/.test(pmFeatures);

// ---------- backup flags (L-A7) ----------
/**
 * The bracketed package-level flag lines of `dumpsys package`: `flags=[ ... ]` and `pkgFlags=[ ... ]`
 * at the start of a line. Android 17 prints an unrelated hex `flags=0x0` first, and permission lines
 * carry `granted=..., flags=[ ... ]` further in, so only a line that STARTS with the key counts.
 */
export const packageFlagLines = (dumpsysPackage) =>
  String(dumpsysPackage ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^(flags|pkgFlags)=\[/.test(l));

export const allowsBackup = (dumpsysPackage) =>
  packageFlagLines(dumpsysPackage).some((l) => /\bALLOW_BACKUP\b/.test(l));

/** L-A7 verdict: passes only when a readable bracketed flags line exists and none lists ALLOW_BACKUP. */
export function backupFlagVerdict(dumpsysPackage) {
  const lines = packageFlagLines(dumpsysPackage);
  if (lines.length === 0) return { pass: false, detail: "no readable flags line" };
  const bad = lines.some((l) => /\bALLOW_BACKUP\b/.test(l));
  return { pass: !bad, detail: lines.join(" | ") };
}
export const check = (name, pass, detail = "") => ({
  name,
  pass,
  detail,
});

/** A signature with no prompt is far faster than a finger touch; below this we call it a silent reuse. */
export const MIN_PROMPTED_SIGN_MS = 200;

export function assertFailure(name, text, reasons, nativeCode) {
  const o = classify(text);
  if (o.kind !== "failure") return check(name, false, `expected ApproverKeyFailure ${reasons.join("|")}, got: ${text}`);
  const okReason = reasons.includes(o.reason);
  const okCode = !nativeCode || o.nativeCode === nativeCode;
  return check(name, okReason && okCode, `got ${o.reason}${o.nativeCode ? ` (native ${o.nativeCode})` : ""}`);
}

/**
 * Times (as `MM-DD HH:MM:SS.mmm`, the phone's clock) of fingerprint successes in a `logcat -v threadtime` text between
 * `from` and `to` (same format, inclusive). Samsung's system log releases `LockoutResetMonitor:SendLockoutReset` on
 * every accepted fingerprint (never on Cancel or Back), so one inside a cancel step is a finger on the sensor.
 */
export function fingerSuccessesBetween(logcat, from, to) {
  const out = [];
  for (const line of logcat.split("\n")) {
    if (!line.includes("LockoutResetMonitor:SendLockoutReset")) continue;
    const m = /^(\d\d-\d\d \d\d:\d\d:\d\d\.\d{3})/.exec(line);
    if (m && m[1] >= from && m[1] <= to) out.push(m[1]);
  }
  return out;
}

/**
 * A cancel step must end as `cancelled`. A signature that completed during it means a finger touched the sensor while
 * the driver was cancelling (nothing else can open the key), which is the person's touch, not a failed cancel.
 */
export function assertCancelled(name, text) {
  if (parseSigned(text))
    return check(
      name,
      false,
      `finger touched during a cancel step: a signature completed (${text}). Hands off the sensor during cancels`,
    );
  return assertFailure(name, text, ["cancelled"]);
}

export function assertSigned(name, text, did) {
  const s = parseSigned(text);
  if (!s) return check(name, false, `not a signature line: ${text}`);
  if (!s.verifies) return check(name, false, "signature DOES NOT VERIFY");
  if (did && s.did && s.did !== did) return check(name, false, `signed by ${s.did}, expected ${did}`);
  return check(name, true, `verifies, ${s.ms} ms`);
}

export const assertPrompted = (name, text) => {
  const s = parseSigned(text);
  if (!s) return check(name, false, `not a signature line: ${text}`);
  return check(
    name,
    s.ms >= MIN_PROMPTED_SIGN_MS,
    `${s.ms} ms (a prompted signature takes at least ${MIN_PROMPTED_SIGN_MS} ms)`,
  );
};

export const stepPassed = (s) => !s.skipped && s.checks.length > 0 && s.checks.every((c) => c.pass);

export function renderReport(meta, steps, extra = []) {
  const out = ["# Approver key device test: results", ""];
  for (const [k, v] of Object.entries(meta)) out.push(`- ${k}: ${v}`);
  const timed = steps.some((s) => s.ranAt);
  out.push(
    "",
    timed ? "| Step | Mode | Result | Last run |" : "| Step | Mode | Result |",
    timed ? "|---|---|---|---|" : "|---|---|---|",
  );
  for (const s of steps) {
    const r = s.skipped ? `SKIPPED (${s.skipped})` : stepPassed(s) ? "PASS" : "FAIL";
    out.push(`| ${s.id} ${s.title} | ${s.mode} | ${r} |${timed ? ` ${s.ranAt ?? ""} |` : ""}`);
  }
  for (const s of steps) {
    out.push("", `## ${s.id} ${s.title}`, "");
    if (s.skipped) out.push(`Skipped: ${s.skipped}`);
    for (const c of s.checks) out.push(`- ${c.pass ? "PASS" : "FAIL"}: ${c.name}${c.detail ? `: ${c.detail}` : ""}`);
    for (const n of s.notes) out.push(`- note: ${n}`);
  }
  out.push(...extra);
  return `${out.join("\n")}\n`;
}

// ---------- re-running only what failed ----------
/** The walk's order; a merged report always lists steps in this order. */
export const STEP_ORDER = ["L-A1", "L-A2", "L-A8", "L-A3", "L-A4", "L-A7", "L-A5", "L-A6"];

/**
 * Read a report written by renderReport back into steps. Check lines keep their text whole (name and detail joined),
 * so rendering the result again gives the same lines. A table without a "Last run" column takes `fallbackRanAt`
 * (the report's own Date line when there is one).
 */
export function parseReport(md) {
  const meta = {};
  const lines = md.split(/\r?\n/);
  const result = new Map();
  const steps = [];
  let cur;
  let inExtra = false;
  for (const line of lines) {
    const m = /^- ([^:]+): (.*)$/.exec(line);
    if (!cur && !inExtra && m && !/^- (PASS|FAIL|note)$/.test(m[1])) {
      meta[m[1]] = m[2];
      continue;
    }
    const t = /^\| (L-A\d+) .*? \| (unattended|attended) \| (PASS|FAIL|SKIPPED[^|]*?) \|(?: ([^|]*?) \|)?\s*$/.exec(
      line,
    );
    if (t) {
      result.set(t[1], {
        mode: t[2],
        result: t[3],
        ranAt: t[4]?.trim() || undefined,
      });
      continue;
    }
    const h = /^## (L-A\d+) (.*)$/.exec(line);
    if (h) {
      inExtra = false;
      const row = result.get(h[1]);
      cur = {
        id: h[1],
        title: h[2],
        mode: row?.mode ?? "attended",
        checks: [],
        notes: [],
        ranAt: row?.ranAt ?? meta.Date,
      };
      const sk = /^SKIPPED \((.*)\)$/.exec(row?.result ?? "");
      if (sk) cur.skipped = sk[1];
      steps.push(cur);
      continue;
    }
    if (/^## /.test(line)) {
      cur = undefined;
      inExtra = true;
      continue;
    }
    if (!cur) continue;
    const c = /^- (PASS|FAIL): (.*)$/.exec(line);
    if (c) cur.checks.push({ name: c[2], pass: c[1] === "PASS", detail: "" });
    const n = /^- note: (.*)$/.exec(line);
    if (n) cur.notes.push(n[1]);
  }
  return { meta, steps };
}

/** Ids of steps whose latest result is a FAIL (a skipped or never-run step is not a failure). */
export const failedIds = (steps) =>
  STEP_ORDER.filter((id) => {
    const s = steps.find((x) => x.id === id);
    return !!s && !s.skipped && !stepPassed(s);
  });
/** Latest result per step: fresh results replace earlier ones; everything else keeps its own ranAt. Canonical order. */
export function mergeSteps(prev, fresh, ranAt) {
  const by = new Map(prev.map((s) => [s.id, s]));
  // A step that was skipped this time (e.g. L-A6 not confirmed) never replaces a result that was really run.
  for (const s of fresh) if (!(s.skipped && by.has(s.id))) by.set(s.id, { ...s, ranAt });
  const known = STEP_ORDER.filter((id) => by.has(id));
  const rest = [...by.keys()].filter((id) => !STEP_ORDER.includes(id));
  return [...known, ...rest].map((id) => by.get(id));
}

/** The exact command to re-run just these steps, or null when there is nothing to run. */
export function rerunCommand(ids, script = "yarn e2e:approver-key:devices", extra = []) {
  if (!ids.length) return null;
  return [script, "--only", ids.join(","), ...extra].join(" ");
}
