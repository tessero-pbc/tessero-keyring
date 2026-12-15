/**
 * Relay-native push (`PUSH_RELAY_NATIVE`, src/push/relayPush.ts): the message
 * relay is given this phone's Firebase token only for a person who turned
 * notifications on, again at each launch and token change, and is told to
 * forget it when they turn them off.
 */
import { DidCommMessageSender } from '@credo-ts/didcomm'
import messaging from '@react-native-firebase/messaging'
import { Platform } from 'react-native'
import { Config } from 'react-native-config'

import { appPushNotificationsConfig, appRelayMarker, relayPushToken } from '@/push/pushDefaults'
import { openMessagesOnTap } from '@/push/pushHandlers'
import type { SetDeviceInfoMessage } from '@/push/mediatorDeviceInfo'
import { pushMode } from '@/push/pushMode'
import { resumePlatformPush, stopRelayPlatformPush } from '@/push/pushPlatform'
import {
  createRelayPush,
  watchRelayPush,
  withdrawLeftoverRelayToken,
  type RelayMarker,
  type RelayMarkerStore,
} from '@/push/relayPush'
import { relayPushLocalization } from '@/push/relayPushStrings'
import BCLogger from '@/utils/logger'

const AuthorizationStatus = { NOT_DETERMINED: -1, DENIED: 0, AUTHORIZED: 1, PROVISIONAL: 2 }
const mockedMessaging = messaging as unknown as jest.Mock & { AuthorizationStatus: typeof AuthorizationStatus }
mockedMessaging.AuthorizationStatus = AuthorizationStatus

const agentA = { name: 'a' } as never
const flush = () => new Promise((resolve) => setImmediate(resolve))

function markerStore(initial?: RelayMarker): RelayMarkerStore & { value?: RelayMarker } {
  const store: RelayMarkerStore & { value?: RelayMarker } = {
    value: initial,
    get: async () => store.value,
    set: async (marker) => {
      store.value = marker
    },
    remove: async () => {
      store.value = undefined
    },
  }
  return store
}

function relay(overrides: { token?: () => Promise<string | undefined>; send?: jest.Mock } = {}) {
  const send = overrides.send ?? jest.fn(async () => undefined)
  const marker = markerStore()
  const log = jest.fn()
  const push = createRelayPush({
    token: overrides.token ?? (async () => 'fcm-token-1'),
    platform: () => 'apns',
    send,
    marker,
    log,
  })
  return { push, send, marker, log }
}

describe('which push path a build carries', () => {
  it('is off unless the build says so', () => {
    expect(pushMode({})).toBe('off')
    expect(pushMode({ PUSH_RELAY_NATIVE: 'yes', PUSH_GATEWAY_URL: '  ' })).toBe('off')
  })

  it('is relay-native with the flag, and the gateway wins when both are set', () => {
    expect(pushMode({ PUSH_RELAY_NATIVE: 'true' })).toBe('relay')
    expect(pushMode({ PUSH_RELAY_NATIVE: 'true', PUSH_GATEWAY_URL: 'https://gw.example' })).toBe('gateway')
  })
})

