/**
 * Relay-native push (`PUSH_RELAY_NATIVE`, src/push/pushMode.ts) names no gateway, so it must not hang on
 * pushGatewayUrl() (src/push/pushMessaging.ts): a store build with relay-native push and a Firebase app registers its
 * push handlers when App.tsx is evaluated, and a build with no Firebase app still never calls messaging(), which
 * throws there. The gateway cases are appPushAtLoad.test.tsx's.
 */
import { getApps } from '@react-native-firebase/app'

import { pushGatewayUrl, pushMessaging } from '@/push/pushMessaging'

const mockConfig: { PUSH_GATEWAY_URL?: string; PUSH_RELAY_NATIVE?: string } = {}
jest.mock('react-native-config', () => ({
  get Config() {
    return mockConfig
  },
}))
jest.mock('react-native-webview', () => ({ WebView: () => null }))

const apps = getApps as jest.Mock
/** As appPushAtLoad.test.tsx: App.tsx in a fresh module registry, and the messaging mock it called. */
const loadApp = (firebaseApps: { name: string }[]): jest.Mock => {
  let appMessaging: jest.Mock | undefined
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-var-requires -- the copies in this registry, the ones App.tsx gets
    const firebaseApp = require('@react-native-firebase/app')
    firebaseApp.getApps.mockReturnValue(firebaseApps)
    // eslint-disable-next-line @typescript-eslint/no-var-requires -- as above
    appMessaging = require('@react-native-firebase/messaging').default
    require('../../App')
  })
  return appMessaging as jest.Mock
}
const DEFAULT_APP = [{ name: '[DEFAULT]' }]

describe('relay-native push at launch', () => {
  beforeEach(() => {
    mockConfig.PUSH_GATEWAY_URL = ''
    mockConfig.PUSH_RELAY_NATIVE = 'true'
  })

  it('a relay-native build with a Firebase app registers both handlers, with no gateway named', () => {
    const appMessaging = loadApp(DEFAULT_APP)
    expect(appMessaging).toHaveBeenCalled()
    const module = appMessaging.mock.results[0].value
    expect(module.setBackgroundMessageHandler).toHaveBeenCalledTimes(1)
    expect(module.onMessage).toHaveBeenCalledTimes(1)
  })

  it('a relay-native build with no Firebase app never calls messaging() while App.tsx loads', () => {
    expect(loadApp([])).not.toHaveBeenCalled()
  })

  it('control: with relay-native push off and no gateway, nothing is registered', () => {
    mockConfig.PUSH_RELAY_NATIVE = ''
    expect(loadApp(DEFAULT_APP)).not.toHaveBeenCalled()
  })
})

describe('pushMessaging with relay-native push', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    apps.mockReturnValue(DEFAULT_APP)
    mockConfig.PUSH_GATEWAY_URL = ''
  })

  it('gives messaging for relay-native push with a Firebase app, and no gateway', () => {
    mockConfig.PUSH_RELAY_NATIVE = 'true'
    expect(pushMessaging()).toBeDefined()
    expect(pushGatewayUrl()).toBeUndefined()
    apps.mockReturnValue([])
    expect(pushMessaging()).toBeUndefined()
    for (const relay of [undefined, '', 'false']) {
      apps.mockReturnValue(DEFAULT_APP)
      mockConfig.PUSH_RELAY_NATIVE = relay
      expect(pushMessaging()).toBeUndefined()
    }
  })
})
