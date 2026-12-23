#!/usr/bin/env node
/**
 * lab-admin.mjs — the community's administrator and the website, for the agent payments lab
 * (pay-lab.sh starts the services; this drives them). No dependencies: Node's own crypto.
 *
 * Administrator: the VTC's first administrator is claimed with a software EdDSA passkey
 * (vtc/install/claim/passkey/*, then vtc/admin/bootstrap), so the admin's did:key IS that passkey's
 * key. Every admin task is a signed Trust Task document (eddsa-jcs-2022, authentication) posted to
 * the VTC's /v1/trust-tasks; a refusal that asks for a step-up bound to the operation is answered
 * with a WebAuthn assertion from the same passkey (auth/step-up/approve-response/0.7, evidence
 * webauthn) and the task is sent again — the console's "approve it, then run it again".
 *
 * The website: the member pays from the portal's side. The lab signs `payments/community/pay`
 * as the member's own persona DID (its key exported from the member's VTA with pnm) on a group
 * opened with memberStepUp "always", so the community answers with the same operation-bound
 * step-up and hand-off link the portal shows. "I approved it — continue" sends the same request
 * again; `state` reads payments/community/status.
 *
 * Usage (normally through pay-lab.sh):
 *   claim                                 claim the install URL, bootstrap the admin
 *   call <typeUri> <payloadJson|@file>    one admin task, step-up answered if asked
 *   setup-community                       card on the simulated rail, a group, opened with limits
 *   admit <personaDid>                    invitation link for the persona (prints INVITATION_LINK=)
 *   group-add <personaDid>                put the member in the lab group
 *   member-key <personaDid>               export the persona's signing key from the member VTA
 *   new-payment [target] [maxMinor]       a fresh payment: prints STEP_UP_LINK= and REFERENCE=
 *   continue [reference]                  the website's "I approved it — continue"
 *   state [reference]                     payments/community/status as the member
 */
import { createHash, createPrivateKey, createPublicKey, randomBytes, randomUUID, sign as edSign } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// The active brand's link scheme (brands/active.json), so this script names no product.
const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const APP_SCHEME =
  process.env.APP_SCHEME ||
  JSON.parse(readFileSync(path.join(REPO_ROOT, "brands", JSON.parse(readFileSync(path.join(REPO_ROOT, "brands", "active.json"), "utf8")).brand, "brand.json"), "utf8")).links.urlScheme;

const LAB = process.env.LAB || path.join(process.env.HOME, "agent-pay-lab");
const STACK = process.env.STACK || path.join(LAB, "stack");
const PNM_BIN = process.env.PNM_BIN || path.join(LAB, "bin/pnm");
const STATE_FILE = path.join(STACK, "lab-state.json");
const TT = "https://trusttasks.org/spec/";
const PAY = "https://trust-tasks.affinidi.com/spec/payments/community/";

// ---------------------------------------------------------------- basics --------------------------------
const env = Object.fromEntries(
  (existsSync(path.join(STACK, "stack.env")) ? readFileSync(path.join(STACK, "stack.env"), "utf8") : "")
    .split("\n").filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)])
);
const state = existsSync(STATE_FILE) ? JSON.parse(readFileSync(STATE_FILE, "utf8")) : {};
const save = () => writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), { mode: 0o600 });
const log = (...a) => console.error("[lab-admin]", ...a);
const b64u = (buf) => Buffer.from(buf).toString("base64url");
const unb64u = (s) => Buffer.from(String(s).replace(/=+$/, ""), "base64url");
const sha256 = (b) => createHash("sha256").update(b).digest();

const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
function b58enc(bytes) {
  let n = BigInt("0x" + (Buffer.from(bytes).toString("hex") || "0"));
  let out = "";
  while (n > 0n) { out = B58[Number(n % 58n)] + out; n /= 58n; }
  for (const b of bytes) { if (b === 0) out = "1" + out; else break; }
  return out;
}
function b58dec(s) {
  let n = 0n;
  for (const c of s) { const i = B58.indexOf(c); if (i < 0) throw new Error("bad base58"); n = n * 58n + BigInt(i); }
  let hex = n.toString(16); if (hex.length % 2) hex = "0" + hex;
  const lead = [...s].findIndex((c) => c !== "1");
  return Buffer.concat([Buffer.alloc(lead < 0 ? s.length : lead), Buffer.from(n === 0n ? "" : hex, "hex")]);
}

