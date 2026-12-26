/**
 * Reading a community's payment step-up from a scanned or pasted code, checking it, and answering it
 * (agent-payments-plan.md §3.5, §3.6, Flow B).
 *
 * The read spends the code's handle (`take_handoff`): the answer is kept for the life of the screen, and nothing is
 * read twice. Every check of `checkShownStepUp` comes first, then this plan's own: the operation is exactly
 * `payments/community/pay/0.1` with the five members K5a shows and no other, and the card and the group are both named.
 * Nothing is signed or sent to approve until the person taps Approve and gives the biometric.
 *
 * @module trust-tasks/payments/paymentStepUp
 */
import type { Agent } from '@credo-ts/core'
import { utils } from '@credo-ts/core'

import { wireTimestamp } from '../documentProof'
import { newThrowawayKey, tasksUrl, TRUST_TASK_HTTPS, type SignInDidDocument } from '../module/oobSignIn'
import { serviceEndpointOfType } from '../module/triggerLink'
import { checkAnswer } from '../vtcApprover/answerCheck'
import { ApproverKeyError, type ApproverKeys } from '../vtcApprover/approverKey'
import { approveStepUp, declineStepUp } from '../vtcApprover/approveFlow'
import { OutcomeUnknown, sendToTheCommunity, type CommunityReader } from '../vtcApprover/communityPost'
import { isObject, readCommunityReply } from '../vtcApprover/communityReply'
import { readExactJson } from '../vtcApprover/exactJson'
import { withIdentityAgent } from '../vtcApprover/identitySignature'
import { readHolds } from '../vtcApprover/linkReads'
import { checkShownStepUp, StepUpRefused, type ShownStepUp } from '../vtcApprover/shownStepUp'
import { strictFetch } from '../vtcApprover/strictFetch'

import { groupShowRequest, mineRequest, PAYMENT_TYPE, statusRequest, type Place } from './paymentDocuments'
import { listPaymentApprovers, PaymentLinksUnread } from './paymentEnrol'
import { paymentCodeOf, PaymentStepUpRefused, type PaymentStepUpRefusal } from './paymentCode'
import { paymentMemberAt, type PaymentMember } from './paymentMember'

export { isPaymentCode, paymentCodeOf } from './paymentCode'

export const REQUESTS_SHOW_TYPE = 'https://trusttasks.org/spec/auth/step-up/requests/show/0.1'

/** How long reading the request may take before the phone says it could not reach the community. */
export const READ_REQUEST_TIMEOUT_MS = 20_000

export { PaymentStepUpRefused, type PaymentStepUpRefusal } from './paymentCode'

/** What K5a shows, all of it from the operation the binding covers, and the card and group the member's reads gave. */
export type PaymentShown = {
  shown: ShownStepUp
  member: PaymentMember
  cardId: string
  cardLabel: string
  brand?: string
  lastFour?: string
  groupId: string
  groupName: string
  reference: string
  target: string
  maxAmount: { amount: number; currency: string }
}

const PAY_MEMBERS = ['cardId', 'groupId', 'maxAmount', 'reference', 'target']

