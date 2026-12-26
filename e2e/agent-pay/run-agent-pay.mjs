/**
 * Agent payments, end to end on an iOS simulator against the pay-lab (e2e/agent-pay/lab): the member's phone
 * adds itself as an approval device at the community and approves a payment the "website" started, which the
 * community then pays once on the simulated rail. Every case is recorded (simctl recordVideo) and the videos are
 * the results.
 *
 *   PLATFORM=ios IOS_DEVICE_NAME="iPhone 17 AgentPay" node agent-pay/run-agent-pay.mjs
 *
 * AP_CASES (comma list, in order; default all): switch, setup, enrol, approve, relaunchpay, decline, expired, deeplink, notmember,
 *   badlink, remove
 *   setup     fresh install → onboarding → "Agent payments (test)" on → relaunch → link the member's agent (by
 *             address, granted by the lab) → "I was invited" → identity → the lab invites it → Join → member;
 *             then the lab puts the persona in the paying group (setup itself is recorded as setup.mp4)
 *   enrol     community → Payments → Add this phone → K3a → Face ID → K4a        (Flow A, US-2/17/18/20)
 *   approve   website pay → step-up link → paste in the app → K5a (five details) → Approve → Face ID → K6;
 *             website "I approved it — continue" → paid; Check → "Paid."          (Flow B, US-3/4/14/22)
 *   decline   website pay → paste → K5a → Decline → K7, nothing paid               (US-5)
 *   expired   a code whose _exp has passed → K8a, nothing sent                       (US-6, B2x)
 *   deeplink  the code opened from outside the app (simctl openurl) → refused, nothing sent; the same code then
 *             pasted still works                                                     (B0x, US-38)
 *   notmember a code naming a community this phone is not in → K8c                  (US-8, B2m)
 *   badlink   "Paste a payment link" with something that is not one → B0e
 *   remove    community → Payments → Remove this phone → C2 → removed (C3)        (Flow C, US-13)
 *
 * Lab: LAB_ADMIN (default ../agent-pay/lab/lab-admin.mjs with STACK) mints payments and plays the website.
 * Videos and screenshots: E2E_RUN_DIR (default /tmp/agent-pay-<time>).
 */
import "../lib/cli-guard.js";
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync, appendFileSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { createSession, ensureAppium, stopAppium, screenshot, sleep, scrollToTestId, waitForTestId, byTestId, existsTestId, tapTestId, simTarget, dumpSource } from "../lib/driver.js";
import { iosCaps, androidCaps, APP_ID } from "../lib/config.js";
import { startIosLogCapture, stopIosLogCapture, pasteLinkFromHome, completeOnboarding, ensureDeveloperToggle, openDeveloperScreen, returnToContacts, unlockIfLocked, dismissTourIfPresent, openMyVta, restartApp, handleBiometricConfirmIfPresent, pasteLinkOnScanScreen } from "../lib/flows.js";
import { createLinkPage } from "../lib/pages/link.js";
import { printSuccess, printFailure } from "../lib/banner.js";

const here = path.dirname(fileURLToPath(import.meta.url));
// The active brand's pack (brands/active.json): its link scheme and app name, so this script names no product.
const REPO_ROOT = path.resolve(here, "../..");
// Read only when an override is missing, so APP_SCHEME and APP_NAME work without a brands/ folder.
const brandPack = () => JSON.parse(readFileSync(path.join(REPO_ROOT, "brands", JSON.parse(readFileSync(path.join(REPO_ROOT, "brands", "active.json"), "utf8")).brand, "brand.json"), "utf8"));
const APP_SCHEME = process.env.APP_SCHEME || brandPack().links.urlScheme;
const APP_NAME = process.env.APP_NAME || brandPack().identity.appName;
const reEscape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const LAB_ADMIN = process.env.LAB_ADMIN || path.join(here, "lab", "lab-admin.mjs");
const ENROL_MANAGER = process.env.ENROL_MANAGER || path.resolve(here, "../../scripts/openvtc/local-vti-stack/enrol-manager.sh");
const RUN_DIR = process.env.E2E_RUN_DIR || `/tmp/agent-pay-${new Date().toISOString().replace(/[:.]/g, "-")}`;
const CASES = (process.env.AP_CASES || "switch,setup,enrol,approve,relaunchpay,decline,expired,deeplink,notmember,badlink,remove").split(",").map((s) => s.trim()).filter(Boolean);
const P = "com.ariesbifold:id/";
const PLATFORM = process.env.PLATFORM || "ios";
const IOS = PLATFORM === "ios";
const ANDROID_SERIAL = process.env.ANDROID_SERIAL || "emulator-5560";
mkdirSync(RUN_DIR, { recursive: true });
process.env.E2E_RUN_DIR = RUN_DIR;

