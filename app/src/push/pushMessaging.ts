/**
 * Whether this build has push at all, and Firebase messaging when it does.
 *
 * Push needs two things: a push path (a gateway the build names,
 * `PUSH_GATEWAY_URL`, or relay-native push: pushMode.ts), and a Firebase app.
 * The second is not given: Firebase is optional per brand pack, and a pack
 * without its config files (brands/openvti) builds an app with no Firebase app
 * at all, where `messaging()` throws ("No Firebase App '[DEFAULT]' has been
 * created") on its first call. `getApps()` reads the native apps without
 * throwing. Every push entry point goes through here, so none of them reaches
 * `messaging()` in such a build.
 */
import { getApps } from '@react-native-firebase/app'
import messaging, { FirebaseMessagingTypes } from '@react-native-firebase/messaging'
import { Config } from 'react-native-config'

import { pushMode } from './pushMode'

/** The gateway, when this build has push: one is named and a Firebase app exists. Otherwise undefined. */
export function pushGatewayUrl(): string | undefined {
  const gateway = Config.PUSH_GATEWAY_URL?.trim()
  if (!gateway) return undefined
  return getApps().length > 0 ? Config.PUSH_GATEWAY_URL : undefined
}

/**
 * Firebase messaging, when this build has push: a gateway ({@link pushGatewayUrl}), or relay-native push (pushMode.ts)
 * and a Firebase app. Otherwise undefined.
 */
export function pushMessaging(): FirebaseMessagingTypes.Module | undefined {
  if (pushGatewayUrl()) return messaging()
  return pushMode(Config) === 'relay' && getApps().length > 0 ? messaging() : undefined
}

/**
 * Firebase messaging whenever this build has a Firebase app, push path or not: for withdrawing a token an earlier
 * build left (pushDefaults.ts, stopRelayPush). Otherwise undefined.
 */
export function firebaseMessaging(): FirebaseMessagingTypes.Module | undefined {
  return getApps().length > 0 ? messaging() : undefined
}
