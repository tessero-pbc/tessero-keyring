/**
 * At launch, for a person who already has notifications turned on: register
 * with the platform push service again (pushPlatform.ts, `resumePlatformPush`).
 * It renders nothing. A build with no push path (pushMode.ts), and a person who
 * never turned notifications on, make no call here.
 */
import { useStore } from '@bifold/core'
import React, { useEffect } from 'react'
import { Platform } from 'react-native'
import { Config } from 'react-native-config'

import BCLogger from '@/utils/logger'

import { pushGatewayUrl, pushMessaging } from './pushMessaging'
import { pushMode } from './pushMode'
import { resumePlatformPush } from './pushPlatform'

const PushStartup: React.FC = () => {
  const [store] = useStore()
  const loaded = store.stateLoaded
  const optedIn = store.preferences.usePushNotifications

  useEffect(() => {
    // The switch's state is read from storage; before it is loaded nobody is
    // known to have opted in. A build without push (no push path, or no
    // Firebase app: pushMessaging.ts) makes no call, and never reaches
    // messaging(), which throws with no Firebase app.
    if (!loaded || !optedIn) return
    const source = pushMessaging()
    if (!source) return
    resumePlatformPush(
      { gatewayUrl: pushGatewayUrl(), relayNative: pushMode(Config) === 'relay', optedIn, os: Platform.OS },
      source
    ).catch((e) => BCLogger.info('push platform: resume failed', { error: e instanceof Error ? e.message : String(e) }))
  }, [loaded, optedIn])

  return null
}

export default PushStartup
