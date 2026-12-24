/**
 * Which approval version answers a step-up, and the proof purpose it is signed for, decided in one place
 * (agent-payments-plan.md §3.2). The answer's builder, `proofPurposeFor` and the check of the returned proof take both
 * values from here; nothing else names the version or the purpose of an approval.
 *
 * Every identity is answered with `approve-response/0.7`, signed for `assertionMethod`: a member's persona DID has no
 * key assurance level (VTI-KEY-191), so 0.7 keeps working for it. A second version (0.8, for `authentication`, signed
 * through `vault/sign-trust-task/0.4`) is one more answer here when an identity at level 2 or 3 is claimed.
 *
 * @module trust-tasks/vtcApprover/approvalVersion
 */
import type { ProofPurpose } from '../documentProof'

export type ApprovalVersion = { responseType: string; proofPurpose: ProofPurpose }

/** The one version a community on the payments branch answers for a persona (VTI 97fda9813, step_up_response_tasks.rs). */
export const APPROVAL_0_7: ApprovalVersion = Object.freeze({
  responseType: 'https://trusttasks.org/spec/auth/step-up/approve-response/0.7',
  proofPurpose: 'assertionMethod',
})

/** The version and purpose an identity approves with. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function approvalVersionFor(_identity?: { did: string }): ApprovalVersion {
  return APPROVAL_0_7
}

/** Whether a document type is one of the approval versions, and so signed for the purpose that version names. */
export const approvalPurposeOf = (type: unknown): ProofPurpose | undefined =>
  type === APPROVAL_0_7.responseType ? APPROVAL_0_7.proofPurpose : undefined