/** The operation's type with any `#…` variant removed: `requests/show` returns it as received (§3.5 step 4). */
const withoutVariant = (type: string) => type.replace(/#.*$/, '')

/**
 * Whether the seller can be shown as it is: printable ASCII only (a look-alike host never reaches the screen, and a
 * real international one comes in its xn-- form), and a website with no user info before its host to hide behind and
 * no fragment: what the member approves is everything they are shown.
 */
export function isShowableTarget(target: string): boolean {
  if (!/^[\x21-\x7e]+$/.test(target)) return false
  if (!target.startsWith('https://')) return true
  try {
    const url = new URL(target)
    // No user info to hide the host behind, and no fragment the member would not be shown.
    return !url.username && !url.password && !url.hash && !target.includes('#') && url.host.length > 0
  } catch {
    return false
  }
}

function payOf(shown: ShownStepUp): Omit<PaymentShown, 'shown' | 'member' | 'cardLabel' | 'groupName'> {
  const { type, payload } = shown.operation
  if (withoutVariant(type) !== PAYMENT_TYPE.pay) {
    // A payments operation of another version is one this version does not show; anything else is not a payment.
    throw new PaymentStepUpRefused(type.includes('/payments/community/pay/') ? 'newerVersion' : 'doesntMatch')
  }
  const names = Object.keys(payload).sort()
  if (names.length !== PAY_MEMBERS.length || names.some((name, i) => name !== PAY_MEMBERS[i])) {
    throw new PaymentStepUpRefused('doesntMatch')
  }
  const { cardId, groupId, reference, target, maxAmount } = payload
  if (typeof cardId !== 'string' || typeof groupId !== 'string' || typeof reference !== 'string') {
    throw new PaymentStepUpRefused('doesntMatch')
  }
  if (typeof target !== 'string' || !/^(https:\/\/|did:)/.test(target)) throw new PaymentStepUpRefused('doesntMatch')
  if (!isShowableTarget(target)) throw new PaymentStepUpRefused('doesntMatch')
  if (!isObject(maxAmount) || Object.keys(maxAmount).sort().join() !== 'amount,currency') {
    throw new PaymentStepUpRefused('doesntMatch')
  }
  const { amount, currency } = maxAmount
  if (typeof amount !== 'number' || !Number.isSafeInteger(amount) || amount < 0)
    throw new PaymentStepUpRefused('doesntMatch')
  if (typeof currency !== 'string' || !/^[A-Z][A-Z0-9]{2,7}$/.test(currency))
    throw new PaymentStepUpRefused('doesntMatch')
  return { cardId, groupId, reference, target, maxAmount: { amount, currency } }
}

const STEP_UP_REFUSAL: Partial<Record<string, PaymentStepUpRefusal>> = {
  expired: 'expired',
  clock: 'expired',
  notFromCommunity: 'notFromCommunity',
  otherIdentity: 'notMember',
  approverNotListed: 'notSetUp',
  approverNotAccepted: 'notSetUp',
  bindingMismatch: 'doesntMatch',
  notOneOperation: 'doesntMatch',
  numberNotExact: 'doesntMatch',
  malformed: 'doesntMatch',
}

/** POST the read, signed by a key made for it alone (VTI-LNK-129), and the community's answer as it came. */
async function readRequest(
  community: SignInDidDocument,
  communityDid: string,
  handle: string,
  communities: CommunityReader,
  clock: () => number
) {
  const base = serviceEndpointOfType(community, TRUST_TASK_HTTPS)
  if (!base) throw new PaymentStepUpRefused('unreachable')
  const key = newThrowawayKey()
  const document = key.sign(
    {
      id: `urn:uuid:${utils.uuid()}`,
      type: REQUESTS_SHOW_TYPE,
      issuer: key.did,
      recipient: communityDid,
      issuedAt: wireTimestamp(new Date(Math.floor(clock() / 1000) * 1000)),
      payload: { handle },
    },
    'authentication'
  )
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), READ_REQUEST_TIMEOUT_MS)
  let answer: unknown
  try {
    const response = await strictFetch()(tasksUrl(base), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(document),
      redirect: 'error',
      credentials: 'omit',
      signal: controller.signal,
    })
    if (response.redirected) throw new Error('redirected')
    answer = readExactJson(await response.text())
  } catch {
    // The handle may have been spent by a read whose answer never arrived: "Try again" reads once more (§3.5 step 3).
    throw new PaymentStepUpRefused('unreachable')
  } finally {
    clearTimeout(timer)
  }
  const reply = await readCommunityReply(
    answer,
    { replyType: `${REQUESTS_SHOW_TYPE}#response`, id: String(document.id) },
    { communityDid, identityDid: key.did },
    communities
  )
  if (reply.kind === 'error') throw new PaymentStepUpRefused('expired')
  if (reply.kind !== 'response') throw new PaymentStepUpRefused('notFromCommunity')
  return reply.payload
}

export type PaymentReading = {
  agent: Agent
  keys: ApproverKeys
  communities: CommunityReader
  clock?: () => number
}

