/**
 * Adding this phone as the member's payment approval device at a community, listing the member's devices there and
 * removing one (agent-payments-plan.md §3.4, Flows A, C and F).
 *
 * Every document is signed as the member by the member's agent (§3.2), inside one session, and sent to the community
 * directly. The order is `enrolFlow.ts`'s: make or reuse the key, mark it sent, sign the statement (the biometric),
 * finish, check the community's signed answer, mark it enrolled.
 *
 * @module trust-tasks/payments/paymentEnrol
 */
import type { Agent } from '@credo-ts/core'

import { ApproverKeyError, type ApproverKeys } from '../vtcApprover/approverKey'
import { signEnrolStatement, type Enrolment } from '../vtcApprover/approverStatement'
import { sendToTheCommunity, type CommunityReader } from '../vtcApprover/communityPost'
import { isObject, readCommunityReply, type CommunityReply } from '../vtcApprover/communityReply'
import { withIdentityAgent } from '../vtcApprover/identitySignature'
import { readHolds } from '../vtcApprover/linkReads'
import type { Outgoing } from '../vtcApprover/outgoing'
import type { SignedDocument } from '../vtcApprover/signedDocument'

import {
  enrolFinishRequest,
  enrolStartRequest,
  listRequest,
  PAYMENT_TYPE,
  revokeRequest,
  type Place,
} from './paymentDocuments'
import type { PaymentMember } from './paymentMember'

/** What adding this phone came to. Each names the frame it shows (§6.1, Flow A). */
export type PaymentEnrolResult =
  /** Bound: K4a (A5 when it started from a scan). */
  | { kind: 'enrolled'; approverDid: string }
  /** This phone is a device there already, found on the phone before anything was sent: K4c. */
  | { kind: 'alreadyHere' }
  /** Five devices already: K4b. */
  | { kind: 'tooMany' }
  /** The community refused it: A4e, with its code. */
  | { kind: 'notAdded'; code?: string }
  /** Sending began and nothing can be checked; the key stays sent, so a retry uses it again: A4e. */
  | { kind: 'mayHaveGone' }

/** Everything an enrolment, a list or a removal needs: the phone's member there and its means of asking. */
export type PaymentsAt = {
  agent: Agent
  member: PaymentMember
  keys: ApproverKeys
  communities: CommunityReader
  clock?: () => number
}

/** Why nothing was asked of anyone: the stored links could not be read. */
export class PaymentLinksUnread extends Error {
  constructor() {
    super('agent payments: the stored links could not be read')
    this.name = 'PaymentLinksUnread'
  }
}

const placeOf = (member: PaymentMember): Place => ({ communityDid: member.communityDid, identityDid: member.did })
const identityOf = ({ vtaDid, did, contextId, entryId }: PaymentMember) => ({ vtaDid, did, contextId, entryId })

/** One document, signed as the member, sent once, and the community's signed answer to it. */
async function exchange(
  signOne: (document: Outgoing) => Promise<SignedDocument>,
  document: Outgoing,
  replyType: string,
  place: Place,
  { keys, communities, clock = Date.now }: Pick<PaymentsAt, 'keys' | 'communities' | 'clock'>
): Promise<CommunityReply> {
  const signed = await signOne(document)
  const id = typeof signed.id === 'string' ? signed.id : ''
  const threadId = typeof signed.threadId === 'string' ? signed.threadId : undefined
  const answer = await sendToTheCommunity(signed, { communities, keys, clock })
  return readCommunityReply(
    answer,
    { replyType: `${replyType}#response`, id, ...(threadId ? { threadId } : {}) },
    place,
    communities
  )
}