describe('giving the relay the token', () => {
  it('sends it once per run, again when it changes, and never logs it', async () => {
    let token = 'fcm-token-1'
    const { push, send, marker, log } = relay({ token: async () => token })
    expect(await push.enable(agentA)).toEqual({ status: 'wakeable' })
    await push.enable(agentA)
    expect(send).toHaveBeenCalledTimes(1)
    expect(send).toHaveBeenLastCalledWith(agentA, { handle: 'fcm-token-1', platform: 'apns' })
    expect(marker.value).toBe('sent')

    token = 'fcm-token-2'
    await push.enable(agentA)
    expect(send).toHaveBeenLastCalledWith(agentA, { handle: 'fcm-token-2', platform: 'apns' })
    expect(JSON.stringify(log.mock.calls)).not.toContain('fcm-token')
  })

  it('sends nothing without a token', async () => {
    const { push, send, marker } = relay({ token: async () => undefined })
    expect(await push.enable(agentA)).toEqual({ status: 'noToken' })
    expect(send).not.toHaveBeenCalled()
    expect(marker.value).toBeUndefined()
  })

  it('withdraws with null, and sends again when turned back on', async () => {
    const { push, send, marker } = relay()
    await push.enable(agentA)
    await push.clear(agentA)
    expect(send).toHaveBeenLastCalledWith(agentA, null)
    expect(marker.value).toBeUndefined()
    await push.enable(agentA)
    expect(send).toHaveBeenCalledTimes(3)
  })

  it('remembers a withdrawal that did not get through', async () => {
    const send = jest.fn(async () => {
      throw new Error('offline')
    })
    const { push, marker } = relay({ send })
    await expect(push.clear(agentA)).rejects.toThrow('offline')
    expect(marker.value).toBe('withdraw')
  })

  it('does not send a token read before notifications were turned off', async () => {
    let arrive: (token: string) => void = () => undefined
    const { push, send } = relay({ token: () => new Promise((resolve) => (arrive = resolve)) })
    const enabling = push.enable(agentA)
    await push.clear(agentA)
    arrive('late-token')
    expect(await enabling).toEqual({ status: 'withdrawn' })
    expect(send.mock.calls).toEqual([[agentA, null]])
  })
})

describe('at launch, on return and on a new token', () => {
  function watching(optedIn: boolean, initial?: RelayMarker) {
    const enable = jest.fn(async () => ({ status: 'wakeable' as const }))
    const clear = jest.fn(async () => undefined)
    let foreground: (state: string) => void = () => undefined
    let refresh: () => void = () => undefined
    const remove = jest.fn()
    const off = jest.fn()
    const stop = watchRelayPush(
      {
        optedIn: () => optedIn,
        enable,
        clear,
        marker: markerStore(initial),
        onTokenRefresh: (listener) => {
          refresh = listener
          return off
        },
        log: jest.fn(),
      },
      {
        addEventListener: (_, listener) => {
          foreground = listener
          return { remove }
        },
      }
    )
    return { enable, clear, stop, remove, off, foreground: () => foreground('active'), refresh: () => refresh() }
  }

  it('sends for a person with notifications on', async () => {
    const w = watching(true)
    await flush()
    w.foreground()
    w.refresh()
    await flush()
    expect(w.enable).toHaveBeenCalledTimes(3)
    w.stop()
    expect(w.remove).toHaveBeenCalled()
    expect(w.off).toHaveBeenCalled()
  })

  it('sends nothing for a person who has them off', async () => {
    const w = watching(false)
    await flush()
    w.foreground()
    w.refresh()
    await flush()
    expect(w.enable).not.toHaveBeenCalled()
    expect(w.clear).not.toHaveBeenCalled()
  })

  it('retries a withdrawal that is still owed', async () => {
    const w = watching(false, 'withdraw')
    await flush()
    expect(w.clear).toHaveBeenCalledTimes(1)
  })
})

describe('a build without the flag on a phone that had it', () => {
  const run = async (initial?: RelayMarker) => {
    const clear = jest.fn(async () => {
      throw new Error('offline')
    })
    const stopPlatformPush = jest.fn(async () => undefined)
    await withdrawLeftoverRelayToken({ marker: markerStore(initial), clear, stopPlatformPush, log: jest.fn() })
    return { clear, stopPlatformPush }
  }

  it('withdraws, and deletes the token even if the relay cannot be told', async () => {
    const { clear, stopPlatformPush } = await run('sent')
    expect(clear).toHaveBeenCalled()
    expect(stopPlatformPush).toHaveBeenCalled()
  })

  it('does nothing on a phone that never sent one', async () => {
    const { clear, stopPlatformPush } = await run()
    expect(clear).not.toHaveBeenCalled()
    expect(stopPlatformPush).not.toHaveBeenCalled()
  })
})