/** The card and the group, read as the member for K5a (§3.5 step 5). Both must be named, or nothing is shown. */
async function displayReads(
  member: PaymentMember,
  pay: { cardId: string; groupId: string },
  { agent, keys, communities, clock = Date.now }: PaymentReading
) {
  const place: Place = { communityDid: member.communityDid, identityDid: member.did }
  const identity = { vtaDid: member.vtaDid, did: member.did, contextId: member.contextId, entryId: member.entryId }
  return withIdentityAgent(
    agent,
    member.communityDid,
    identity,
    { keys, clock, gatedBy: 'payments' },
    async (signOne) => {
      const ask = async (document: Parameters<typeof signOne>[0], type: string) => {
        const signed = await signOne(document)
        const answer = await sendToTheCommunity(signed, { communities, keys, clock })
        return readCommunityReply(answer, { replyType: `${type}#response`, id: String(signed.id) }, place, communities)
      }
      const mine = await ask(mineRequest(place, clock()), PAYMENT_TYPE.mine)
      const cards = mine.kind === 'response' && Array.isArray(mine.payload.cards) ? mine.payload.cards : []
      const card = cards.find((c) => isObject(c) && c.cardId === pay.cardId && c.groupId === pay.groupId)
      if (!isObject(card) || typeof card.label !== 'string' || !card.label) throw new PaymentStepUpRefused('cardUnread')
      const group = await ask(
        groupShowRequest(place, pay.groupId, clock()),
        'https://trusttasks.org/spec/vtc/groups/show/0.1'
      )
      const named = group.kind === 'response' && isObject(group.payload.group) ? group.payload.group.name : undefined
      if (typeof named !== 'string' || !named) throw new PaymentStepUpRefused('groupUnread')
      return {
        cardLabel: card.label,
        ...(typeof card.brand === 'string' ? { brand: card.brand } : {}),
        ...(typeof card.lastFour === 'string' ? { lastFour: card.lastFour } : {}),
        groupName: named,
      }
    }
  )
}

/**
 * Read and check a payment code: everything K5a shows, or the refusal that says why not. The handle is spent by the
 * read, so the caller keeps the result for the life of the screen.
 */
export async function readPaymentStepUp(link: string, reading: PaymentReading): Promise<PaymentShown> {
  const { agent, keys, communities, clock = Date.now } = reading
  const { communityDid, handle } = paymentCodeOf(link)
  const member = await paymentMemberAt(agent, communityDid)
  if (!member) throw new PaymentStepUpRefused('notMember')
  let community: SignInDidDocument
  try {
    community = await communities.read(communityDid)
  } catch {
    throw new PaymentStepUpRefused('unreachable')
  }
  // The stored links, before the handle is spent: until they are read once after a launch, every agent's keys are held
  // and the card and group reads below would be refused (holds).
  if (!(await readHolds(agent, keys))) throw new PaymentLinksUnread()
  const receivedAt = clock()
  const reply = await readRequest(community, communityDid, handle, communities, clock)
  const approverDid = await keys.enrolledAt({ communityDid, identityDid: member.did }, 'payments')
  let shown: ShownStepUp
  try {
    shown = await checkShownStepUp(reply, {
      communityDid,
      communityDocument: community,
      identities: [member.did],
      approverOf: (identityDid) => (identityDid === member.did ? approverDid : undefined),
      receivedAt,
    })
  } catch (error) {
    if (error instanceof StepUpRefused) throw new PaymentStepUpRefused(STEP_UP_REFUSAL[error.reason] ?? 'doesntMatch')
    throw new PaymentStepUpRefused('cantCheck')
  }
  const pay = payOf(shown)
  const display = await displayReads(member, pay, reading)
  return { shown, member, ...pay, ...display }
}

/** What approving came to. Each names its frame (§6.1, Flow B). */
export type PaymentAnswer =
  /** Recorded for 300 s: K6. */
  | { kind: 'approved' }
  /** The request ran out: B3r expired. */
  | { kind: 'expired' }
  /** This phone was removed there, or the member was: B3r can't approve (the local record is dropped). */
  | { kind: 'cantApprove' }
  /** Any other refusal: B3r invalid. */
  | { kind: 'invalid'; code?: string }
  /** Sent, and what came of it can't be told: B4m. */
  | { kind: 'mayHaveGone' }

const RESPONSE = 'auth/step-up/approve-response:'

/** The refusal codes of `approve-response/0.7`, namespaced (§3.6). */
function answerOfCode(code: string | undefined): PaymentAnswer {
  const bare = code?.startsWith(RESPONSE) ? code.slice(RESPONSE.length) : code
  if (bare === 'challengeUnknown' || bare === 'challengeExpired') return { kind: 'expired' }
  if (bare === 'approverNotBound' || bare === 'approverUnauthorized') return { kind: 'cantApprove' }
  return { kind: 'invalid', ...(code ? { code } : {}) }
}