/** The enrolment a signed `enrol/start` answer opens, or nothing if it is not one. */
function enrolmentOf(payload: Record<string, unknown>, place: Place): Enrolment | undefined {
  const { enrollmentId, challenge, audience, expiresAt } = payload
  if (typeof enrollmentId !== 'string' || !enrollmentId || enrollmentId.length > 256) return undefined
  if (typeof challenge !== 'string' || challenge.length < 16 || challenge.length > 512) return undefined
  if (audience !== place.communityDid || typeof expiresAt !== 'string') return undefined
  const expires = Date.parse(expiresAt)
  if (!Number.isFinite(expires)) return undefined
  return { subject: place.identityDid, communityDid: place.communityDid, challenge, enrollmentId, expiresAt: expires }
}

const ALREADY_BOUND = 'payments:approverAlreadyBound'

/** The approvers the community lists for the member, by DID, or nothing when its answer can't be read. */
async function listedDids(
  signOne: (document: Outgoing) => Promise<SignedDocument>,
  at: PaymentsAt
): Promise<PaymentApproverRow[] | undefined> {
  const place = placeOf(at.member)
  const reply = await exchange(signOne, listRequest(place, (at.clock ?? Date.now)()), PAYMENT_TYPE.list, place, at)
  return reply.kind === 'response' ? approverRowsOf(reply.payload.approvers) : undefined
}

/**
 * Add this phone as the member's payment approval device at the community. The biometric asks with the words in
 * `prompt`; `label` is "{{appName}} — {{model}}", never the device's own name (§3.3, §9).
 */
export async function enrolPaymentApprover(at: PaymentsAt, label: string, prompt: string): Promise<PaymentEnrolResult> {
  const { agent, member, keys, clock = Date.now } = at
  const place = placeOf(member)
  // Locally first (§3.4 step 1): a live record of this phone's there answers before anything is sent.
  if (await keys.enrolledAt(place, 'payments')) return { kind: 'alreadyHere' }
  if (!(await readHolds(agent, keys))) throw new PaymentLinksUnread()

  return withIdentityAgent(
    agent,
    member.communityDid,
    identityOf(member),
    { keys, clock, gatedBy: 'payments' },
    async (signOne) => {
      // Which key: a new one, unless one an unfinished payments enrolment left (`toEnrol`); that one is never replaced.
      let approverDid = await keys.toEnrol({ ...place, vtaDid: member.vtaDid, madeFor: 'payments' })
      const records = await keys.records()
      const left = records.find((r) => r.did === approverDid)
      if (left?.state === 'sent') {
        // It may be bound already: the community's own list says (§3.4 step 1).
        const listed = await listedDids(signOne, at)
        if (listed?.some((row) => row.approverDid === approverDid)) {
          await keys.markEnrolled(approverDid)
          return { kind: 'enrolled', approverDid }
        }
      }

      for (let attempt = 0; attempt < 2; attempt++) {
        const start = await exchange(signOne, enrolStartRequest(place, clock()), PAYMENT_TYPE.enrolStart, place, at)
        if (start.kind === 'error') {
          return start.code === 'payments:tooManyApprovers'
            ? { kind: 'tooMany' }
            : { kind: 'notAdded', code: start.code }
        }
        const enrolment = start.kind === 'response' ? enrolmentOf(start.payload, place) : undefined
        if (!enrolment) return { kind: 'mayHaveGone' }

        // From here the community may have bound it: the key is kept until that is known.
        await keys.markSent(approverDid)
        const approver = await keys.signer(place, approverDid, 'enrol', prompt, 'payments')
        const statement = await signEnrolStatement(enrolment, approver, clock, 'payments')
        const finish = await exchange(
          signOne,
          enrolFinishRequest(statement, label, clock()),
          PAYMENT_TYPE.enrolFinish,
          place,
          at
        )
        if (finish.kind === 'error') {
          if (finish.code === ALREADY_BOUND && attempt === 0) {
            // A key the community bound and then removed: it is never bound again. End it and try once with a new one.
            await keys.end(approverDid, 'revoked')
            approverDid = await keys.toEnrol({ ...place, vtaDid: member.vtaDid, madeFor: 'payments' })
            continue
          }
          if (finish.code === 'payments:tooManyApprovers') return { kind: 'tooMany' }
          return { kind: 'notAdded', code: finish.code }
        }
        if (finish.kind !== 'response') return { kind: 'mayHaveGone' }
        const bound = finish.payload.approver
        if (!isObject(bound) || bound.approverDid !== approverDid) return { kind: 'mayHaveGone' }
        await keys.markEnrolled(approverDid)
        return { kind: 'enrolled', approverDid }
      }
      return { kind: 'notAdded', code: ALREADY_BOUND }
    }
  )
}