describe('the platform side', () => {
  const firebase = () => ({
    setAutoInitEnabled: jest.fn(async () => undefined),
    deleteToken: jest.fn(async () => undefined),
    registerDeviceForRemoteMessages: jest.fn(async () => undefined),
  })

  it('deletes the Firebase token on both platforms when turned off', async () => {
    for (const os of ['ios', 'android']) {
      const m = firebase()
      await stopRelayPlatformPush(os, m)
      expect(m.deleteToken).toHaveBeenCalled()
      expect(m.setAutoInitEnabled).toHaveBeenCalledTimes(os === 'ios' ? 0 : 1)
    }
  })

  it('registers with Apple again at launch without a gateway', async () => {
    const m = firebase()
    expect(await resumePlatformPush({ relayNative: true, optedIn: true, os: 'ios' }, m)).toBe(true)
    expect(await resumePlatformPush({ relayNative: true, optedIn: false, os: 'ios' }, m)).toBe(false)
    expect(m.registerDeviceForRemoteMessages).toHaveBeenCalledTimes(1)
  })

  it('opens Messages from a tap, running or launched by it', async () => {
    let tap: (message: unknown) => void = () => undefined
    const open = jest.fn()
    openMessagesOnTap(
      {
        onNotificationOpenedApp: (listener) => {
          tap = listener
          return () => undefined
        },
        getInitialNotification: async () => ({}),
      },
      open
    )
    await flush()
    tap({})
    expect(open).toHaveBeenCalledTimes(2)
  })
})

describe('the running app with the flag on', () => {
  const os = Platform.OS
  const config = Config as Record<string, string | undefined>
  let info: jest.SpyInstance
  const firebase = {
    hasPermission: jest.fn(async () => AuthorizationStatus.AUTHORIZED),
    registerDeviceForRemoteMessages: jest.fn(async () => undefined),
    setAutoInitEnabled: jest.fn(async () => undefined),
    getAPNSToken: jest.fn(async () => 'apple-token'),
    getToken: jest.fn(async () => 'firebase-token'),
    deleteToken: jest.fn(async () => undefined),
  }

  beforeEach(() => {
    jest.clearAllMocks()
    mockedMessaging.mockReturnValue(firebase)
    info = jest.spyOn(BCLogger, 'info').mockImplementation(() => undefined)
    Platform.OS = 'ios'
  })
  afterEach(async () => {
    info.mockRestore()
    Platform.OS = os
    delete config.PUSH_RELAY_NATIVE
    await appRelayMarker.remove()
  })

  it("uses Firebase's token on iOS, not Apple's", async () => {
    expect(await relayPushToken()).toBe('firebase-token')
  })

  it('has no push configuration without the flag', () => {
    expect(appPushNotificationsConfig()).toBeUndefined()
  })

  it('sends the token when switched on, and null and a deleted token when switched off', async () => {
    config.PUSH_RELAY_NATIVE = 'true'
    const sendMessage = jest.fn(async () => undefined)
    const agent = {
      context: {},
      modules: { didcomm: { mediationRecipient: { findDefaultMediatorConnection: async () => ({ id: 'm' }) } } },
      dependencyManager: { resolve: (t: unknown) => (t === DidCommMessageSender ? { sendMessage } : undefined) },
    } as never
    const sent = () =>
      (sendMessage.mock.calls as unknown as [{ message: SetDeviceInfoMessage }][]).map(([context]) => [
        context.message.device_token,
        context.message.device_platform,
      ])

    const push = appPushNotificationsConfig()
    await push?.toggle(true, agent)
    await push?.toggle(false, agent)

    expect(sent()).toEqual([
      ['firebase-token', 'ios'],
      [null, null],
    ])
    expect(firebase.deleteToken).toHaveBeenCalled()
    expect(JSON.stringify(info.mock.calls)).not.toMatch(/firebase-token|apple-token/)
  })

  it('has its own words for screens that exist in the shared strings', () => {
    const shared = jest.requireActual('../../../packages/core/src/localization/en/en.json').PushNotifications
    for (const language of ['en', 'fr', 'pt-BR'] as const) {
      const own = relayPushLocalization[language].translation.PushNotifications
      expect(Object.keys(shared)).toEqual(expect.arrayContaining(Object.keys(own)))
    }
  })
})
