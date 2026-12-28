/**
 * Mounted with the main tabs (bifold's app-global listener slot), where the
 * agent exists: runs {@link watchLinkForPush} and {@link watchPushPermission}
 * for this agent. It renders nothing.
 *
 * With relay-native push (pushMode.ts) it runs {@link watchRelayPush} and the
 * permission watch instead. In a build with no push path it only withdraws a
 * token an earlier relay-native build left at the relay.
 */
import { useStore, vtaAgent, VTA_UNLINKING_EVENT } from '@bifold/core'
import { useAgent } from '@bifold/react-hooks'
import AsyncStorage from '@react-native-async-storage/async-storage'
import React, { useEffect, useRef } from 'react'
import { AppState, DeviceEventEmitter } from 'react-native'
import { Config } from 'react-native-config'

import BCLogger from '@/utils/logger'

import { watchLinkForPush } from './pushAfterLink'
import { pushGatewayUrl, pushMessaging } from './pushMessaging'
import {
  appPushWakeDeps,
  appRelayMarker,
  appRelayPush,
  clearPushWake,
  linkedAgentsWithoutWake,
  notificationsAllowedNow,
  showHandleLimit,
  stopRelayPush,
  unregisterPhoneFromGateway,
  whenPlatformTokenArrives,
} from './pushDefaults'
import { pushMode } from './pushMode'
import { watchUnlinkForUnregister } from './pushOnUnlink'
import { watchPushPermission } from './pushPermissionWatch'
import { enablePushWake } from './pushWake'
import { watchRelayPush, withdrawLeftoverRelayToken } from './relayPush'

/** Whether the wake channel was cleared because notifications were blocked in the phone's settings. */
const CLEARED_FOR_DENIAL_KEY = 'keyring.push.clearedForDenial'
const clearedForDenial = {
  get: async () => (await AsyncStorage.getItem(CLEARED_FOR_DENIAL_KEY)) === 'true',
  set: async (cleared: boolean) =>
    cleared ? AsyncStorage.setItem(CLEARED_FOR_DENIAL_KEY, 'true') : AsyncStorage.removeItem(CLEARED_FOR_DENIAL_KEY),
}

const PushLinkListener: React.FC = () => {
  const { agent } = useAgent()
  const [store] = useStore()
  // Read when a link is made, not when this mounts: the person may turn
  // notifications on in between.
  const optedIn = useRef(store.preferences.usePushNotifications)
  optedIn.current = store.preferences.usePushNotifications

  useEffect(() => {
    if (!agent || !pushGatewayUrl()) return
    return watchLinkForPush({
      source: vtaAgent,
      since: Date.now(),
      optedIn: () => optedIn.current,
      enableWake: () => enablePushWake(appPushWakeDeps(agent)),
      log: (message, data) => BCLogger.info(message, data),
      onHandleLimit: showHandleLimit,
      whenTokenArrives: whenPlatformTokenArrives,
      unwakeableAgents: () => linkedAgentsWithoutWake(agent),
    })
  }, [agent])

  // An agent removed from this phone: the gateway forgets the handle kept for it (the agent is told in core).
  useEffect(() => {
    if (!Config.PUSH_GATEWAY_URL?.trim()) return
    return watchUnlinkForUnregister(DeviceEventEmitter, VTA_UNLINKING_EVENT, unregisterPhoneFromGateway)
  }, [])

  useEffect(() => {
    if (!agent || !pushGatewayUrl()) return
    return watchPushPermission(
      {
        optedIn: () => optedIn.current,
        // Linked and online: the wake channel is changed over the link.
        linked: () => {
          const link = vtaAgent.getState().link
          return link.kind === 'linked' && link.connection.kind === 'online'
        },
        permission: notificationsAllowedNow,
        clearedForDenial,
        clearWake: () => clearPushWake(agent),
        enableWake: () => enablePushWake(appPushWakeDeps(agent)),
        log: (message, data) => BCLogger.info(message, data),
      },
      AppState,
      vtaAgent.subscribe
    )
  }, [agent])

  useEffect(() => {
    if (!agent) return
    const mode = pushMode(Config)
    const log = (message: string, data?: Record<string, unknown>) => BCLogger.info(message, data)
    if (mode === 'off') {
      withdrawLeftoverRelayToken({
        marker: appRelayMarker,
        clear: () => appRelayPush.clear(agent),
        stopPlatformPush: stopRelayPush,
        log,
      }).catch((e) => log('push relay: leftover check failed', { error: e instanceof Error ? e.message : String(e) }))
      return
    }
    // Relay-native push needs a Firebase app as well (pushMessaging.ts): a pack without one has nothing to watch.
    const source = mode === 'relay' ? pushMessaging() : undefined
    if (!source) return
    const stopToken = watchRelayPush(
      {
        optedIn: () => optedIn.current,
        enable: () => appRelayPush.enable(agent),
        clear: () => appRelayPush.clear(agent),
        marker: appRelayMarker,
        onTokenRefresh: (listener) => source.onTokenRefresh(listener),
        log,
      },
      AppState
    )
    // Blocked in the phone's settings: withdraw. No agent link to wait for.
    const stopPermission = watchPushPermission(
      {
        optedIn: () => optedIn.current,
        linked: () => true,
        permission: notificationsAllowedNow,
        clearedForDenial,
        clearWake: () => appRelayPush.clear(agent),
        enableWake: () => appRelayPush.enable(agent),
        log,
      },
      AppState
    )
    return () => {
      stopToken()
      stopPermission()
    }
  }, [agent])

  return null
}

export default PushLinkListener
