// node --test scripts/ci/endpoint-gate.test.mjs
// The store build's endpoint gate (scripts/ci/endpoint-gate.mjs): only mediators under keyring.tessero.network pass,
// and neither value is ever printed.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const script = fileURLToPath(new URL("./endpoint-gate.mjs", import.meta.url));
const run = (env) => {
  const r = spawnSync(process.execPath, [script], { env: { PATH: process.env.PATH, ...env }, encoding: "utf8" });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
};
const URL_OURS = "https://relay.keyring.tessero.network/invitation?oob=c2VjcmV0";
const DID_OURS = "did:webvh:QmTestOnlyScid:wallet.mediator.keyring.tessero.network";

test("our mediator and mailbox pass", () => {
  assert.equal(run({ MEDIATOR_URL: URL_OURS, MAILBOX_MEDIATOR_DID: DID_OURS }).code, 0);
  assert.equal(run({ MEDIATOR_URL: URL_OURS, MAILBOX_MEDIATOR_DID: "did:web:wallet.keyring.tessero.network:mediator" }).code, 0);
});

test("an empty mailbox is left to the mailbox gate", () => {
  assert.equal(run({ MEDIATOR_URL: URL_OURS, MAILBOX_MEDIATOR_DID: "" }).code, 0);
});

test("any other mediator URL is refused, without printing it", () => {
  for (const url of [
    "",
    "not a url",
    "https://credo-mediator.asml.berkmancenter.org/invitation?oob=c2VjcmV0",
    "http://relay.keyring.tessero.network/invitation",
    "https://evilkeyring.tessero.network/invitation",
    "https://keyring.tessero.network.example.org/invitation",
    "https://relay.keyring.tessero.network@example.org/invitation",
    "https://example.org/?x=relay.keyring.tessero.network",
  ]) {
    const r = run({ MEDIATOR_URL: url });
    assert.equal(r.code, 1, url);
    assert.match(r.out, /MEDIATOR_URL must be/);
    assert.doesNotMatch(r.out, /c2VjcmV0|berkmancenter|example\.org/);
  }
});

test("any other mailbox DID is refused, without printing it", () => {
  for (const did of [
    "did:webvh:QmScid:mediator-v2.asml.berkmancenter.org",
    "did:webvh:QmScid:dids.ic3.dev:keyring.tessero.network",
    "did:web:keyring.tessero.network.example.org",
    "did:peer:2.Vz6Mk",
  ]) {
    const r = run({ MEDIATOR_URL: URL_OURS, MAILBOX_MEDIATOR_DID: did });
    assert.equal(r.code, 1, did);
    assert.match(r.out, /MAILBOX_MEDIATOR_DID must be/);
    assert.doesNotMatch(r.out, /QmScid|berkmancenter|ic3|Vz6Mk/);
  }
});
