/**
 * What the payments screens share: the phone's approver keys and community reader for an agent, the words for the
 * biometric and the device label, and each failure put in a frame's words (agent-payments-plan.md §6.1).
 *
 * @module trust-tasks/payments/screens/paymentsWiring
 */
import type { Agent } from '@credo-ts/core'
import type { TFunction } from 'i18next'
import { useEffect, useMemo, useState } from 'react'
import { Platform } from 'react-native'
import DeviceInfo from 'react-native-device-info'
import * as Keychain from 'react-native-keychain'

import { ApproverKeyError, ApproverKeys } from '../../vtcApprover/approverKey'
import { GenericRecordsApproverStore } from '../../vtcApprover/approverRecords'
import { CommunityReader, NotSent, OutcomeUnknown } from '../../vtcApprover/communityPost'
import { NotAllowed } from '../../vtcApprover/gate'
import { PaymentLinksUnread } from '../paymentEnrol'

/** The phone's own means of asking, made once per agent. */
export type PaymentsWiring = { agent: Agent; keys: ApproverKeys; communities: CommunityReader }

export function paymentsWiring(agent: Agent): PaymentsWiring {
  return {
    agent,
    keys: new ApproverKeys(new GenericRecordsApproverStore(agent)),
    communities: new CommunityReader(agent),
  }
}

export function usePaymentsWiring(agent: Agent | undefined): PaymentsWiring | undefined {
  return useMemo(() => (agent ? paymentsWiring(agent) : undefined), [agent])
}

/** The biometric by its own name: Face ID, Touch ID, or a fingerprint; never "your phone's lock" (§6.1, B11). */
export function useBiometricName(t: TFunction): string {
  const [type, setType] = useState<Keychain.BIOMETRY_TYPE | null>(null)
  useEffect(() => {
    let live = true
    Keychain.getSupportedBiometryType()
      .then((found) => live && setType(found))
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [])
  return biometricNameOf(type, t)
}

export function biometricNameOf(type: Keychain.BIOMETRY_TYPE | null, t: TFunction): string {
  if (type === Keychain.BIOMETRY_TYPE.FACE_ID) return 'Face ID'
  if (type === Keychain.BIOMETRY_TYPE.TOUCH_ID) return 'Touch ID'
  if (type === Keychain.BIOMETRY_TYPE.OPTIC_ID) return 'Optic ID'
  return t('AgentPayments.Biometric')
}

/** "{{appName}} — {{model}}", at most 64 characters: the device's model, never its own name (§3.3, §9). */
export function deviceLabel(t: TFunction): string {
  const model = DeviceInfo.getModel?.() || Platform.OS
  return t('AgentPayments.DeviceLabel', { model }).slice(0, 64)
}

/**
 * The agent's failure to sign as the member, by its name and reason: the screens never take the signing module itself
 * (vtcApproverGuard.test.ts).
 */
function identitySignFailure(error: unknown): string | undefined {
  if (!(error instanceof Error) || error.name !== 'IdentitySignError') return undefined
  const reason = (error as { reason?: unknown }).reason
  return typeof reason === 'string' ? reason : 'agentUnreachable'
}

/**
 * Which way a failure reads: adding this phone, reading a payment before anything is asked, approving, or removing one.
 * Reading takes approving's words, except that nothing was sent to the community to be refused.
 */
export type FailureContext = 'add' | 'read' | 'approve' | 'remove'

/** A failure in a frame's words. `community` is the community's name as this phone shows it. */
export function failureWords(
  error: unknown,
  at: FailureContext,
  t: TFunction,
  community: string,
  biometric: string
): string {
  const say = (add: string, approve: string, remove = 'AgentPayments.NotRemoved') =>
    t(at === 'add' ? add : at === 'remove' ? remove : approve, { community, biometric })
  // Nothing was put to the community while reading: "didn't accept this approval" would be untrue.
  const unaccepted = () =>
    at === 'read' ? t('AgentPayments.ReadFailed') : say('AgentPayments.NotAdded', 'AgentPayments.Invalid')
  if (error instanceof ApproverKeyError) {
    if (error.reason === 'notAvailable') return t('AgentPayments.CantKeepKey', { community })
    if (error.reason === 'lost') return t('AgentPayments.KeyEnded', { community })
    if (error.reason === 'unsupportedKeyType') return t('AgentPayments.KeyNewer', { community })
    if (error.reason === 'cancelled') return t('AgentPayments.Cancelled')
    if (error.reason === 'unavailable') return t('AgentPayments.BiometricUnavailable', { biometric })
    return say('AgentPayments.NotAdded', 'AgentPayments.CantApprove')
  }
  const signing = identitySignFailure(error)
  if (signing) {
    if (signing === 'agentRefused' || signing === 'agentNotFound')
      return say('AgentPayments.AgentGoneAdd', 'AgentPayments.AgentGoneApprove', 'AgentPayments.NothingRemovedAgent')
    if (signing === 'agentNeedsUpdate' || signing === 'identityCannotApprove' || signing === 'noVaultEntry')
      return t('AgentPayments.AgentNeedsUpdate')
    return say(
      'AgentPayments.AgentUnreachableAdd',
      'AgentPayments.AgentUnreachableApprove',
      'AgentPayments.NothingRemovedAgent'
    )
  }
  if (error instanceof NotAllowed) {
    if (error.reason === 'notAvailable') return t('AgentPayments.CantKeepKey', { community })
    if (error.reason === 'agentGone' || error.reason === 'agentLeaving')
      return say('AgentPayments.AgentGoneAdd', 'AgentPayments.AgentGoneApprove', 'AgentPayments.NothingRemovedAgent')
    if (error.reason === 'off') return t('AgentPayments.Killed')
    return unaccepted()
  }
  if (error instanceof NotSent)
    return say('AgentPayments.CommunityUnreachableAdd', 'AgentPayments.CommunityUnreachableApprove')
  if (error instanceof OutcomeUnknown) return say('AgentPayments.NotAdded', 'AgentPayments.MayHaveGone')
  if (error instanceof PaymentLinksUnread)
    return say(
      'AgentPayments.AgentUnreachableAdd',
      'AgentPayments.AgentUnreachableApprove',
      'AgentPayments.NothingRemovedAgent'
    )
  return unaccepted()
}
