/**
 * Relay-native push in a build with no Firebase app (a brand pack without its config files): messaging() throws there,
 * so neither the relay watch in PushLinkListener nor the withdrawal of a token an earlier build left (stopRelayPush,
 * reached from the 'off' branch) may call it. Each case has a control with a Firebase app.
 */
import { getApps } from '@react-native-firebase/app'
import messaging from '@react-native-firebase/messaging'
import { render } from '@testing-library/react-native'
import React from 'react'

import PushLinkListener from '@/push/PushLinkListener'
import { stopRelayPush } from '@/push/pushDefaults'
import { watchRelayPush } from '@/push/relayPush'

const mockConfig: { PUSH_GATEWAY_URL?: string; PUSH_RELAY_NATIVE?: string } = {}
const mockStore = { preferences: { usePushNotifications: true } }
const mockAgent = {}

const mockFirebaseMessaging = {
  onTokenRefresh: jest.fn(() => () => undefined),
  deleteToken: jest.fn().mockResolvedValue(undefined),
  setAutoInitEnabled: jest.fn().mockResolvedValue(undefined),
}
jest.mock('@react-native-firebase/messaging', () => ({
  __esModule: true,
  default: jest.fn(() => mockFirebaseMessaging),
}))
jest.mock('react-native-config', () => ({
  get Config() {
    return mockConfig
  },
}))
jest.mock('@bifold/core', () => ({
  ...jest.requireActual('@bifold/core'),
  useStore: () => [mockStore],
  vtaAgent: { subscribe: jest.fn(() => () => undefined) },
}))
jest.mock('@bifold/react-hooks', () => ({ useAgent: () => ({ agent: mockAgent }) }))
jest.mock('@/push/relayPush', () => ({
  ...jest.requireActual('@/push/relayPush'),
  watchRelayPush: jest.fn(() => () => undefined),
}))
jest.mock('@/push/pushPermissionWatch', () => ({ watchPushPermission: jest.fn(() => () => undefined) }))
jest.mock('@/utils/logger', () => ({
  __esModule: true,
  default: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
}))

const apps = getApps as jest.Mock
const DEFAULT_APP = [{ name: '[DEFAULT]' }]

describe('relay-native push with no Firebase app', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockConfig.PUSH_GATEWAY_URL = ''
    mockConfig.PUSH_RELAY_NATIVE = 'true'
  })

  it('PushLinkListener starts no relay watch and makes no Firebase call', () => {
    apps.mockReturnValue([])
    render(<PushLinkListener />)
    expect(watchRelayPush).not.toHaveBeenCalled()
    expect(messaging).not.toHaveBeenCalled()
  })

  it('control: with a Firebase app it watches, and token refreshes come from Firebase messaging', () => {
    apps.mockReturnValue(DEFAULT_APP)
    render(<PushLinkListener />)
    expect(watchRelayPush).toHaveBeenCalledTimes(1)
    const deps = jest.mocked(watchRelayPush).mock.calls[0][0]
    const listener = jest.fn()
    deps.onTokenRefresh(listener)
    expect(mockFirebaseMessaging.onTokenRefresh).toHaveBeenCalledWith(listener)
  })

  it('stopRelayPush (the leftover withdrawal) resolves without a Firebase call', async () => {
    apps.mockReturnValue([])
    await expect(stopRelayPush()).resolves.toBeUndefined()
    expect(messaging).not.toHaveBeenCalled()
  })

  it('control: with a Firebase app, stopRelayPush uses Firebase messaging', async () => {
    apps.mockReturnValue(DEFAULT_APP)
    await stopRelayPush()
    expect(mockFirebaseMessaging.deleteToken).toHaveBeenCalledTimes(1)
  })
})
