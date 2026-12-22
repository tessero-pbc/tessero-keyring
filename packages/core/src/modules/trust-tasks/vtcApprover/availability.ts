/**
 * Whether this device can hold an approver key now. The same rule on both platforms: a strong biometric is enrolled,
 * behind a device passcode or secure lock screen. Phones and tablets alike; a device that cannot is `notAvailable`.
 *
 * - iPhone and iPad: Face ID or Touch ID is enrolled (`getSupportedBiometryType` answers only then, and only with a
 *   passcode set), which is what a `BIOMETRY_CURRENT_SET` keychain item needs. Not a Mac or any other idiom.
 * - Android: a secure lock screen and a BIOMETRIC_STRONG (Class 3) biometric enrolled, as the native approver key
 *   store answers (`approverKeyCapability`).
 *
 * Asked each time, never kept: biometrics and the lock screen can change while the app runs.
 *
 * @module trust-tasks/vtcApprover/availability
 */
import { approverKeyCapability } from '@bifold/react-native-attestation'
import { Platform, type PlatformIOSStatic } from 'react-native'
import { getSupportedBiometryType } from 'react-native-keychain'

const IOS_DEVICES: ReadonlySet<string> = new Set(['phone', 'pad'])

export async function approverKeysAvailable(): Promise<boolean> {
  if (Platform.OS === 'ios') {
    if (!IOS_DEVICES.has((Platform as PlatformIOSStatic).constants.interfaceIdiom)) return false
    return Boolean(await getSupportedBiometryType().catch(() => null))
  }
  if (Platform.OS === 'android') return (await approverKeyCapability().catch(() => 'unavailable')) === 'ready'
  return false
}