const results = [];
const note = (line) => { console.log(line); appendFileSync(path.join(RUN_DIR, "steps.log"), `${new Date().toISOString()} ${line}\n`); };

// ---------------------------------------------------------------- lab ----
function lab(...args) {
  const out = execFileSync("node", [LAB_ADMIN, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], env: process.env });
  const vars = Object.fromEntries([...out.matchAll(/^([A-Z_]+)=(.*)$/gm)].map((m) => [m[1], m[2]]));
  return { out, ...vars };
}

// ------------------------------------------------------------ recording ----
let recorder;
function startRecording(name) {
  const file = path.join(RUN_DIR, `${name}.mp4`);
  if (!IOS) {
    // The emulator records on the host (its console's screenrecord), with no 3-minute cap.
    const webm = file.replace(/\.mp4$/, ".webm");
    execFileSync("adb", ["-s", ANDROID_SERIAL, "emu", "screenrecord", "start", "--time-limit", "900", webm]);
    recorder = { android: true, file: webm };
    return sleep(1200);
  }
  recorder = spawn("xcrun", ["simctl", "io", udid, "recordVideo", "--codec", "h264", "--force", file], { stdio: ["ignore", "ignore", "pipe"] });
  recorder.file = file;
  return sleep(1200);
}
async function stopRecording() {
  if (!recorder) return;
  const r = recorder; recorder = undefined;
  if (r.android) {
    try { execFileSync("adb", ["-s", ANDROID_SERIAL, "emu", "screenrecord", "stop"]); } catch { /* already stopped */ }
    await sleep(2000);
    note(`[rec] ${path.basename(r.file)}`);
    return;
  }
  r.kill("SIGINT");
  await new Promise((res) => { r.once("exit", res); setTimeout(res, 8000); });
  note(`[rec] ${path.basename(r.file)}`);
}

// --------------------------------------------------------------- screen ----
let driver, udid;
let switchOn = false;
const textOf = async (key) => ((await byTestId(driver, key).getAttribute(IOS ? "label" : "text").catch(() => "")) || "").trim();
async function waitText(key, re, timeout = 30000) {
  const until = Date.now() + timeout;
  let said = "";
  while (Date.now() < until) {
    if (await existsTestId(driver, key, 1500)) {
      said = await textOf(key);
      if (!re || re.test(said)) return said;
    }
    await sleep(500);
  }
  throw new Error(`${key} never said ${re} (last: "${said}")`);
}
async function pageSays(re, timeout = 20000) {
  const until = Date.now() + timeout;
  while (Date.now() < until) {
    if (re.test(await driver.getPageSource().catch(() => ""))) return true;
    await sleep(700);
  }
  return false;
}
async function faceId(match = true) {
  // The system prompt comes up a moment after the tap; a match answers it.
  await sleep(1200);
  await driver.execute("mobile: sendBiometricMatch", { type: "faceId", match });
  note(`[bio] Face ID ${match ? "match" : "no match"} sent`);
}
async function relaunch() {
  await driver.terminateApp(APP_ID).catch(() => undefined);
  await driver.activateApp(APP_ID);
  await waitForTestId(driver, "EnterPIN", 45000).catch(() => undefined);
  await unlockIfLocked(driver);
  await waitForTestId(driver, "Contacts", 120000);
}

/**
 * Onboarding as this build has it: the "Before you start" notice (Accept, after its text is scrolled to
 * the end) comes before the steps lib/flows.js completeOnboarding knows, so it is answered first.
 */
async function onboard() {
  for (let i = 0; i < 20; i++) {
    // A screen that shows GetStarted for a moment while the app starts: a tap that misses it is tried again.
    if (await existsTestId(driver, "GetStarted", 1500)) { await tapTestId(driver, "GetStarted", 5000).catch(() => undefined); continue; }
    if (await existsTestId(driver, "Accept", 1500)) {
      for (let k = 0; k < 4; k++) {
        await driver.execute("mobile: swipe", { direction: "up", elementId: await byTestId(driver, "NoticeScroll").elementId }).catch(() => undefined);
      }
      await tapTestId(driver, "Accept", 10000);
      note("[onboard] Before you start → I understand and agree");
      break;
    }
    if (await existsTestId(driver, "EnterPIN", 1000) || (await existsTestId(driver, "Contacts", 1000))) break;
    await sleep(1000);
  }
  await completeOnboarding(driver, { firstName: "Riverside", lastName: "Member" });
}

/**
 * Flow E's switch, read and set by its own switch element: lib/flows.js reads the row's value, which this build's
 * iOS row does not expose ("not readable, left as is" left it off). Returns the state it read and the state after.
 */
