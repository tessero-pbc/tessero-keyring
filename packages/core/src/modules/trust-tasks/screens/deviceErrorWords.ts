/**
 * A device action's refusal in words, shared by My devices and the approvals card.
 *
 * @module trust-tasks/screens/deviceErrorWords
 */
import { Platform } from 'react-native'

import { deviceRefusalOf } from '../module/vtaOwner'

/**
 * A device action's refusal in words: a cancelled Face ID says nothing, no
 * screen lock says how to set one, and the agent's refusals by reason.
 */
export const deviceErrorWords = (
  e: unknown,
  t: (key: string, options?: Record<string, unknown>) => string
): string | undefined => {
  if (e instanceof Error && e.name === 'OwnerNotConfirmed') {
    const reason = (e as { reason?: string }).reason
    return reason === 'cancelled'
      ? undefined
      : reason === 'unavailable'
        ? t(Platform.OS === 'ios' ? 'CreateAgent.NeedsScreenLockIos' : 'CreateAgent.NeedsScreenLockAndroid')
        : t('CreateAgent.NotConfirmed')
  }
  const refusal = deviceRefusalOf(e)
  return t(`CreateAgent.Device.${refusal.reason}`, { code: refusal.code ?? '' })
}
