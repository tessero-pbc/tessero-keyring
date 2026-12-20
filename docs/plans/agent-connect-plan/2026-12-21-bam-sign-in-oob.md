# 2026-12-21: one sign-in model on `auth/oob` for agents and websites, and a review of the agent control room plan's Keyring sign-in

Companion to [`../agent-connect-plan.md`](../agent-connect-plan.md). Not revised after it is applied. Brendan's side
(bam). It records why the plan gained its section 3.20, steps 7.32 and 7.33, the item 0.1(t) of step 7.1 and the
questions Q17 and Q18, decided by Brendan on 2026-12-21 as D72 and D73 (row 92 of the plan's review index), and it reviews how the agent control room plan
(tessero-pbc/tessero-keyring #40) handles "sign in with Keyring" and sessions. The control room plan's edits are listed
in section 6 and **not applied**: they belong to #40's branch and are Brendan's to decide (a decision this record does not cover).

## Summary
<!-- plan-part: human -->

> **Human part: for people deciding and reviewing.** What was concluded and what it asks for. The findings below are
> authoritative; if the two disagree, the findings win.

Brendan asked for an easy way to sign in with Keyring and stay signed in for a while, with a passkey and a Keyring
approval acceptable for risky steps. Keyring already signs people in to communities and the VTA Farm with VTI's
`auth/oob` ceremony: the browser shows a code and a number, Keyring scans, the person types the number and approves
with the phone's lock, and the person's VTA signs a grant tied to the browser's key, the site's origin and an end time.
The agent connect plan now says that this is the one model, and adds what is missing: signing in to a website that is
not a community, such as the control room's board, a "Your sign-ins" list with "Sign out" (P1), and approving a
website's risky step from Keyring (P2). Agent connect keeps its own pairing (D63), which already follows the same
pattern; VTI's `deviceEnrol` variant is not scheduled, because the VTA does not serve it and it allows one memory only.

The control room plan gets several things right, above all that every action is a separately signed, short-lived
request checked against the roster. Its Keyring sign-in has one serious flaw: its pairing link carries a one-time
bearer token, and whoever redeems the link first binds **their** DID to the link maker's roster entry, with no number
check. Its board sign-in is GitHub only, its 12-hour session has no idle, refresh, absolute-end, list or revoke rule,
and it accepts a VTA signature for high-risk requests as if it proved the phone's lock. Section 6 lists the edits.

**Decided by Brendan on 2026-12-21:** Q17 (D72: a sign-in lasts at most 7 days for a sign-in site, renewed while used and
ended after 12 idle hours; 12 hours for communities) and Q18 (D73: stay on D63). **Still to decide:** whether to apply
section 6's edits to #40.

<!-- plan-part: precision -->

> **Precision part: for implementers and agents.** Each finding with its evidence, the position it supersedes and the
> plan sections it changes. A bare `section n` means the agent connect plan's section n; "the control room plan" is
> `docs/plans/agent-control-room-plan.md` on #40's branch.

## 1. Sources and commits

- **Agent connect plan:** `origin/release/tessero` at `880e6a3d1` (the worktree's base). This is where D63 and its
  specification ([`2026-12-01-bam-4.md`](./2026-12-01-bam-4.md)) live; berkmancenter/keyring-wallet's `main`
  (`55b570e4`, 2026-12-16) does not carry D63 (it merged into that repository's `feat/agent-connect` with #1355,
  `85538c4c`, 2026-12-02).
- **Control room plan:** #40's worktree at `8e2d50818` (2026-12-20), sections 3.2, 3.5, 3.20, 3.22, 6.1 (flows A and
  F), 6.2 "Sign-in", steps 7.2, 7.7, 7.22, 7.23, section 11's rows on the pairing link and Pause, and companions
  `2026-12-18-bam.md` (finding 4) and `2026-12-20-bam.md`.
- **Specifications:** trustoverip/dtgwg-trust-tasks-tf `c06b01eb` (2026-12-20), `specs/auth/`: `oob/*` (latest
  request 0.3, claim 0.4, prove 0.7, identify 0.2, respond 0.4, grant 0.4, redeem 0.6, cancel 0.1; `_shared/0.2`
  `CONVENTIONS.md` and `TRIGGER-LINK.md`), `refresh` 0.2, `revoke-session` 0.4, `sessions/list` 0.1, `whoami` 0.1,
  `step-up/*` (start 0.2, approve-request and approve-response 0.7), `authenticate` 0.5. All draft.
- **VTI:** OpenVTC/verifiable-trust-infrastructure `main` `2646d0bf` (2026-12-20): `vta-service/src/operations/vault/oob_sign_in.rs`,
  `operations/keys/sign.rs`, `trust_tasks/auth.rs`, `trust_tasks/step_up.rs`, the VTC's `oob_tasks.rs`, `vti-oob-server`.
- **#354** (berkmancenter/keyring-wallet, open): `docs/specs/keyring-qr-and-links.md` at `864f9cce` (2026-11-10), read in
  full. **#1574** (open, `8e064f87`, 2026-12-04): a community passkey second factor after a wallet sign-in, depending on
  OpenVTC/verifiable-trust-infrastructure#3019 (open draft, a design note; nothing built). #723, #696 and #680 are issues,
  not pull requests. #1802 (open): open each DID's own mediator inbox on sign-in.
- **Keyring code** (read, not changed): `modules/trust-tasks/module/oobSignIn.ts`, `oobSignInAgent.ts` (`GRANT_LIFETIME_SECONDS`
  12 h), `farmSignIn.ts`, `triggerLink.ts`, `approvalRules.ts`, `vtaAgent.ts`; `modules/connected-agents/deviceEnrolDraft.ts`,
  `d63Flag.ts`, `vdc.ts` (`KEYS_SIGN_DOCUMENT_TASK`). The upstream facts were read by a research pass in source; nothing
  was run against a VTA, VTC or phone.

## 2. What `auth/oob` and its neighbours say (read)

- **Roles.** A starter (browser) with a fresh `K_b` sends `request` to the service; the approver (wallet) claims with a
  lock key `K_a`, sends `prove` carrying `identify` (signed by the member's DID for `authentication`, with
  `enteredNumber`), sees step 2 (`sessionKey`, `requester` with `sameNetwork`, `identifiedAs`, optional `signingScope`),
  then `respond` with the grant; authority reaches `K_b` only through `redeem`.
- **The grant (0.4).** `requestId`, `purpose`, `decision`, `sessionKey`, `approverKey`, `origin`, `contextDigest`; for
  `login` `sessionEndsAt` and optional `signingScope`; for `deviceEnrol` `aclScope` (exactly one context, role,
  capabilities, purposes, keys, `expiresAt`, label, consumer kind). The VTA signs it for `assertionMethod` only with a
  user-verification `consent/decision`, never the same `id` twice.
- **Lifetime.** No maximum for a `login` `sessionEndsAt`; the service ends the session at the earlier of it and its own
  limit (redeem 0.6). `deviceEnrol` caps `expiresAt` by `maxLifetimeDays` (365 hard, 30 by default). The VTA checks only
  that `sessionEndsAt` is ahead. The VTC stores it as the session's `not_after`, so refresh cannot pass it.
- **Number.** Two digits for `login`, four for `deviceEnrol`; drawn by the service at claim, shown only to the starter,
  typed on the approver; a mismatch declines. One claim, one proof, one decision, one redemption; claim and decision
  windows at most 180 s; `_exp` at most 300 s. Redeem over HTTPS sets `Secure; HttpOnly; SameSite=Lax` cookies.
- **Link.** `https://<link host>/t#_from=<service DID>&_id=<id>&_exp=<epoch>&_type=/vti/flow/sign-in/0.1`; no endpoint,
  purpose or origin; endpoints and the portal origin come from the service's DID document (`TrustTaskHTTPS`,
  `SignInPortal`). #354 adds: the contact must be in the wallet's records, by route A (host-named DID) or B
  (`did-configuration.json`); `did:key` and `did:peer` refused; a same-device click from another origin stops it.
- **Refresh 0.2.** Bearer refresh token, plus a proof by the bound session key when there is one; never past
  `absoluteExpiresAt`; access tokens 5 minutes to 1 hour; no idle rule in the specification.
- **revoke-session 0.4:** exactly one of `sessionId`, `all`, `subject`, with a proof; `revokedCount`, 0 is success.
  **sessions/list 0.1:** sessions with `id`, `subject`, `issuedAt`, `expiresAt`, optional `absoluteExpiresAt`, `sessionKey`.
- **Step-up 0.7.** The relying party sends `approve-request` (subject, session, challenge, reason, `targetAcr`, accepted
  evidence, approvers, `ttlSeconds`); the approver answers `approve-response` with a DID proof (`assertionMethod`) or a
  WebAuthn assertion; "a delegated key's proof never counts". A `signingScope` document never satisfies a step-up.
- **The VTA.** Never an `auth/oob` service; signs `identify` and the `login` grant as the approver's VTA and refuses
  `deviceEnrol`. Serves `auth/refresh/0.2`, `sessions/list/0.1`, `revoke-session/0.2` and `0.3`, `whoami/0.1`; mints
  `approve-request/0.5`, verifies `approve-response/0.7`. `keys/sign-document` (0.1 to 0.6) signs any JSON document that
  names its signer in `issuer` or `controller` and has no `proof`, only as that DID, with `SignDocument`; it refuses
  `auth/oob/identify`, `auth/oob/grant` and `auth/signing-key/authorize`; it takes `challenge` and `domain`.

## 3. Review of the control room plan's Keyring sign-in and sessions

### 3.1 What it already gets right

- **Authority is per request, not per session.** Only a signed request (section 3.5 there) changes what an agent does;
  each names `recipient` (the service's VID) and `payload.team`, expires within 10 minutes, is seen once, and is checked
  again by the runner against its own roster chain. That is the relying-party binding and replay protection `auth/oob`
  gives a grant, applied to every action. (verified, read)
- **The roster decides access** after any authentication: a DID or GitHub login on no roster entry gets no session.
  (verified)
- **High-risk types need a fresh proof**, never a session; passkey proofs check `rpId`, origin, `webauthn.get` and the
  user-verified flag. (verified)
- **The service holds no GitHub token**; the pairing token is stored hashed, never logged; HTTPS only. (verified)
- **Pause asks nothing more, Resume and Revoke ask for the lock**, matching the low-risk and high-risk split Brendan
  proposed. (verified)

### 3.2 Findings

| # | Finding | Rating | Verified or inferred |
|---|---|---|---|
| R1 | **The pairing link is a bearer token that binds the redeemer's DID to the link maker's roster entry.** Section 3.20 there: the link carries the service address and a one-time token; `POST /pair` "stores the DID on the roster entry of the person who made the link". Whoever redeems it first within 5 minutes (a photographed QR on a shared screen, a relayed link) attaches **their** DID to the maker's entry and from P1 signs requests that verify as that person (section 3.5's third proof kind checks the DID the roster lists). Nothing shows the maker that a phone scanned, and there is no number. `auth/oob` moves nothing secret and makes the starter's number the binding. Persisting beyond a session, it is worse than the relay residual every QR sign-in has. | important | verified (read); the attack is inferred from the text |
| R2 | **There is no "sign in to the board with Keyring".** The board signs in with GitHub only (section 3.22, step 7.2, web mockup 11); Keyring only connects itself to read `GET /agents`. Brendan's requirement and his direction (sign-in on `auth/oob`, GitHub as fallback) are not met. | important | verified |
| R3 | **The session rule is incomplete.** Keyring's session: 12 hours, "renewed by a new challenge"; the board's GitHub session: no lifetime stated ("renewed by sign-in", Flow A). No idle end, no refresh semantics, no absolute end, no binding to a key (a cookie or bearer alone), no list of sessions and no revoke for a person; a restart drops them all (section 3.3 there). `auth/oob` plus `refresh` 0.2 give an absolute end (`sessionEndsAt`), a refresh bound to `K_b`, and `sessions/list` and `revoke-session`. | important | verified |
| R4 | **A VTA signature counts as a high-risk proof, but proves no user verification.** Section 3.5 there accepts the Keyring `DataIntegrityProof` (`keys/sign-document/0.1`) for high-risk types beside a passkey. The "app's step-up" is local; `keys/sign-document` needs only the `SignDocument` capability, so the service and runners cannot tell a Resume signed after Face ID from a Pause signed without it, nor from any signature Keyring's administrator session asks for. A passkey's user-verified flag is checkable; a DID proof is not (the same holds for a step-up `approve-response` with a DID proof). | important | verified (read in source at `2646d0bf` that `keys/sign-document` has no user-verification gate); impact inferred |
| R5 | **The DID challenge has no stated audience.** `POST /pair` "answers with a challenge" that the VTA signs; nothing says the signed document names the service's VID and origin, or that Keyring shows the origin. A service could pass another service's challenge to Keyring. `keys/sign-document` takes `challenge` and `domain`; `authenticate` 0.5 defines the shape. | minor | verified (text), inferred (attack) |
| R6 | **The address comes from the link**, where Keyring's sign-in takes endpoints only from the service's verified DID document (`oobSignIn.ts`, #354). The approval screen F0c shows "Connect to <team>?", a name the service supplies, not a verified origin. | minor | verified |
| R7 | **A second link format**, "the scheme Keyring already registers for connect links", where #354 keeps one format with the flow in `_type`. | minor | verified |
| R8 | **Stale citation of agent connect.** Section 3.20 there and `2026-12-18-bam.md` finding 4 say agent connect's code is an `auth/oob` link with `_from` the owner's VTA DID. That is D48; the current pairing is D63 (`/vti/flow/agent-connect/0.2`, `_from` the agent's `K_t`, `_m`, `_n`; no VTA). The conclusion (it does not fit the control room) still holds. | minor | verified |
| R9 | **`keys/sign-document/0.1` on a non-credential** is assumed to work. Read in source: it signs any document naming its `issuer` (`operations/keys/sign.rs`); measured only on a credential (agent connect section 2.3 item 5). The spike 0.1(t) settles it. | minor | verified in source; not measured |
| R10 | **GitHub sign-in is fine as the fallback**, and P0 can keep it: a Keyring board sign-in needs agent connect's step 7.32 (P1) for a non-community site, so it fits the control room's P1, with GitHub as the same-tier fallback. | minor | inferred |

### 3.3 Contradictions between the three documents

- Control room section 3.20 versus agent connect section 3.2 under D63 (R8).
- Control room section 3.20's link versus #354's one format (R7).
- #354 requires a known contact for `sign-in`; the control room service is not a community, so Keyring as built refuses
  its link. Agent connect step 7.32 resolves this with a sign-in site admitted on first use (decision 3).
- Control room section 3.20's 12-hour session versus agent connect's new Q17 (7 days for a sign-in site).

## 4. Decisions (1 and 2 decided by Brendan on 2026-12-21; 3 and 4 recommended)

**Decision 1 (plan §11 Q18): agent connect stays on D63; `deviceEnrol` is not scheduled.** Decided by Brendan on 2026-12-21 (D73).
- Pros: specified and partly built (`d63Flag.ts`); the same protections as `auth/oob` (the starter shows the number,
  one claim, one try, "a phone scanned this code"); binds any number of memories (D31); allows "Keep it connected" (D42);
  waits on nothing from VTI.
- Cons: two ceremonies in Keyring (D63 and the website sign-in); D63's three messages are this project's own.
- Against `deviceEnrol`: the VTA refuses it and is never an `auth/oob` service (`2646d0bf`); `aclScope` names exactly one
  context and caps `expiresAt` at 365 days (30 by default); four digits against D63's six.

**Decision 2 (plan §11 Q17): sign-in lifetime by kind of service.** Decided by Brendan on 2026-12-21 (D72): a sign-in site gets `sessionEndsAt` 7
days ahead (the absolute end), silent refresh bound to `K_b`, 12 idle hours end it; a community keeps 12 hours.
- Pros: a week without signing in, as Brendan asked; a stolen cookie cannot renew without the browser's key; no change
  for communities, whose VTC also applies its own limit.
- Cons: two lifetimes; a week-long grant outlives a lost laptop unless signed out ("Your sign-ins" makes that one tap).
- Alternatives: 12 hours everywhere (a daily sign-in on the board); 7 days everywhere (changes every community's sign-in
  unasked). Brendan's proposal (12 hours refreshed while active, cap 7 days) is the decision, with "12 hours"
  read as the idle end; a session used daily lasts the week.

**Decision 3: admit a sign-in site on first use.** Recommended: a `sign-in` link from a host-named or
domain-proved DID whose document lists `SignInPortal` and `TrustTaskHTTPS` is accepted the first time with "First
sign-in to <origin>", then recorded.
- Pros: one scan from the board, no setup; the origin shown is the one the DID document proves.
- Cons: departs from #354's known-contact rule for the first sign-in.
- Fallback, same tier (P1): keep #354's rule; the site is added once from its own "Connect Tessero Keyring" link.

**Decision 4: a website's step-up is a P2 Keyring approval, with the site's passkey as the alternative.** Recommended.
- Pros: Brendan's "passkey plus Keyring approval" both available; a passkey proves user verification to the site.
- Cons: a DID-signed `approve-response` does not prove the phone's lock; a site that needs that proof uses the passkey.

## 5. Assumptions, collected

1. The `agent-connect` flow may stay outside #354's list of flows. Fallback: none needed (an optional ask to #354).
2. #354's authors accept admitting a sign-in site on first use. Fallback: the site is added once from its own link.
3. A site accepts `auth/revoke-session` 0.4 by `subject` from the person's own DID. Fallback: Keyring removes the row and
   tells the person to sign out on the site; the session ends at the grant's end.
4. A site accepts a DID-signed `approve-response` as step-up evidence. Fallback: the site's own passkey step-up.

Each is stated where it is used, in plan §3.20.

## 6. Edits the control room plan needs (not applied)

1. **Section 3.2, "A person" row:** add the Keyring board sign-in (a session for the browser's `K_b`, granted through
   `auth/oob` by the person's VTA) and say the DID is learnt from `identify`, not from a link token; "The sign-in App" row
   becomes the fallback.
2. **Section 3.20, "Connect" and "Sign-in":** replace the pairing link, `POST /pair` and `POST /auth/did` with (a) the
   board's own `sign-in` link, the board as starter, the control room service as the `auth/oob` service (its `did:web`
   document listing `SignInPortal` and `TrustTaskHTTPS`; `vti-oob-server` reusable, inferred), the roster matched on the
   persona DID in `identify`; (b) linking a DID to a roster entry as an `auth/oob` sign-in run from a board already
   signed in with GitHub, with the number, so no bearer token exists (fixes R1); (c) Keyring reading `GET /agents` with
   its own session from `auth/authenticate` 0.5, the challenge naming the service's VID and origin (`challenge`,
   `domain`; fixes R5), refreshed with `auth/refresh` 0.2. The Keyring side is agent connect step 7.32.
3. **Section 3.20 and 3.22, the session rule:** the grant's `sessionEndsAt` (7 days, per agent connect Q17), 12 idle
   hours, access tokens at most 1 hour, refresh bound to `K_b` (a non-extractable browser key), `Secure; HttpOnly;
   SameSite=Lax` cookies; the same idle and absolute ends for a GitHub session; "Signed in on" on the board's More page
   with revoke (`auth/sessions/list` 0.1, `auth/revoke-session` 0.4).
4. **Section 3.5, proofs:** a Keyring `DataIntegrityProof` stays accepted for `pause`, `resume`, `stop`; for the
   high-risk types require a passkey, or a Keyring `auth/step-up` approval with the stated non-claim that it shows no
   user verification (R4). Name the spike (agent connect 0.1(t)) as the condition for the Keyring proof.
5. **Section 3.22, routes:** remove `/me/pairing-links`, `/pair`, `/auth/did`; add the `auth/oob` service tasks at the
   VTC-served versions (request 0.2, claim 0.4, prove 0.6, respond 0.4 with grant 0.4, redeem 0.2, cancel 0.1), `auth/refresh/0.2`,
   `auth/sessions/list/0.1`, `auth/revoke-session/0.4`, `auth/step-up/*`, and the DID document.
6. **Section 6.2 "Sign-in", web mockup 11 (to redraw), Flow A row A0:** "Sign in with Tessero Keyring" with the code and
   the number first, "Other ways to sign in: GitHub" below; the not-on-roster state unchanged.
7. **Section 6.1 Flow F (F0 to F1n), section 6.3 Keyring screens, mockup F0c (to draw):** the approval shows the
   verified origin, not "Connect to <team>?" (R6); "This link has expired." stays.
8. **Steps:** 7.2 (P0) keeps GitHub and drops the pairing link; a new or moved P1 step carries the Keyring board sign-in
   with its acceptance (number, origin, refresh, idle and absolute ends, list, revoke), GitHub as same-tier fallback;
   7.7 verifies the proof rules of edit 4; 7.22 connects with `auth/authenticate`, no link token; 7.23 sends high-risk
   requests through step-up or leaves them on the board.
9. **Section 8.1** rows `test/pairing.test.ts`, `test/signin-did.test.ts`: replace with `auth/oob` service tests (one
   claim, one proof, number mismatch, windows, a grant for another origin refused, refresh past the end refused).
10. **Section 9 and the threat model:** QR relay, the removed bearer token, session theft and `K_b` binding.
11. **Section 11** rows on the pairing link and on Pause without a prompt; `2026-12-18-bam.md` finding 4 superseded
    in a new dated companion there, not edited.

## 7. What changed in the agent connect plan, and the test plan

- Section 3.20 (new), section 1.1 (P1 and P2 sentences), section 2.1 (one fact row), section 2.6 (`auth/oob` row),
  section 6 ("Sign-in screens", copy for screens to draw; no existing mockup changes, so none is listed to redraw),
  step 7.1 0.1(t) and its gating, steps 7.32 (P1) and 7.33 (P2), section 7.0 (tiers, P2 list, graph, stack table now
  of 33), section 9 (a threats bullet), section 11 (Q17, Q18, decided as D72 and D73), section 12 (row
  92), the Overview (one paragraph, two decisions, three test rows).
- Not changed, though stale and outside this change's scope: the Overview's first paragraph and the first sequence
  diagram still describe D48's `auth/oob` `deviceEnrol` pairing; section 3.2 already says D63 replaces it once built.
- Q17 and Q18 take the next free numbers on `release/tessero`; another branch may claim them, and the one applied second
  renumbers. Their decisions are D72 and D73.
- Tests added: 0.1(t) on the lab (recorded, P0); jest and a lab run with the control room board for 7.32 (P1); jest and
  a lab run for 7.33 (P2).

## 8. Verified versus assumed

- **Verified by reading** (source or specification at the commits of section 1): every fact of section 2; the control
  room plan's text behind R1 to R9; Keyring's code named in plan §3.20.
- **Inferred:** the attacks in R1, R4 and R5; that `vti-oob-server` can serve a non-VTC board; that a Keyring board
  sign-in belongs in the control room's P1.
- **Assumed:** the four assumptions of section 5.
- **Not measured:** nothing here was run; 0.1(t) is the first measurement.
