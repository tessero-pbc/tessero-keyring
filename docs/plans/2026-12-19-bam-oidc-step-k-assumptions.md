# Step K assumptions: the wallet adds a sign-in service on consent (2026-12-19, BAM)

## Summary

<!-- plan-part: human -->

> **Human part.** For orientation only; the precision part below is what the implementation follows.

When the wallet meets a sign-in code from a service it has no record of, it now offers to add the service on a consent
screen. Nothing is sent to the service, and nothing is recorded, until the person agrees. The record is the persona's
sign-in vault entry on its agent, the same one the plan's manual step makes. This note collects the assumptions made.

<!-- plan-part: precision -->

> **Precision part.** The assumptions, with where, why and a same-tier fallback.

Source: `docs/05-design-notes/oidc-provider-plan.md` Step K and `oidc-provider.md` section 3 / G3 in the
verifiable-trust-infrastructure `oidc-0a` worktree. Rule: VTI-LNK-101, "For `sign-in`, a reader MUST act only for a
service already in its own records. For one that is not, it MUST send nothing to it until the person has added it to
those records."

What was investigated: the wallet's sign-in code (`packages/core/src/modules/trust-tasks/module/oobSignIn.ts`,
`signInSteps.ts`, `oobSignInAgent.ts`, `screens/SignIn.tsx`). `claimSignIn` already refuses an unmet sender with
`notAMember` before any network call, and the screen already dead-ends on it. Plan 1e step 2 names the record a
provider needs by hand: a VTA vault entry for the provider DID (`pnm vault upsert`). What was assumed is below.

| # | Assumption | Where | Why | Same-tier fallback |
|---|---|---|---|---|
| A1 | The wallet's "record" of a sign-in service is the persona's `did-self-issued` vault entry on its agent whose target is the service DID, made by `ensureSignInVaultEntry`. That is what the plan's manual step creates, and what `findIdentities` already reads as membership. No new record type. | `signInSteps.addService` | Reuses the one record the sign-in path already trusts; the plan's manual workaround and this change then produce the same state. | A local generic record (like community names) plus a vault entry made at sign-in time; costs a second store. |
| A2 | The entry is labelled `Keyring sign-in service · <DID>`, not `Keyring sign-in · <DID>`. | `KEYRING_SIGN_IN_SERVICE_LABEL` | `signInIdentitiesFrom` drops Keyring-made `Keyring sign-in · ` entries whose persona is not on this phone for that community; a consent-added record must not be dropped. | Match on a vault `targets`/tag field instead of the label, if the VTA gains one. |
| A3 | Identities offered to add the service for are the personas this phone holds on its linked agents (once each, any community, never an agent's own DID). The agent's own identity is not offered. | `addableIdentities` | The provider's allow list is per DID, and sign-in goes through a persona; the agent's own DID is excluded elsewhere (`agentOwnIdentity`). | Offer the agent's own DID too, once the provider's allow list is known to hold it. |
| A4 | The person picks the identity on the consent screen (first, the current agent's, by default); the choice is kept and the community picker is skipped. A phone with no persona cannot add a service; the screen says so. | `SignIn.tsx` | One decision, one screen; no way to add a service for no one. | Add a "create an identity" path from the screen. |
| A5 | The sender's DID document is read only after Add, never before (VTI-LNK-050 / 101: no resolution for an unmet sender before the person acts). It must carry `TrustTaskHTTPS` and `SignInPortal` and must not classify as a community, an agent or ambiguous (those are joined or linked). Otherwise `noSignIn` and nothing is recorded. Reading a DID host is not "sending to the service". | `signInSteps.addService` | Keeps Join and Link the only routes for communities and agents; refuses a sender that cannot sign anyone in before anything is written. | Skip the check and let the claim's own check refuse (leaves a useless record). |
| A6 | After Add the code is claimed straight away (no second confirm screen). | `SignIn.tsx onAdd` | The consent screen already names the host and the identity; the plan says "then proceed". | Return to the Confirm screen for a second Continue. |
| A7 | The offer is a button on the existing "not joined" screen, then a separate consent screen. Both are shown for every unmet sender, community codes included (Check and join stays). | `SignIn.tsx` | Existing tests and the community path stay unchanged; the wallet cannot tell a provider from a community before resolving. | Show the consent screen first for every unmet sender. |
| A8 | Strings: English written; French and Portuguese translated by the author, for review. Screen ids added, none renamed. | localization, `SignIn.ids.ts` | The screen tests require all three languages. | Ship English only and mark the others for translation. |
| A9 | Branch base is `origin/main` of `tessero-pbc/tessero-keyring` (the upstream mirror), per the request, not `release/tessero`. No open PR touched the sign-in code (open PRs checked 2026-12-19). | worktree `tessero-keyring-worktrees/signin-consent` | The change is shared wallet code. | Rebase onto `release/tessero`. |

Not covered: a real wallet against a real provider (plan task 1e is a lab run), the specification wording of G3 (only
if the maintainers read VTI-LNK-101 otherwise), and removing a service record again (no screen for it).