/** Approve the payment: the biometric (with `prompt`), the approver key's statement, the member's agent's signature. */
export async function approvePayment(
  paying: PaymentShown,
  reading: PaymentReading,
  prompt: string
): Promise<PaymentAnswer> {
  const { agent, keys, communities, clock = Date.now } = reading
  const { shown, member } = paying
  const identity = { vtaDid: member.vtaDid, did: member.did, contextId: member.contextId, entryId: member.entryId }
  let answered
  try {
    answered = await approveStepUp(shown, { agent, identity, keys, communities, clock, use: 'payments' }, prompt)
  } catch (error) {
    if (error instanceof OutcomeUnknown) return { kind: 'mayHaveGone' }
    throw error
  }
  const checked = await checkAnswer(answered.answer, shown, answered.sent, communities)
  if (checked.kind === 'approved') return { kind: 'approved' }
  if (checked.kind === 'notAccepted') {
    const result = answerOfCode(checked.code)
    // The key is ended only once the community's own list confirms it is gone; an unread list keeps it.
    if (result.kind === 'cantApprove') {
      const listed = await listPaymentApprovers({ agent, member, keys, communities, clock }).catch(() => undefined)
      if (listed && !listed.some((row) => row.approverDid === shown.approverDid)) {
        await keys.end(shown.approverDid, 'revoked').catch(() => undefined)
      }
    }
    return result
  }
  return { kind: 'mayHaveGone' }
}

/** Whether an approval key failure means the phone's key ended (Face ID or fingerprints changed): B2l. */
export const keyEnded = (error: unknown): boolean => error instanceof ApproverKeyError && error.reason === 'lost'

/** Where a payment stands, read as the member when they come back to Keyring (P1 status, §3.6). */
export type PaymentState = 'waiting' | 'paid' | 'notPaid' | 'governor' | 'unknown'

/**
 * A state the community has settled (B4p, B4n, B4g): it takes K6's place with Done only, and a later read never
 * replaces it. Waiting or no answer keeps K6's words, since the member still presses "I approved it — continue" (B4w).
 */
export const isSettledState = (state: PaymentState | undefined): boolean =>
  state === 'paid' || state === 'notPaid' || state === 'governor'

/** The state to show after a read: a settled one stays, whatever a later read says (a failed one included). */
export const nextPaymentState = (shown: PaymentState | undefined, read: PaymentState): PaymentState =>
  shown && isSettledState(shown) ? shown : read

const STATE: Record<string, PaymentState> = {
  captured: 'paid',
  refunded: 'paid',
  disputed: 'paid',
  denied: 'notPaid',
  expired: 'notPaid',
  failed: 'notPaid',
  awaitingApproval: 'governor',
  held: 'governor',
  requested: 'waiting',
  released: 'waiting',
  submitted: 'waiting',
  unknown: 'waiting',
}

/** Read the payment's state once (never in the background): `instrumentNotFound` before the website re-sends is waiting. */
export async function readPaymentState(paying: PaymentShown, reading: PaymentReading): Promise<PaymentState> {
  const { agent, keys, communities, clock = Date.now } = reading
  const { member, cardId, reference } = paying
  const place: Place = { communityDid: member.communityDid, identityDid: member.did }
  const identity = { vtaDid: member.vtaDid, did: member.did, contextId: member.contextId, entryId: member.entryId }
  return withIdentityAgent(
    agent,
    member.communityDid,
    identity,
    { keys, clock, gatedBy: 'payments' },
    async (signOne) => {
      const signed = await signOne(statusRequest(place, { cardId, reference }, clock()))
      const answer = await sendToTheCommunity(signed, { communities, keys, clock })
      const read = await readCommunityReply(
        answer,
        { replyType: `${PAYMENT_TYPE.status}#response`, id: String(signed.id) },
        place,
        communities
      )
      if (read.kind === 'error')
        return read.code === 'payments:walletUnavailable' || read.code === 'payments:instrumentNotFound'
          ? 'waiting'
          : 'unknown'
      if (read.kind !== 'response' || !isObject(read.payload.payment)) return 'unknown'
      const state = read.payload.payment.state
      return typeof state === 'string' ? (STATE[state] ?? 'waiting') : 'unknown'
    }
  )
}

/**
 * Decline the payment: the member's agent signs a declined answer and it is sent once. Whatever comes of the send,
 * nothing was approved, so the screen says "Declined" (B3d); a failure is only noted.
 */
export async function declinePayment(paying: PaymentShown, reading: PaymentReading): Promise<void> {
  const { agent, keys, communities, clock = Date.now } = reading
  const { shown, member } = paying
  const identity = { vtaDid: member.vtaDid, did: member.did, contextId: member.contextId, entryId: member.entryId }
  await declineStepUp(shown, { agent, identity, keys, communities, clock, use: 'payments' })
}