// Ed25519 from a 32-byte seed.
function edKey(seed) {
  const priv = createPrivateKey({ key: Buffer.concat([Buffer.from("302e020100300506032b657004220420", "hex"), seed]), format: "der", type: "pkcs8" });
  const pub = createPublicKey(priv).export({ format: "der", type: "spki" }).subarray(-32);
  const did = "did:key:z" + b58enc(Buffer.concat([Buffer.from([0xed, 0x01]), pub]));
  return { seed, priv, pub, did, vm: `${did}#${did.slice(8)}` };
}

// JSON Canonicalization (RFC 8785) for the integer/string/bool/null/object/array documents sent here.
function jcs(v) {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(jcs).join(",") + "]";
  return "{" + Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => JSON.stringify(k) + ":" + jcs(v[k])).join(",") + "}";
}

const wireNow = () => new Date(Math.floor(Date.now() / 1000) * 1000).toISOString().replace(".000Z", "Z");

function signDoc(doc, key, { verificationMethod = key.vm, proofPurpose = "authentication" } = {}) {
  const proof = { type: "DataIntegrityProof", cryptosuite: "eddsa-jcs-2022", created: wireNow(), verificationMethod, proofPurpose };
  const { proof: _x, ...unsigned } = doc;
  const input = Buffer.concat([sha256(jcs(proof)), sha256(jcs(unsigned))]);
  return { ...unsigned, proof: { ...proof, proofValue: "z" + b58enc(edSign(null, input, key.priv)) } };
}

function makeDoc(type, payload, issuer, extra = {}) {
  return { id: `urn:uuid:${randomUUID()}`, type, issuer, recipient: env.VTC_DID, issuedAt: wireNow(), payload, ...extra };
}

async function post(doc) {
  const url = `${env.VTC_URL}/v1/trust-tasks`;
  for (let attempt = 1; ; attempt++) {
    let res;
    try {
      res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(doc) });
    } catch (e) {
      if (attempt < 4) { await new Promise((r) => setTimeout(r, 1500 * attempt)); continue; }
      throw e;
    }
    const text = await res.text();
    if ((res.status === 502 || res.status === 503 || res.status === 530) && attempt < 4) { await new Promise((r) => setTimeout(r, 1500 * attempt)); continue; }
    let body; try { body = JSON.parse(text); } catch { body = { raw: text.slice(0, 600) }; }
    return { status: res.status, body };
  }
}

const isError = (b) => String(b?.type ?? "").includes("/trust-task-error/") || !!b?.payload?.code && !b?.payload?.status && String(b?.type ?? "").includes("error");
const errCode = (b) => b?.payload?.code;

// ------------------------------------------------------- software passkey -------------------------------
// Minimal CBOR: unsigned/negative ints, byte strings, text, maps.
function cbor(v) {
  const head = (major, n) => n < 24 ? Buffer.from([(major << 5) | n]) : n < 256 ? Buffer.from([(major << 5) | 24, n])
    : n < 65536 ? Buffer.from([(major << 5) | 25, n >> 8, n & 255]) : (() => { const b = Buffer.alloc(5); b[0] = (major << 5) | 26; b.writeUInt32BE(n, 1); return b; })();
  if (Buffer.isBuffer(v) || v instanceof Uint8Array) return Buffer.concat([head(2, v.length), Buffer.from(v)]);
  if (typeof v === "number") return v >= 0 ? head(0, v) : head(1, -1 - v);
  if (typeof v === "string") { const b = Buffer.from(v, "utf8"); return Buffer.concat([head(3, b.length), b]); }
  if (v instanceof Map) return Buffer.concat([head(5, v.size), ...[...v].flatMap(([k, x]) => [cbor(k), cbor(x)])]);
  if (typeof v === "object") return cbor(new Map(Object.entries(v)));
  throw new Error("cbor: unsupported " + typeof v);
}

