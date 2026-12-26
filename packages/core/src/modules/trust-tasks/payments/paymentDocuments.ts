/**
 * The documents agent payments sends as the member, unsigned: the member's agent signs each one as the identity
 * (`withIdentityAgent`, agent-payments-plan.md §3.2). Every one is marked for the payments switch, never the
 * administrators' approver.
 *
 * The addresses are upstream's, provisional (`vti-specs-payments/README.md`): one constant each, read again at each
 * stage (VTI-Q81).
 *
 * @module trust-tasks/payments/paymentDocuments
 */
import { utils } from '@credo-ts/core'

import { wireTimestamp } from '../documentProof'
import { StatementError, takeEnrolmentOf } from '../vtcApprover/approverStatement'
import { outgoing, type About, type Outgoing } from '../vtcApprover/outgoing'

const COMMUNITY = 'https://trust-tasks.affinidi.com/spec/payments/community'

export const PAYMENT_TYPE = {
  enrolStart: `${COMMUNITY}/approvers/enrol/start/0.1`,
  enrolFinish: `${COMMUNITY}/approvers/enrol/finish/0.1`,
  list: `${COMMUNITY}/approvers/list/0.1`,
  revoke: `${COMMUNITY}/approvers/revoke/0.1`,
  mine: `${COMMUNITY}/mine/0.1`,
  status: `${COMMUNITY}/status/0.1`,
  /** The one operation a payment step-up may be for, matched exactly, version included (§3.5 step 4). */
  pay: `${COMMUNITY}/pay/0.1`,
} as const

/** The community's group read, for the group's name on K5a (§3.5 step 5). */
export const GROUP_SHOW_TYPE = 'https://trusttasks.org/spec/vtc/groups/show/0.1'

export type Place = { communityDid: string; identityDid: string }

function request(type: string, about: Omit<About, 'use'> & Place, payload: Record<string, unknown>, now: number) {
  return outgoing(
    {
      id: `urn:uuid:${utils.uuid()}`,
      type,
      issuer: about.identityDid,
      recipient: about.communityDid,
      issuedAt: wireTimestamp(new Date(Math.floor(now / 1000) * 1000)),
      payload,
    },
    { ...about, use: 'payments' }
  )
}

const at = ({ communityDid, identityDid }: Place) => ({ communityDid, identityDid })

/** Open an enrolment of a payment approver (§3.4 step 2). */
export const enrolStartRequest = (place: Place, now: number = Date.now()): Outgoing =>
  request(PAYMENT_TYPE.enrolStart, at(place), {}, now)

/** Finish it, only with the statement signed for it, once (§3.4 step 4). */
export function enrolFinishRequest(statement: Record<string, unknown>, label: string, now: number = Date.now()) {
  const enrolment = takeEnrolmentOf(statement)
  if (!enrolment) throw new StatementError('otherStatement')
  const { communityDid, subject: identityDid, enrollmentId, approverDid, expiresAt } = enrolment
  return request(
    PAYMENT_TYPE.enrolFinish,
    { communityDid, identityDid, expiresAt, approver: { did: approverDid, use: 'enrol' } },
    { enrollmentId, approverDid, label, statement },
    now
  )
}

/** The member's payment approvers at the community (up to five). */
export const listRequest = (place: Place, now: number = Date.now()) => request(PAYMENT_TYPE.list, at(place), {}, now)

/** Remove one of the member's own payment approvers, named by its DID. */
export const revokeRequest = (place: Place, approverDid: string, now: number = Date.now()) =>
  request(PAYMENT_TYPE.revoke, at(place), { approverDid }, now)

/** The cards the member may spend with: label, brand and last four for K5a. */
export const mineRequest = (place: Place, now: number = Date.now()) => request(PAYMENT_TYPE.mine, at(place), {}, now)

/** Where one payment stands (§3.6, "After the answer"). */
export const statusRequest = (place: Place, which: { cardId: string; reference: string }, now: number = Date.now()) =>
  request(PAYMENT_TYPE.status, at(place), { cardId: which.cardId, reference: which.reference }, now)

/** One group, by id, as the member may see it. */
export const groupShowRequest = (place: Place, groupId: string, now: number = Date.now()) =>
  request(GROUP_SHOW_TYPE, at(place), { groupId }, now)