async function setPaymentsSwitch() {
  if (!IOS) {
    // Android exposes the switch's state: lib/flows.js reads it and taps only when it is off.
    await ensureDeveloperToggle(driver, "ToggleEnableAgentPayments", "Agent payments (test)");
    note('[E1] "Agent payments (test)" on (read and set by its state)');
    return;
  }
  await openDeveloperScreen(driver);
  let row = await scrollToTestId(driver, "ToggleEnableAgentPayments", 10);
  if (!row) throw new Error('the Developer screen has no "Agent payments (test)" switch');
  // Bring it clear of the tab bar before touching it.
  const { width, height } = await driver.getWindowRect();
  let r = await driver.getElementRect(await row.elementId);
  if (r.y + r.height > height * 0.7) {
    await driver.action("pointer").move({ x: Math.floor(width / 2), y: Math.floor(height * 0.65) }).down().pause(100)
      .move({ x: Math.floor(width / 2), y: Math.floor(height * 0.35), duration: 400 }).up().perform();
    await sleep(600);
    row = byTestId(driver, "ToggleEnableAgentPayments");
    r = await driver.getElementRect(await row.elementId);
  }
  // On iOS this build's Switch is an XCUIElementTypeOther with no value (finding: its state is not exposed to
  // VoiceOver or to the driver), so its state is known from the install: a fresh install has it off, and it is
  // tapped once. The proof that it is on is what it shows: the Payments row and section after the relaunch.
  const v = await row.getAttribute("value").catch(() => null);
  await screenshot(driver, "e1-switch-before");
  if (v === "1") note('[E1] "Agent payments (test)" already on');
  else {
    await driver.execute("mobile: tap", { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) });
    await sleep(1500);
    note(`[E1] "Agent payments (test)" tapped on (value exposed: ${v ?? "none"})`);
  }
  await screenshot(driver, "e1-switch-after");
  await returnToContacts(driver);
}

/** My Agent → the agent home → the community's screen, scrolled to its Payments section. */
async function openCommunityPayments() {
  // Already on the community's screen (the previous case ended there): no round trip through Settings.
  if (await existsTestId(driver, "CommunityPayments", 1200)) {
    await scrollToTestId(driver, "PaymentsWarning", 8).catch(() => undefined);
    return true;
  }
  await dismissTourIfPresent(driver).catch(() => undefined);
  await openMyVta(driver, 30000);
  if (await existsTestId(driver, "AgentIntroSkip", 2000)) await tapTestId(driver, "AgentIntroSkip", 10000);
  await waitForTestId(driver, "AgentHome", 60000);
  // The community card on the agent home (AgentCommunityName_<slug>): opens the community's screen.
  if (!(await existsTestId(driver, "CommunityPayments", 1500))) {
    const card = IOS
      ? await driver.$(`-ios predicate string:name BEGINSWITH "${P}AgentCommunityName_"`)
      : await driver.$(`android=new UiSelector().resourceIdMatches(".*AgentCommunityName_.*")`);
    if (!(await card.isExisting().catch(() => false))) throw new Error("the agent home lists no community");
    await card.click();
    await sleep(1500);
  }
  if (!(await existsTestId(driver, "CommunityPayments", 15000))) { await dumpSource(driver, "no-payments-section"); throw new Error("the community screen shows no Payments section"); }
  await scrollToTestId(driver, "PaymentsWarning", 8).catch(() => undefined);
  return true;
}

/**
 * iOS's paste permission (stories 29), '"Keyring" would like to paste from "WebDriverAgentRunner-Runner"': a system
 * prompt the driver's alert API does not see. It opens under the button that pasted, with "Allow Paste" its second
 * button, so "Allow Paste" is tapped where it shows: centred on that button, 185 pt below it (measured from the
 * 34f298af4 recordings). The field filling is the proof it was allowed.
 */
async function allowPaste(button) {
  await sleep(900); // the prompt slides in; let its frame show in the video
  const x = Math.round(button.x + button.width / 2), y = Math.round(button.y + button.height / 2 + 185);
  await driver.execute("mobile: tap", { x, y }).catch(() => undefined);
  note(`[B0p] iOS asked to allow the paste: Allow Paste (tap at ${x},${y})`);
}

/** An outcome stays on screen long enough to read in the video before the next tap. */
const hold = () => sleep(Number(process.env.AP_HOLD_MS || 2500));

