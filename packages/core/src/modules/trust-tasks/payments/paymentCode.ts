/**
 * A payment's step-up code read offline: the community it names and its handle, or why it is refused before anything
 * is sent. Kept apart from the reads so the scan and deep-link routes can ask without loading them.
 *
 * @module trust-tasks/payments/paymentCode
 */
import { readTrigger, STEP_UP_FLOW_NAME, triggerAction } from '../module/triggerLink'

import { isAgentPaymentsOn } from './agentPaymentsSwitch'

/** Why a payment is not put to the person. Each names its frame (§6.1, Flow B). */
export type PaymentStepUpRefusal =
  /** The code's time ran out, or the community no longer has it: K8a (B2x). */
  | 'expired'
  /** Not a member of the community in Keyring: K8c (B2m). */
  | 'notMember'
  /** This phone is not one of the devices the request offers: K8b (B2n). */
  | 'notSetUp'
  /** Not shown as the community's: B2v. */
  | 'notFromCommunity'
  /** Signed in a way this version can't check: B2s. */
  | 'cantCheck'
  /** The operation is not the payment it is bound to, or carries what the phone would not show: B2b. */
  | 'doesntMatch'
  /** A payment of another version: "This code needs a newer version of the app." */
  | 'newerVersion'
  /** The card can't be named by its label and last four: B2c. */
  | 'cardUnread'
  /** The group can't be read: B2g. */
  | 'groupUnread'
  /** The community could not be reached while reading: B3g's words, then "Try again" reads once more. */
  | 'unreachable'
  /** Agent payments are off, or the code is not a payment code. */
  | 'notPayment'

export class PaymentStepUpRefused extends Error {
  constructor(readonly reason: PaymentStepUpRefusal) {
    super(`payment not shown: ${reason}`)
    this.name = 'PaymentStepUpRefused'
  }
}

/** The code, read offline: the community it names and its handle, or the refusal it gets before anything is sent. */
export function paymentCodeOf(link: string): { communityDid: string; handle: string } {
  if (!isAgentPaymentsOn()) throw new PaymentStepUpRefused('notPayment')
  const action = triggerAction(readTrigger(link))
  if (action.kind !== 'proceed' || action.flow !== STEP_UP_FLOW_NAME) {
    if (action.kind === 'say' && action.ui === 'expired') throw new PaymentStepUpRefused('expired')
    throw new PaymentStepUpRefused('notPayment')
  }
  return { communityDid: action.trigger.from, handle: action.trigger.id }
}

/** Whether a link is a payment code: read offline, nothing sent (the deep-link refusal, B0x, and the paste route). */
export function isPaymentCode(link: string): boolean {
  try {
    paymentCodeOf(link)
    return true
  } catch (error) {
    return error instanceof PaymentStepUpRefused && error.reason === 'expired'
  }
}