function passkey() {
  if (!state.passkey) {
    state.passkey = { seed: randomBytes(32).toString("hex"), credId: b64u(randomBytes(16)), count: 0 };
    save();
  }
  const k = edKey(Buffer.from(state.passkey.seed, "hex"));
  return { ...k, credId: state.passkey.credId };
}

const publicKeyOf = (o) => (o && o.publicKey ? o.publicKey : o);
const rpIdOf = (o) => publicKeyOf(o).rpId || publicKeyOf(o).rp?.id || new URL(env.VTC_URL).hostname;
const origin = () => new URL(env.VTC_URL).origin;

function register(options) {
  const pk = publicKeyOf(options);
  const key = passkey();
  const rpId = rpIdOf(options);
  const cose = new Map([[1, 1], [3, -8], [-1, 6], [-2, key.pub]]);
  const credId = unb64u(key.credId);
  const len = Buffer.alloc(2); len.writeUInt16BE(credId.length);
  const authData = Buffer.concat([sha256(rpId), Buffer.from([0x45]), Buffer.alloc(4), Buffer.alloc(16), len, credId, cbor(cose)]);
  const clientData = Buffer.from(JSON.stringify({ type: "webauthn.create", challenge: pk.challenge, origin: origin(), crossOrigin: false }));
  state.passkey.userHandle = pk.user?.id; save();
  return {
    id: key.credId, rawId: key.credId, type: "public-key", authenticatorAttachment: "platform",
    response: { clientDataJSON: b64u(clientData), attestationObject: b64u(cbor(new Map([["fmt", "none"], ["attStmt", new Map()], ["authData", authData]]))), transports: ["internal"] },
    clientExtensionResults: {},
  };
}

function assertion(options) {
  const pk = publicKeyOf(options);
  const key = passkey();
  state.passkey.count += 1; save();
  const count = Buffer.alloc(4); count.writeUInt32BE(state.passkey.count);
  const authData = Buffer.concat([sha256(rpIdOf(options)), Buffer.from([0x05]), count]);
  const clientData = Buffer.from(JSON.stringify({ type: "webauthn.get", challenge: pk.challenge, origin: origin(), crossOrigin: false }));
  const signature = edSign(null, Buffer.concat([authData, sha256(clientData)]), key.priv);
  return {
    id: key.credId, rawId: key.credId, type: "public-key", authenticatorAttachment: "platform",
    response: { clientDataJSON: b64u(clientData), authenticatorData: b64u(authData), signature: b64u(signature), ...(state.passkey.userHandle ? { userHandle: state.passkey.userHandle } : {}) },
    clientExtensionResults: {},
  };
}