/** The paste route on the community's Payments section (B0p): the link on the clipboard, then the button. */
async function pasteCode(link) {
  await driver.setClipboard(Buffer.from(link).toString("base64"), "plaintext");
  const btn = await scrollToTestId(driver, "PaymentsPasteLink", 6).catch(() => undefined);
  if (!btn) throw new Error("no Paste a payment link on the Payments section");
  await btn.click();
  // An app that opens the field instead of reading the clipboard: type it and open it.
  if (await existsTestId(driver, "ApprovePaymentPasteField", 2500)) {
    const field = byTestId(driver, "ApprovePaymentPasteField");
    // The screen's own "Paste a payment link" reads the clipboard, and iOS then asks to allow a paste from another app
    // (stories 29). That prompt blocks the driver (its taps wait on it, up to minutes), so the run types the link into
    // the same field instead (AP_PASTE=clipboard keeps the clipboard way, prompt and all).
    if (process.env.AP_PASTE === "clipboard" && (await existsTestId(driver, "ApprovePaymentPaste", 1000))) {
      await tapTestId(driver, "ApprovePaymentPaste", 5000);
      await sleep(400);
    }
    const had = (await field.getAttribute(IOS ? "value" : "text").catch(() => "")) || "";
    if (had.trim() !== link) {
      // Read from the clipboard already, or empty: never typed after what is there.
      await field.clearValue().catch(() => undefined);
      await field.setValue(link);
    }
    note(`[B0p] the paste field ${had.trim() === link ? "filled from the clipboard" : "typed by the driver"}`);
    await tapTestId(driver, "ApprovePaymentOpenPasted", 10000);
  }
}

