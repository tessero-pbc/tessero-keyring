#!/usr/bin/env node
// The store build's endpoint gate: refuse a build whose mediators are not Tessero's own.
//
// Reads two environment variables and never prints their values:
//   MEDIATOR_URL          the DIDComm v1 mediator's invitation URL (required)
//   MAILBOX_MEDIATOR_DID  the wallet mailbox's DID, did:webvh or did:web (empty is mailbox-gate.sh's business)
// Exit 0 = build may go on; exit 1 = refused.

const DOMAIN = "keyring.tessero.network";

const ours = (host) => host === DOMAIN || host.endsWith(`.${DOMAIN}`);

function urlHost(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.hostname : "";
  } catch {
    return "";
  }
}

// did:web:<host>[:path] and did:webvh:<scid>:<host>[:path]; a port is written %3A<port>.
function didHost(value) {
  const match = /^did:(?:web|webvh:[A-Za-z0-9]+):([a-z0-9.-]+)(?:%3A\d+)?(?::[A-Za-z0-9._%-]+)*$/i.exec(value);
  return match ? match[1].toLowerCase() : "";
}

const mediator = (process.env.MEDIATOR_URL ?? "").trim();
const mailbox = (process.env.MAILBOX_MEDIATOR_DID ?? "").trim();
const refused = [];
if (!ours(urlHost(mediator))) refused.push(`MEDIATOR_URL must be an https URL on a host under ${DOMAIN}`);
if (mailbox && !ours(didHost(mailbox))) refused.push(`MAILBOX_MEDIATOR_DID must be a did:webvh or did:web on a host under ${DOMAIN}`);

if (refused.length) {
  for (const line of refused) console.error(`❌ ${line}`);
  process.exit(1);
}
console.log(`✅ the build's mediators are under ${DOMAIN}`);