// ------------------------------------------------------------ admin -------------------------------------
async function claim() {
  const url = env.VTC_INSTALL_URL || process.env.VTC_INSTALL_URL;
  if (!url) throw new Error("no VTC_INSTALL_URL in stack.env");
  const u = new URL(url);
  const frag = new URLSearchParams(u.hash.replace(/^#/, ""));
  const installToken = u.searchParams.get("token") || frag.get("token") || u.searchParams.get("t") || frag.get("t");
  if (!installToken) throw new Error(`no token in the install URL ${url}`);
  const claimSecret = process.env.VTC_CLAIM_SECRET || env.VTC_CLAIM_SECRET || undefined;
  const anon = "did:key:z6MkAnonymousInstallCaller";
  const start = await post(makeDoc(`${TT}vtc/install/claim/passkey/start/0.1`, { installToken, ...(claimSecret ? { claimSecret } : {}) }, anon));
  if (start.status >= 300 || isError(start.body)) throw new Error(`claim start: ${start.status} ${JSON.stringify(start.body).slice(0, 800)}`);
  const { registrationId, options, assertionOptions } = start.body.payload;
  const reg = register(options);
  const fin = await post(makeDoc(`${TT}vtc/install/claim/passkey/finish/0.1`, { installToken, registrationId, webauthnResponse: reg, webauthnAssertion: assertion(assertionOptions) }, anon));
  if (fin.status >= 300 || isError(fin.body)) throw new Error(`claim finish: ${fin.status} ${JSON.stringify(fin.body).slice(0, 800)}`);
  const { adminDid, setupSessionToken } = fin.body.payload;
  if (adminDid !== passkey().did) throw new Error(`the community derived ${adminDid}, the passkey is ${passkey().did}`);
  const boot = await post(makeDoc(`${TT}vtc/admin/bootstrap/0.1`, { setupSessionToken }, anon));
  if (boot.status >= 300 || isError(boot.body)) throw new Error(`bootstrap: ${boot.status} ${JSON.stringify(boot.body).slice(0, 800)}`);
  state.adminDid = adminDid; save();
  console.log(`ADMIN_DID=${adminDid}`);
}

function stepUpRequestIn(body) {
  const d = body?.payload?.details ?? body?.payload ?? {};
  return d.stepUpRequest ?? d.step_up_request ?? body?.payload?.stepUpRequest ?? null;
}

async function adminCall(type, payload, { quiet = false } = {}) {
  const key = passkey();
  if (!state.adminDid) throw new Error("no administrator yet: run claim");
  for (let round = 0; round < 3; round++) {
    const r = await post(signDoc(makeDoc(type, payload, key.did), key));
    const req = stepUpRequestIn(r.body);
    if (!req) {
      if (!quiet) log(`${type.split("/spec/")[1]} -> ${r.status}${isError(r.body) ? " " + errCode(r.body) : ""}`);
      return r;
    }
    const ask = req.payload ?? req;
    if (!ask.accepts?.includes("webauthn") || !ask.webauthn) throw new Error(`step-up offers no webauthn: ${JSON.stringify(ask).slice(0, 500)}`);
    log(`step-up asked (${ask.reason ?? "no reason"}): answering with the passkey`);
    const ans = await post(makeDoc(`${TT}auth/step-up/approve-response/0.7`, {
      subject: ask.subject, challenge: ask.challenge, decision: "approved",
      evidence: { kind: "webauthn", assertion: assertion(ask.webauthn) },
      ...(ask.sessionId ? { sessionId: ask.sessionId } : {}),
    }, key.did));
    if (ans.status >= 300 || isError(ans.body)) throw new Error(`approve-response refused: ${ans.status} ${JSON.stringify(ans.body).slice(0, 600)}`);
  }
  throw new Error(`${type}: still asking for a step-up after three answers`);
}

const ok = (r, what) => {
  if (r.status >= 300 || isError(r.body)) throw new Error(`${what}: ${r.status} ${JSON.stringify(r.body).slice(0, 900)}`);
  return r.body.payload ?? r.body;
};

// ------------------------------------------------------- community setup --------------------------------
const LIMITS = { lines: [{ currency: "USD", perPayment: 5000, day: { amount: 20000, count: 20 }, week: { amount: 60000, count: 60 }, month: { amount: 150000, count: 200 } }] };
const GROUP_LIMITS = { lines: [{ currency: "USD", perPayment: 4000, day: { amount: 12000, count: 10 }, week: { amount: 30000, count: 30 }, month: { amount: 80000, count: 100 } }] };

const GROUP_NAME = "Under-10 coaches";
// The mandate matches the seller by the id the seller's quote names (vta-payments mandate.rs `covers`); the simulated
// seller quotes as "simulated-seller" whatever the target, so the lab names it (a declared lab deviation).
const SELLERS = ["simulated-seller"];
export const TARGET = "https://sportshop.example/kit/ball-5";

async function setupCommunity() {
  // The community's published name (join manifest branding.displayName): what the phone calls it.
  ok(await adminCall(`${TT}vtc/community/branding/update/0.1`, { branding: { displayName: process.env.COMMUNITY_NAME || "Riverside FC" } }), "branding/update");
  if (!state.groupId) {
    const g = ok(await adminCall(`${TT}vtc/groups/create/0.1`, { name: GROUP_NAME, kind: "static", visibility: "members", showMembers: "admins", reason: "agent payments lab: the group the club card is opened to" }), "groups/create");
    state.groupId = g.group?.groupId ?? g.group?.id ?? g.groupId; save();
    log(`group ${state.groupId}`);
  }
  if (!state.cardId) {
    const card = ok(await adminCall(`${PAY}cards/enrol/0.1`, { label: "Club card", railId: "org.openvtc.payments.simulated", policy: LIMITS }), "cards/enrol");
    state.cardId = card.card?.cardId ?? card.cardId ?? card.card?.instrumentId ?? card.instrumentId; save();
    log(`card ${state.cardId}: ${JSON.stringify(card).slice(0, 300)}`);
  }
  if (!state.opened) {
    const notAfter = new Date(Date.now() + 90 * 86400e3).toISOString().replace(/\.\d+Z$/, "Z");
    const o = ok(await adminCall(`${PAY}groups/open/0.1`, { cardId: state.cardId, groupId: state.groupId, policy: GROUP_LIMITS, sellers: { kind: "only", sellers: SELLERS }, notAfter, memberStepUp: { mode: "always" } }), "groups/open");
    state.opened = true; save();
    log(`opened: ${JSON.stringify(o).slice(0, 300)}`);
  }
  console.log(`GROUP_ID=${state.groupId}\nCARD_ID=${state.cardId}`);
}

async function reopen() {
  ok(await adminCall(`${PAY}groups/close/0.1`, { cardId: state.cardId, groupId: state.groupId }), "groups/close");
  state.opened = false; save();
  await setupCommunity();
}

async function admit(personaDid) {
  const p = ok(await adminCall(`${TT}vtc/invitations/issue/0.1`, { subjectDid: personaDid, role: "member" }), "invitations/issue");
  const vic = p.vic ?? p.credential ?? p.invitation;
  console.log(`INVITATION_LINK=${APP_SCHEME}://vti/invitation?c=${Buffer.from(JSON.stringify(vic)).toString("base64url")}`);
}

async function membersList() {
  const items = [];
  let cursor;
  for (let i = 0; i < 20; i++) {
    const p = ok(await adminCall(`${TT}vtc/members/list/0.2`, cursor ? { limit: 200, cursor } : { limit: 200 }, { quiet: true }), "members/list");
    items.push(...(p.items ?? p.members ?? []));
    cursor = p.nextCursor ?? p.cursor; if (!cursor) break;
  }
  return items;
}

async function groupAdd(personaDid) {
  if (!state.groupId) throw new Error("no group: run setup-community");
  const m = (await membersList()).find((x) => JSON.stringify(x).includes(personaDid));
  if (!m) throw new Error(`${personaDid} is not a member of the community`);
  let entryId = m.entryId ?? m.entry?.entryId ?? JSON.stringify(m).match(/"(dir_[A-Za-z0-9_-]{16,64})"/)?.[1];
  if (!entryId) {
    // The member list names no directory entry: the directory does. The lab community has this one member, so its
    // one entry is theirs; with more, the entry that names the DID.
    const d = ok(await adminCall(`${TT}vtc/directory/entries/list/0.2`, { limit: 100 }, { quiet: true }), "directory/entries/list");
    const items = d.items ?? [];
    // With more than one member: the entry that names the DID, else the one entry not yet in the paying group.
    let mine = items.find((x) => JSON.stringify(x).includes(personaDid)) ?? (items.length === 1 ? items[0] : undefined);
    if (!mine && items.length > 1) {
      const inGroup = ok(await adminCall(`${TT}vtc/directory/entries/list/0.2`, { limit: 100, group: state.groupId }, { quiet: true }), "directory/entries/list (group)");
      const taken = new Set((inGroup.items ?? []).map((x) => x.entryId));
      const outside = items.filter((x) => !taken.has(x.entryId));
      if (outside.length === 1) mine = outside[0];
    }
    entryId = mine?.entryId;
    log(`directory: ${items.length} entries; ${entryId ? "using " + entryId : "none matches"}`);
  }
  if (!entryId) throw new Error(`no entryId for the member: ${JSON.stringify(m).slice(0, 300)}`);
  const r = await adminCall(`${TT}vtc/groups/members/add/0.1`, { groupId: state.groupId, entryId, reason: "agent payments lab: the paying member" });
  if (isError(r.body) && !/already|exists|conflict/i.test(JSON.stringify(r.body))) ok(r, "groups/members/add");
  state.persona = personaDid; save();
  console.log(`MEMBER_ENTRY=${entryId}`);
}

// ----------------------------------------------------------- the member ---------------------------------
const pnm = (args) => execFileSync(PNM_BIN, args, {
  env: { ...process.env, PNM_HOME: existsSync(path.join(STACK, "pnm-member")) ? path.join(STACK, "pnm-member") : env.PNM_HOME_MEMBER, VTI_SECURE_STORE: "file", NO_COLOR: "1" },
  encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
});

async function resolveDidDoc(did) {
  // did:webvh:<scid>:<host>[:path] -> https://host[/path]/did.jsonl (root: /.well-known/did.jsonl)
  const parts = did.split(":"); const host = decodeURIComponent(parts[3]); const rest = parts.slice(4).map(decodeURIComponent);
  const url = `https://${host}/${rest.length ? rest.join("/") + "/did.jsonl" : ".well-known/did.jsonl"}`;
  const text = await (await fetch(url)).text();
  const last = JSON.parse(text.trim().split("\n").pop());
  return last.state ?? last;
}

/** The persona's authentication key, exported from the member's agent (lab only), kept in lab-state. */
async function memberSigner() {
  const personaDid = process.env.PERSONA_DID || state.persona;
  if (!personaDid) throw new Error("no persona yet (group-add records it)");
  if (!state.personaKey || state.personaKey.did !== personaDid) {
    const doc = await resolveDidDoc(personaDid);
    const vmRef = [doc.authentication ?? []].flat()[0];
    const vmId = typeof vmRef === "string" ? vmRef : vmRef?.id;
    const vm = (doc.verificationMethod ?? []).find((v) => v.id === vmId || `${personaDid}${v.id}` === vmId || v.id === `${personaDid}${vmId}`);
    if (!vm?.publicKeyMultibase) throw new Error(`no authentication key in ${personaDid}'s document`);
    const fullVm = vmId.startsWith("#") ? `${personaDid}${vmId}` : vmId;
    // Every key the member's agent holds, with secrets; pick the one whose public key is the persona's.
    const ctxOut = pnm(["--vta", "member", "contexts", "list"]);
    const ctxs = [...ctxOut.matchAll(/"id":\s*"([^"]+)"/g)].map((m) => m[1]);
    let raw = "";
    for (const c of ctxs.length ? ctxs : ["vta"]) {
      // The member's agent can be slow to answer right after a phone's link or enrol: asked up to three times.
      for (let attempt = 1; attempt <= 3; attempt++) {
        try { raw += pnm(["--vta", "member", "keys", "secrets", "--context", c]); break; } catch (e) {
          log(`keys secrets --context ${c} (try ${attempt}): ${String(e.stderr ?? e.message).replace(/\x1b\[[0-9;]*m/g, "").split("\n").filter(Boolean).slice(-3).join(" | ").slice(0, 300)}`);
          execFileSync("sleep", ["3"]);
        }
      }
    }
    const want = b58dec(vm.publicKeyMultibase.slice(1)).subarray(-32);
    let seed;
    for (const m of raw.matchAll(/z[1-9A-HJ-NP-Za-km-z]{40,}/g)) {
      try {
        const b = b58dec(m[0].slice(1));
        const cand = b.length === 34 ? b.subarray(2) : b.length === 32 ? b : null;
        if (cand && edKey(Buffer.from(cand)).pub.equals(Buffer.from(want))) { seed = Buffer.from(cand); break; }
      } catch { /* not a key */ }
    }
    if (!seed) throw new Error(`the member's agent exported no secret matching ${fullVm} (pnm said ${raw.length} chars)`);
    state.personaKey = { did: personaDid, vm: fullVm, seed: seed.toString("hex") }; save();
  }
  const k = edKey(Buffer.from(state.personaKey.seed, "hex"));
  return { ...k, did: state.personaKey.did, vm: state.personaKey.vm };
}

async function memberCall(type, payload) {
  const k = await memberSigner();
  return post(signDoc(makeDoc(type, payload, k.did), k, { verificationMethod: k.vm }));
}

function payPayload(reference, target = TARGET, max = 4000) {
  return { cardId: state.cardId, groupId: state.groupId, reference, target, maxAmount: { amount: Number(max), currency: "USD" } };
}

async function newPayment(target, max) {
  const reference = `ap-${Date.now().toString(36)}`;
  const payload = payPayload(reference, target || TARGET, max || 4000);
  const r = await memberCall(`${PAY}pay/0.1`, payload);
  const details = r.body?.payload?.details ?? {};
  const h = details.stepUpHandoff;
  if (!h?.handle) throw new Error(`the community gave no step-up hand-off: ${r.status} ${JSON.stringify(r.body).slice(0, 900)}`);
  const exp = Math.min(Math.floor(Date.parse(h.expiresAt) / 1000), Math.floor(Date.now() / 1000) + 300);
  const from = env.VTC_DID.replace(/[&=#%]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
  const link = `https://link.trustoverip.org/t#_from=${from}&_id=${h.handle}&_exp=${exp}&_type=/vti/flow/step-up/0.1`;
  (state.payments ??= {})[reference] = payload; state.lastReference = reference; save();
  console.log(`REFERENCE=${reference}\nSTEP_UP_LINK=${link}\nEXPIRES=${exp}`);
}

const paymentState = (b) => b?.payload?.payment?.state ?? b?.payload?.state ?? b?.payload?.code ?? "unknown";

async function continuePayment(reference = state.lastReference) {
  const payload = state.payments?.[reference];
  if (!payload) throw new Error(`no payment ${reference}`);
  const r = await memberCall(`${PAY}pay/0.1`, payload);
  log(`continue ${reference}: ${r.status} ${JSON.stringify(r.body?.payload ?? r.body).slice(0, 400)}`);
  console.log(`STATE=${paymentState(r.body)}`);
}

async function paymentStatus(reference = state.lastReference) {
  for (let i = 0; i < 10; i++) {
    const r = await memberCall(`${PAY}status/0.1`, { cardId: state.cardId, reference });
    const st = paymentState(r.body);
    if (!["pending", "authorised", "authorized", "processing", "inFlight"].includes(st) || i === 9) {
      log(`status ${reference}: ${JSON.stringify(r.body?.payload ?? r.body).slice(0, 400)}`);
      console.log(`STATE=${st}`);
      return;
    }
    await new Promise((res) => setTimeout(res, 2000));
  }
}

async function approvers() {
  const r = await memberCall(`${PAY}approvers/list/0.1`, {});
  const list = r.body?.payload?.approvers ?? [];
  log(`approvers: ${JSON.stringify(r.body?.payload ?? r.body).slice(0, 400)}`);
  console.log(`APPROVERS=${list.length}`);
}

// --------------------------------------------------------------- main -----------------------------------
const [cmd, ...args] = process.argv.slice(2);
try {
  switch (cmd) {
    case "claim": await claim(); break;
    case "call": {
      const payload = args[1]?.startsWith("@") ? JSON.parse(readFileSync(args[1].slice(1), "utf8")) : JSON.parse(args[1] ?? "{}");
      const r = await adminCall(args[0], payload);
      console.log(JSON.stringify(r.body, null, 2));
      break;
    }
    case "setup-community": await setupCommunity(); break;
    case "admit": await admit(args[0]); break;
    case "reopen": await reopen(); break;
    case "group-add": await groupAdd(args[0]); break;
    case "member-key": { const k = await memberSigner(); console.log(`PERSONA_VM=${k.vm}`); break; }
    case "new-payment": await newPayment(args[0], args[1]); break;
    case "continue": await continuePayment(args[0]); break;
    case "state": await paymentStatus(args[0]); break;
    case "approvers": await approvers(); break;
    case "member-call": { const r = await memberCall(args[0], JSON.parse(args[1] ?? "{}")); console.log(JSON.stringify(r.body, null, 2)); break; }
    case "whoami": console.log(JSON.stringify({ admin: state.adminDid, passkey: state.passkey ? passkey().did : null, card: state.cardId }, null, 2)); break;
    default: console.error(readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(1, 32).join("\n")); process.exit(1);
  }
} catch (e) {
  console.error(`[lab-admin] ${cmd}: ${e.message}`);
  process.exit(1);
}