// ---------------------------------------------------------------- cases ----
const CASE = {
  /** Harness check: a fresh install onboards to the home screen (no lab needed). */
  async smoke() {
    await onboard();
    await screenshot(driver, "smoke-home");
    note("[smoke] onboarded to the home screen");
  },

  /** Flow E: the developer switch on, the app relaunched (it is read at startup), and still on afterwards. */
  async switch() {
    if (!(await existsTestId(driver, "Contacts", 3000))) await onboard();
    await setPaymentsSwitch();
    await relaunch();
    switchOn = true;
  },

  async setup() {
    if (!(await existsTestId(driver, "Contacts", 3000))) await onboard();
    // Run alone (no switch case before it): the switch is set the way the switch case sets it, since the
    // iOS row exposes no state for ensureDeveloperToggle to read.
    if (!switchOn) {
      // On iOS the switch is tapped blind, which would turn it off in an app that kept its state.
      if (IOS && keep) throw new Error("on iOS, setup needs a fresh install or the switch case before it");
      await setPaymentsSwitch(); switchOn = true;
    }
    await relaunch();
    // Link the member's agent by its address; the lab grants the key the phone shows.
    const link = createLinkPage(driver);
    await openMyVta(driver, 30000);
    const entry = (await existsTestId(driver, "VtaLinkByAddress", 3000)) ? "VtaLinkByAddress" : "LinkByAddressButton";
    await link.openAddress({ entry });
    const typed = (await link.enterAddress(process.env.MEMBER_VTA_DID)).value;
    if (typed.state === "error") throw new Error(`linking stopped before its code: "${typed.said}"`);
    const { did: tempDid } = (await link.showCode()).value;
    note(`[setup] phone shows its key ${tempDid.slice(0, 32)}…`);
    execFileSync("bash", [ENROL_MANAGER, tempDid, "member", "admin"], { stdio: "inherit", env: process.env });
    await link.connect();
    const ended = (await link.awaitReady({ timeoutMs: 240000 })).value;
    if (ended.state === "error") throw new Error(`the link failed: "${ended.said}"`);
    await link.done();
    note("[setup] linked to the member's agent");
    // The agent's introduction, shown once after linking.
    if (await existsTestId(driver, "AgentIntroSkip", 8000)) { await tapTestId(driver, "AgentIntroSkip", 10000); note("[setup] agent introduction skipped"); }
    await CASE.join();
  },

  /** The rest of setup on a linked phone: E2/K1b, then "I was invited" → identity → invited → Join → the group. */
  async join() {
    await openMyVta(driver, 30000);
    if (await existsTestId(driver, "AgentIntroSkip", 2000)) await tapTestId(driver, "AgentIntroSkip", 10000);
    // E2: with the switch on, My VTA (the agent home) has a Payments row that opens Approval devices (K1b).
    await waitForTestId(driver, "AgentHome", 60000);
    const payRow = await scrollToTestId(driver, "MyAgentPayments", 8).catch(() => undefined);
    if (!payRow) throw new Error("the agent home shows no Payments row with the switch on");
    await payRow.click();
    await waitForTestId(driver, "ApprovalDevices", 20000);
    await screenshot(driver, "k1b-approval-devices");
    const page = await driver.getPageSource();
    for (const words of ["APPROVAL DEVICES", "This phone can approve payments you start on a community", "Paste a payment link"]) {
      if (!page.toUpperCase().includes(words.toUpperCase())) throw new Error(`Approval devices does not say "${words}"`);
    }
    note("[E2/K1b] Payments row → Approval devices, its words as drawn");
    // Back to the agent home the way a person goes: the My VTA row again.
    await driver.back().catch(() => undefined);
    if (!(await existsTestId(driver, "AgentHome", 4000))) await openMyVta(driver, 30000);
    // I was invited → Continue (the identity) → its DID → the lab invites it → Join.
    await waitForTestId(driver, "AgentHome", 60000);
    const door = await scrollToTestId(driver, "AgentInvited", 6);
    await door.click();
    if (await existsTestId(driver, "InvitedWhichCommunity", 6000)) {
      await tapTestId(driver, "InvitedScanCommunity", 15000);
      await pasteLinkOnScanScreen(driver, process.env.VTC_DID);
    }
    // Below the profile choice: scrolled into view first (Android sees only what is on screen).
    const cont = (await existsTestId(driver, "InvitedContinue", IOS ? 15000 : 8000)) || !IOS ? await scrollToTestId(driver, "InvitedContinue", 6).catch(() => undefined) : undefined;
    if (cont) {
      await cont.click();
      await handleBiometricConfirmIfPresent(driver, { appearWithin: 6000 });
    }
    // The app says so on the same page when it could not make the identity: no reason to wait out the four minutes.
    for (const until = Date.now() + 240000; !(await existsTestId(driver, "InvitedShare", 2000)); ) {
      if (await existsTestId(driver, "InvitedErrorCard", 300)) throw new Error(`the app could not make the identity: "${await textOf("InvitedError").catch(() => "")}"`);
      if (Date.now() > until) throw new Error("no identity to share after 240 s");
    }
    await (await scrollToTestId(driver, "InvitedDetailsToggle", 6)).click();
    await scrollToTestId(driver, "InvitedPersonaDid", 4).catch(() => undefined);
    const persona = await textOf("InvitedPersonaDid");
    if (!persona.startsWith("did:")) throw new Error(`no identity under Details: ${persona}`);
    note(`[setup] identity ${persona}`);
    const { INVITATION_LINK } = lab("admit", persona);
    if (!INVITATION_LINK) throw new Error("the lab issued no invitation");
    if (IOS && INVITATION_LINK.length < 2000) execFileSync("xcrun", ["simctl", "openurl", udid, INVITATION_LINK]);
    else await pasteLinkFromHome(driver, INVITATION_LINK);
    note(`[setup] invitation (${INVITATION_LINK.length} chars) brought in by ${IOS && INVITATION_LINK.length < 2000 ? "simctl openurl" : "the scanner's paste"}`);
    let card = false;
    for (let i = 0; i < 20 && !card; i++) {
      card = await existsTestId(driver, "InvitedInvitationCard", 5000);
      if (!card) { await openMyVta(driver, 30000).catch(() => undefined); const d = await scrollToTestId(driver, "AgentInvited", 6).catch(() => undefined); if (d) await d.click(); }
    }
    if (!card) throw new Error('"Your invitation arrived" never showed');
    await screenshot(driver, "invitation-arrived");
    await (await scrollToTestId(driver, "InvitedJoin", 6)).click();
    let joined = false;
    for (const until = Date.now() + 240000; Date.now() < until && !joined; ) {
      if (await existsTestId(driver, "InvitedJoined", 1500)) { joined = true; break; }
      for (const id of ["InvitedDeferred", "InvitedPending", "InvitedError"]) {
        if (await existsTestId(driver, id, 500)) throw new Error(`join ended ${id}: "${await textOf(id === "InvitedError" ? id : id)}"`);
      }
    }
    if (!joined) throw new Error("the join showed no outcome in 240 s");
    await screenshot(driver, "joined");
    note("[setup] joined the community");
    lab("group-add", persona);
    note("[setup] the lab put the member in the paying group");
  },

  /** Android emulator (fallback): the approval key is refused by design, so Add this phone stops at A0n. */
  async a0n() {
    await openCommunityPayments();
    await screenshot(driver, "payments-section");
    const section = await driver.getPageSource();
    for (const words of ["Who answers for spending on a shared card", "Add this phone", "Paste a payment link"]) {
      if (!section.includes(words)) throw new Error(`the Payments section does not say "${words}"`);
    }
    note("[A1] the community's Payments section: the warning, Add this phone, Paste a payment link");
    await (await scrollToTestId(driver, "PaymentsAddThisPhone", 6)).click();
    const words = [
      /This device can.t keep an approval key safely, so it can.t approve payments\./,
      /To approve payments, this device needs a screen lock and Face ID or a fingerprint set up\./,
    ];
    let said = "";
    for (const until = Date.now() + 30000; Date.now() < until && !said; ) {
      const src = await driver.getPageSource();
      const m = words.map((re) => src.match(new RegExp(`${re.source}[^"<]*`))).find(Boolean);
      if (m) said = m[0];
      else await sleep(1000);
    }
    await screenshot(driver, "a0n");
    if (!said) throw new Error("Add this phone on an emulator did not stop at A0n");
    note(`[A0n] "${said.replace(/&quot;/g, '"').slice(0, 260)}"`);
  },

  async enrol() {
    await openCommunityPayments();
    await waitText("PaymentsWarning", /Approve only payments you started/);
    await (await scrollToTestId(driver, "PaymentsAddThisPhone", 6)).click();
    await waitForTestId(driver, "AddPaymentPhone", 15000);
    const title = await textOf("AddPaymentPhoneTitle");
    const body = await textOf("AddPaymentPhoneBody");
    note(`[K3a] "${title}" / "${body.slice(0, 160)}"`);
    if (!/Add this phone as an approval device at /.test(title)) throw new Error(`K3a title: "${title}"`);
    const addLabel = await textOf("AddPaymentPhoneApprove");
    note(`[K3a] button "${addLabel}"`);
    if (addLabel !== "Add this phone") throw new Error(`K3a button: "${addLabel}"`);
    await screenshot(driver, "k3a");
    await tapTestId(driver, "AddPaymentPhoneApprove", 10000);
    await faceId(true);
    const result = await waitText("AddPaymentPhoneResult", /./, 90000);
    note(`[K4a] "${result}"`);
    await screenshot(driver, "k4a");
    await hold();
    if (!/This phone now approves your .+ payments\./.test(result)) throw new Error(`K4a: "${result}"`);
    await tapTestId(driver, "AddPaymentPhoneDone", 10000);
    await waitForTestId(driver, "PaymentsThisPhone", 30000);
  },

  async approve() {
    const pay = lab("new-payment");
    note(`[web] payment ${pay.REFERENCE}: step-up link ${pay.STEP_UP_LINK.slice(0, 90)}…`);
    await openCommunityPayments();
    await pasteCode(pay.STEP_UP_LINK);
    await waitForTestId(driver, "ApprovePayment", 60000);
    const amount = await waitText("ApprovePaymentAmount", /\d/, 60000);
    const seller = await textOf("ApprovePaymentSeller"), card = await textOf("ApprovePaymentCard"), group = await textOf("ApprovePaymentGroup");
    const left = await textOf("ApprovePaymentTimeLeft"), sets = await textOf("ApprovePaymentSellerSets");
    note(`[K5a] amount "${amount}" seller "${seller}" card "${card}" group "${group}" time "${left}" · "${sets}"`);
    await screenshot(driver, "k5a");
    // The label is what a screen reader says (D29: the number and the currency's name); the screen shows USD.
    if (!/^Up to 40\.00 (USD|US dollars)$/.test(amount)) throw new Error(`K5a amount: "${amount}"`);
    if (!/^(https:\/\/)?sportshop\.example\/kit\/ball-5$/.test(seller)) throw new Error(`K5a seller: "${seller}"`);
    const approveLabel = await textOf("ApprovePaymentApprove");
    if (approveLabel !== "Approve") throw new Error(`K5a button: "${approveLabel}"`);
    if (!/Club card/.test(card) || !/Under-10 coaches/.test(group)) throw new Error(`K5a card/group: "${card}" / "${group}"`);
    if (!/min left|Less than a minute left/.test(left)) throw new Error(`K5a time left: "${left}"`);
    await (await scrollToTestId(driver, "ApprovePaymentApprove", 4)).click();
    await faceId(true);
    const result = await waitText("ApprovePaymentResult", /./, 90000);
    note(`[K6] "${result}"`);
    await screenshot(driver, "k6");
    await hold();
    if (!/^Approved\. Go back to the website and press .I approved it — continue. within 5 minutes\./.test(result)) throw new Error(`K6: "${result}"`);
    const cont = lab("continue", pay.REFERENCE);
    note(`[web] I approved it — continue: ${cont.STATE}`);
    const st = lab("state", pay.REFERENCE);
    note(`[web] payment state ${st.STATE}`);
    // The member goes back to the website and returns: the first return reads the payment's state once (B4w);
    // after that only "Check the payment" reads it.
    await driver.execute("mobile: backgroundApp", { seconds: 3 });
    let status = await waitText("ApprovePaymentStatus", /Paid\.|Not paid|Waiting|administrators|hasn.t said/, 30000).catch(() => "");
    if (!/^Paid\.$/.test(status) && (await existsTestId(driver, "ApprovePaymentCheckStatus", 3000))) {
      note(`[B4w] on return: "${status}"; Check the payment`);
      await tapTestId(driver, "ApprovePaymentCheckStatus", 10000);
      status = await waitText("ApprovePaymentStatus", /Paid\.|Not paid/, 60000);
    }
    note(`[B4] "${status}"`);
    await screenshot(driver, "b4");
    await hold();
    if (!/^(paid|captured|settled)$/.test(st.STATE)) throw new Error(`the community did not pay: ${st.STATE}`);
    if (!/^Paid\.$/.test(status)) throw new Error(`B4p: "${status}"`);
    await tapTestId(driver, "ApprovePaymentDone", 10000).catch(() => undefined);
  },

  /** The path that broke in pay4/pay5: the app relaunched, then a payment link pasted straight away, no enrol between. */
  async relaunchpay() {
    await relaunch();
    const pay = lab("new-payment");
    await openCommunityPayments();
    await pasteCode(pay.STEP_UP_LINK);
    const amount = await waitText("ApprovePaymentAmount", /\d/, 60000);
    note(`[K5a after a relaunch] "${amount}"`);
    await screenshot(driver, "k5a-after-relaunch");
    await hold();
    await (await scrollToTestId(driver, "ApprovePaymentDecline", 4)).click();
    await waitText("ApprovePaymentResult", /^Declined\. Nothing will be paid\.$/, 30000);
    await tapTestId(driver, "ApprovePaymentDone", 10000).catch(() => undefined);
  },

  async decline() {
    const pay = lab("new-payment");
    await openCommunityPayments();
    await pasteCode(pay.STEP_UP_LINK);
    await waitText("ApprovePaymentAmount", /\d/, 60000);
    await screenshot(driver, "k5a-decline");
    await (await scrollToTestId(driver, "ApprovePaymentDecline", 4)).click();
    const result = await waitText("ApprovePaymentResult", /./, 30000);
    note(`[K7] "${result}"`);
    await screenshot(driver, "k7");
    await hold();
    if (!/^Declined\. Nothing will be paid\.$/.test(result)) throw new Error(`K7: "${result}"`);
    const cont = lab("continue", pay.REFERENCE);
    const st = lab("state", pay.REFERENCE);
    note(`[web] after decline: continue ${cont.STATE}, state ${st.STATE}`);
    if (/^(paid|captured|settled)$/.test(st.STATE)) throw new Error("a declined payment was paid");
    await tapTestId(driver, "ApprovePaymentDone", 10000).catch(() => undefined);
  },

  async expired() {
    const pay = lab("new-payment");
    const stale = pay.STEP_UP_LINK.replace(/_exp=\d+/, `_exp=${Math.floor(Date.now() / 1000) - 120}`);
    await openCommunityPayments();
    await pasteCode(stale);
    const said = await waitText("ApprovePaymentRefused", /./, 30000);
    note(`[K8a] "${said}"`);
    await screenshot(driver, "k8a");
    await hold();
    if (!/This code has expired\. Go back to the website and press .I approved it — continue. to get a new code\./.test(said)) throw new Error(`K8a: "${said}"`);
    await tapTestId(driver, "ApprovePaymentDone", 10000).catch(() => undefined);
  },

  async deeplink() {
    const pay = lab("new-payment");
    const outside = pay.STEP_UP_LINK.replace(/^https:\/\//, `${APP_SCHEME}://`);
    execFileSync("xcrun", ["simctl", "openurl", udid, outside]);
    const refused = await pageSays(/doesn.t open payment links from other apps/, 20000);
    await screenshot(driver, "b0x");
    await hold();
    if (!refused) throw new Error("a payment code opened from outside the app was not refused in words");
    if (await existsTestId(driver, "ApprovePayment", 2000)) throw new Error("a payment code opened from outside the app opened the approval screen");
    note("[B0x] refused in words; nothing opened");
    // The code was not spent: pasted in the app it still reads.
    await openCommunityPayments();
    await pasteCode(pay.STEP_UP_LINK);
    const amount = await waitText("ApprovePaymentAmount", /\d/, 60000);
    note(`[B0x] the same code pasted afterwards still reads: "${amount}"`);
    await tapTestId(driver, "ApprovePaymentDecline", 10000);
    await tapTestId(driver, "ApprovePaymentDone", 10000).catch(() => undefined);
  },

  async notmember() {
    const pay = lab("new-payment");
    const other = pay.STEP_UP_LINK.replace(/_from=[^&]+/, `_from=${encodeURIComponent(process.env.DIDS_DID)}`);
    await openCommunityPayments();
    await pasteCode(other);
    const said = await waitText("ApprovePaymentRefused", /./, 30000);
    note(`[K8c] "${said}"`);
    await screenshot(driver, "k8c");
    await hold();
    if (!new RegExp(`^You.re not a member of this community in ${reEscape(APP_NAME)}\\.$`).test(said)) throw new Error(`K8c: "${said}"`);
    await tapTestId(driver, "ApprovePaymentDone", 10000).catch(() => undefined);
  },

  async badlink() {
    await openCommunityPayments();
    await pasteCode("https://sportshop.example/kit/ball-5");
    const said = await waitText("ApprovePaymentRefused", /./, 30000);
    note(`[B0e] "${said}"`);
    await screenshot(driver, "b0e");
    await hold();
    if (!/That isn.t a payment link\. Copy the link from the website first\./.test(said)) throw new Error(`B0e: "${said}"`);
    await tapTestId(driver, "ApprovePaymentDone", 10000).catch(() => undefined);
  },

  async remove() {
    await openCommunityPayments();
    await (await scrollToTestId(driver, "PaymentsRemoveThisPhone", 6)).click();
    // C2 is a system alert ("Remove this phone at …?"). The session's autoAcceptAlerts answers it at once, so its words
    // are read the moment it shows, and the video keeps the frame.
    let asked = "";
    for (let i = 0; i < 10 && !asked; i++) {
      asked = await driver.getAlertText().catch(() => "");
      if (!asked) await sleep(150);
    }
    note(`[C2] ${asked ? `"${asked.replace(/\n/g, " / ")}"` : "the alert was answered before it could be read (see remove.mp4)"}`);
    await waitForTestId(driver, "PaymentsAddThisPhone", 60000);
    await screenshot(driver, "c3");
    await hold();
    const list = lab("approvers");
    note(`[C3] removed; the community lists ${list.APPROVERS ?? "?"} approval devices for the member`);
    if (list.APPROVERS !== "0") throw new Error(`the community still lists ${list.APPROVERS} devices`);
  },
};

// A recorder never outlives the run: a signal stops it before the process goes (the finally below covers the rest).
for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(sig, () => {
    if (recorder && !recorder.android) recorder.kill("SIGINT");
    else if (recorder?.android) { try { execFileSync("adb", ["-s", ANDROID_SERIAL, "emu", "screenrecord", "stop"]); } catch { /* none */ } }
    setTimeout(() => process.exit(130), 3000);
  });
}

