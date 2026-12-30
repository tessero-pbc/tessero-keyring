# HCP step 8 assumptions: the wallet adds a new sign-in service (2026-12-19, BAM)

## Summary

<!-- plan-part: human -->

> **Human part.** For orientation only; the precision part below is what the implementation follows.

A sign-in code from an app the wallet has not met now meets §3.7 of the native HCP developer note. The first screen says
where the code claims to be from and that nothing has been checked or sent. "Check it" reads and verifies the app's DID
and shows its portal host. "Continue" makes an identity only for that app, adds the app to the phone's records, and goes
on to the number and approval screens. A host that breaks the host rules, or a DID that does not verify, ends at "not
checked" with nothing sent. A refusal keeps the app and identity and lets the person copy the identifier. A joined
community behaves as before. This note collects what was investigated and assumed. It replaces the consent screen of
step K (`2026-12-19-bam-oidc-step-k-assumptions.md`, A3-A7), which let the person pick an existing identity.

<!-- plan-part: precision -->

> **Precision part.** The assumptions, with where, why and a same-tier fallback.

Source: `docs/05-design-notes/native-hcp-developer.md` section 3.7 and the plan's Step 8 acceptance list, in the
verifiable-trust-infrastructure `hcp-int` worktree. Spec rules, read from `dtgwg-vti-spec` `origin/main`
(`spec/07a-links.md`): VTI-LNK-060 (host rules), -101 (act only for a service in the reader's records), -102, -118,
-119, -120, -122. Base: `feat/add-signin-service-on-consent` (step K), whose `origin/main` base was current on
2026-12-19.

## What was investigated (read in the code and spec, not assumed)

- Step K already had: a consent screen, a vault entry as the record (`ensureSignInVaultEntry`, label
  `Keyring sign-in service · <DID>`), and `claimSignIn` refusing an unmet sender with `notAMember` before any network
  call. The delta to 3.7 was: the "unchecked" screen before any resolution, the check itself with the host rules, the
  new-app screen with host and path, minting the persona on Continue (step K let the person pick an existing one),
  the refused screen with a copyable identifier, and the expired-claim ending.
- No VTI-LNK-060 check existed for sign-in endpoints. `triggerLink.ts` already applies the host rules to the link host
  (`readHost`, `hostMeetsRules`); this step reuses `readHost` for the portal, the Trust Task endpoint and the DID's
  domain segment (`serviceCheck.ts`).
- The sign-in flow accepts only `did:webvh`, `did:web` and `did:webs` contacts (`triggerLink.ts` `allowedVidTypes`). All
  name their host, so they qualify by route A (VTI-LNK-119) and the domain-linkage fetch of route B (VTI-LNK-120) is
  never reached. A contact of another method is refused as `unsupported-vid` by the existing trigger reading, before any
  screen. So route B is not implemented, and cannot be needed until the trigger accepts another method.
- `serviceEndpointOfType` already refuses an endpoint that is not `https` on a host meeting the host rules (no port, no
  userinfo, no IP, no local name), for every claim, communities included, so a bad portal or Trust Task host already
  stopped a claim as `noSignIn` before a post. What this step adds is the same check at "Check it" (so the person never
  reaches Continue), the DID's own host (VTI-LNK-060), and the "not checked" wording.
- A persona is made by `VtaClient.ensurePersona({ communityDid })`, the call a join uses; it reuses a persona already
  recorded for that (agent, DID), so a repeat Continue or a next try never mints twice. A mint is idempotent at the
  VTA through a saved key (`mintOnce`).
- The claim's 120 seconds: `claimSignIn` reads the code's `_exp` first, with no network, so a code that ran out while
  the identity was made is refused `expired` before anything is sent. The record is made before the claim, so it stays.

## Assumptions

| # | Assumption | Where | Why | Same-tier fallback |
|---|---|---|---|---|
| B1 | The identity is a persona minted on the person's current agent (else the first linked), with `ensurePersona({ communityDid: <service DID> })`: the same context, DID host and idempotent mint as a joined community's persona, keyed by the service DID where a community's is keyed by the community DID. The persona record therefore sits in the identity store beside community personas. | `signInSteps.addService` | The note says "in the context and on the DID host it uses for a joined community's persona". Reusing the call keeps one mint path and one reuse rule. | Mint with a service-specific label and `personaBaseUrl`, or keep a separate store of service personas, if listing the service's persona among communities proves confusing in My Agent (not run: no phone). |
| B2 | A mint that succeeds followed by a vault-entry failure leaves the persona on the agent and records nothing for the service. The persona is reused on the next try. "Adds nothing" is read as: no service record, no sign-in. | `addService` | The mint is idempotent and the persona is private to this one app. | Roll the mint back, if the VTA offers a delete for a persona. |
| B3 | A "refusal" is a `refused` answer to the identity step of an app added on consent (reason `refused`, which is every unlisted error code including `auth/oob:notAuthorized`). Only for an identity whose vault entry carries the service label (`addedApp`). A joined community's refusal keeps its words and shows no identifier. | `identifyAndProve` in `agentSignInSteps` | "Refused" is the one case where the wallet cannot tell not-on-the-list from another refusal, so the copy says "if". A flag from the entry label means the next code from the same app, seen as a member, still shows the refused screen. | A distinct `notAuthorized` reason in `REFUSALS`, if community refusals may change their words. |
| B4 | The unchecked screen is shown for every sender with no record, when the steps can check (`checkService`). The old "not joined" screen and its "Check and join" is what a community or agent shows after "Check it" (`notService`). A phone-linked agent's `olderAgents` hint stays on that screen. Steps that cannot check keep the old screen. | `SignIn.tsx` | 3.7: "keeps the 'join first' message, now after 'Check it'". | Show "join first" first and "Check it" second. |
| B5 | A community is told apart by its DID document: any of `VTCRest`, `VTCStatusList`, `VTARest` is not a service (`classifyDidDocument`). Service means: a sign-in portal and Trust Task endpoint, and none of those. Both the check and Continue re-read the document, so what is shown is what is minted for. | `readService` | Matches step K's rule (A5 there) and the note's assumption. | Offer "add" for both. |
| B6 | The host rules for a service (portal, Trust Task endpoint and the DID's domain) apply at three points: "Check it", Continue (the document is read again), and every later claim of a sender that is not a community or agent (a wrapped resolver). A joined community's claim is not held to them, so it behaves as before. | `readService`, `serviceAwareResolver` | The spec applies the rules to every endpoint a reader contacts; a recorded service whose document later changes must send nothing. Community behaviour is the step's stated invariant. | Apply the rules to communities too (changes development setups on localhost). |
| B7 | Failure words: three new reasons, `appNotChecked`, `mintFailed`, `appRefused`, with English as the note words. French and Portuguese are translated by the author, for review. Old consent-screen strings and test ids of step K were removed from the locale files; the old ids remain in `SignIn.ids.ts` (ids are never renamed). | localization, `SignIn.ids.ts` | The screen tests require all three languages. | English only, marked for translation. |
| B8 | "The app and identity were kept. Scan a new code to try again." is shown with an expired code or a refusal of an added app, and not with a mint failure. | `SignIn.tsx` | These are the two endings 3.7 says keep the app. | Fold the sentence into each ending's own words. |
| B9 | The delegation rule of 3.7 ("a requested delegation (`signingScope`) is refused for an app added this way") is not in step 8's acceptance list and is not implemented here. | not done | No test bullet; the review screen shows a requested scope in words as before. | Refuse in `identifyAndProve` when `addedApp` and a scope is requested; a small change once the plan lists it. |

Not covered (cannot be run here): a phone, a real VTA mint, a real service on the allow list, the copy button on a real
clipboard, French and Portuguese wording review. The step 8 fallback (a hand-made vault entry) remains as the plan says;
a lab run of it is still owed.