/** One of the member's payment approval devices, as the community lists it. */
export type PaymentApproverRow = { approverDid: string; label?: string; enrolledAt?: string; lastUsedAt?: string }

const DID_KEY = /^did:key:z6Mk[1-9A-HJ-NP-Za-km-z]+$/

function approverRowsOf(value: unknown): PaymentApproverRow[] | undefined {
  if (!Array.isArray(value)) return undefined
  const rows: PaymentApproverRow[] = []
  for (const item of value) {
    if (!isObject(item) || typeof item.approverDid !== 'string' || !DID_KEY.test(item.approverDid)) return undefined
    const text = (v: unknown) => (typeof v === 'string' && v ? v : undefined)
    rows.push({
      approverDid: item.approverDid,
      ...(text(item.label) ? { label: text(item.label) } : {}),
      ...(text(item.enrolledAt) ? { enrolledAt: text(item.enrolledAt) } : {}),
      ...(text(item.lastUsedAt) ? { lastUsedAt: text(item.lastUsedAt) } : {}),
    })
  }
  return rows
}

/** The member's payment approval devices at the community (F1), or nothing when the list can't be read. */
export async function listPaymentApprovers(at: PaymentsAt): Promise<PaymentApproverRow[] | undefined> {
  const { agent, member, keys, clock = Date.now } = at
  if (!(await readHolds(agent, keys))) throw new PaymentLinksUnread()
  return withIdentityAgent(
    agent,
    member.communityDid,
    identityOf(member),
    { keys, clock, gatedBy: 'payments' },
    (signOne) => listedDids(signOne, at)
  )
}

export type PaymentRemoveResult =
  /** Removed there, or already gone ("not found" counts as removed, so "Try again" cannot loop): C3 or F3. */
  | { kind: 'removed' }
  /** The community refused it, or can't be told: C2e or F2e; the key is kept. */
  | { kind: 'notRemoved'; code?: string }

/**
 * Remove one of the member's payment approval devices at the community: this phone's own, or another named by its
 * DID (§2.1: `revoke` is signed as the member). Removing this phone also deletes its key. A record an administrator's
 * invitation made is never removed here (§3.4, "The payments screens remove only what payments enrolled").
 */
export async function removePaymentApprover(at: PaymentsAt, approverDid: string): Promise<PaymentRemoveResult> {
  const { agent, member, keys, clock = Date.now } = at
  const place = placeOf(member)
  const own = (await keys.records()).find((r) => r.did === approverDid)
  if (own && own.madeFor !== 'payments') return { kind: 'notRemoved' }
  if (!(await readHolds(agent, keys))) throw new PaymentLinksUnread()
  const reply = await withIdentityAgent(
    agent,
    member.communityDid,
    identityOf(member),
    { keys, clock, gatedBy: 'payments' },
    (signOne) => exchange(signOne, revokeRequest(place, approverDid, clock()), PAYMENT_TYPE.revoke, place, at)
  )
  const gone = reply.kind === 'response' || (reply.kind === 'error' && reply.code === 'payments:approverNotFound')
  if (!gone) return { kind: 'notRemoved', ...(reply.kind === 'error' && reply.code ? { code: reply.code } : {}) }
  if (own) {
    await keys.end(approverDid, 'revoked')
    await keys.remove(approverDid, 'revokedThere').catch(() => undefined)
  }
  return { kind: 'removed' }
}

/** Whether an approver-key failure means this device can't hold a key at all (A0n). */
export const isNotAvailable = (error: unknown): boolean =>
  error instanceof ApproverKeyError && error.reason === 'notAvailable'