// ----------------------------------------------------------------- main ----
const keep = !["setup", "smoke", "switch"].includes(CASES[0]) && process.env.E2E_FRESH !== "1";
if (keep) process.env.E2E_KEEP_STATE = "1";
try {
  await ensureAppium();
  const caps = IOS ? iosCaps() : androidCaps();
  driver = await createSession(PLATFORM, keep ? { ...caps, "appium:fullReset": false, "appium:noReset": true, "appium:enforceAppInstall": false } : caps);
  udid = IOS ? simTarget(driver) : ANDROID_SERIAL;
  // The app's own log (its JS lines reach the unified log at info level only while streamed).
  if (!IOS) await driver.activateApp(APP_ID);
  if (IOS) {
    await startIosLogCapture(driver).catch((e) => note(`[log] no capture: ${e.message}`));
    await driver.execute("mobile: enrollBiometric", { isEnabled: true }).catch((e) => note(`[bio] enrol: ${e.message}`));
  }
  if (keep) {
    await waitForTestId(driver, "EnterPIN", 60000).catch(() => undefined);
    await unlockIfLocked(driver);
    await waitForTestId(driver, "Contacts", 120000);
  }
  for (const name of CASES) {
    if (!CASE[name]) throw new Error(`unknown case ${name}`);
    const t0 = Date.now();
    await startRecording(name);
    try {
      await CASE[name]();
      results.push({ name, ok: true, secs: Math.round((Date.now() - t0) / 1000) });
      note(`✅ ${name} (${Math.round((Date.now() - t0) / 1000)} s)`);
    } catch (e) {
      results.push({ name, ok: false, secs: Math.round((Date.now() - t0) / 1000), error: e.message });
      note(`❌ ${name}: ${e.message}`);
      await screenshot(driver, `fail-${name}`).catch(() => undefined);
      await dumpSource(driver, `fail-${name}`).catch(() => undefined);
      if (name === "setup") throw e;
    } finally {
      await stopRecording();
    }
    // Back to the app's home between cases.
    await driver.activateApp(APP_ID).catch(() => undefined);
  }
} catch (e) {
  printFailure("AGENT PAY", e);
  process.exitCode = 1;
} finally {
  await stopRecording();
  writeFileSync(path.join(RUN_DIR, "results.json"), JSON.stringify(results, null, 2));
  if (driver) {
    try { stopIosLogCapture(driver); } catch { /* none */ }
    if (driver.e2eIosLogFile) { try { execFileSync("cp", [driver.e2eIosLogFile, path.join(RUN_DIR, "app.log")]); } catch { /* none */ } }
    await driver.deleteSession().catch(() => undefined);
  }
  stopAppium();
}
const failed = results.filter((r) => !r.ok);
if (!process.exitCode && !failed.length) printSuccess(`AGENT PAY — ${results.map((r) => r.name).join(", ")}`);
else if (!process.exitCode) { printFailure("AGENT PAY", new Error(failed.map((r) => `${r.name}: ${r.error}`).join(" | "))); process.exitCode = 1; }
console.log(`[agent-pay] results in ${RUN_DIR}`);
