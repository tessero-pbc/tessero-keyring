/**
 * Sign-in apps: each state the page can be in, what the Remove sheet says it does not do, and Keep it sending nothing,
 * with the words each language ships.
 */
import { useFocusEffect } from '@react-navigation/native'
import { act, fireEvent, render } from '@testing-library/react-native'
import React from 'react'

import { useAgent } from '@bifold/react-hooks'

import { BasicAppContext } from '../../../../__tests__/helpers/app'
import en from '../../../localization/en/en.json'
import fr from '../../../localization/fr/fr.json'
import ptBr from '../../../localization/pt-br/pt-br.json'
import { testIdWithKey } from '../../../utils/testable'
import { listSignInApps, removeSignInApp, type SignInApp, type SignInAppList } from '../module/signInApps'
import { DeviceActionRefused } from '../module/vtaOwner'
import { didHashKey } from '../screens/testIdKey'
import VtaSignInApps from '../screens/VtaSignInApps'

jest.mock('@bifold/credo-tsp-adapter', () => ({}))
jest.mock('../module/signInApps', () => ({ listSignInApps: jest.fn(), removeSignInApp: jest.fn() }))

let mockLanguage: unknown
// The language's own words, with their values put in.
jest.mock('react-i18next', () => {
  const t = (key: string, values: Record<string, unknown> = {}) => {
    const found = key.split('.').reduce<unknown>((at, part) => (at as Record<string, unknown>)?.[part], mockLanguage)
    if (typeof found !== 'string') return key
    return found.replace(/\{\{(\w+)\}\}/g, (_, name) => String(values[name] ?? (name === 'appName' ? 'Keyring' : '')))
  }
  return {
    useTranslation: () => ({ t, i18n: { language: 'en', t, changeLanguage: () => new Promise(() => {}) } }),
    initReactI18next: { type: '3rdParty', init: jest.fn() },
    Trans: ({ i18nKey }: { i18nKey: string }) => i18nKey,
  }
})

const APP = 'did:webvh:QmApp:login.example.org'
const KEY = didHashKey(APP)
const id = (key: string) => testIdWithKey(key)
const mockListApps = listSignInApps as jest.Mock
const mockRemove = removeSignInApp as jest.Mock

const app = (over: Partial<SignInApp['identities'][number]> = {}): SignInApp => ({
  did: APP,
  identities: [
    {
      vtaDid: 'did:webvh:QmA:agent',
      agentName: 'Home agent',
      did: 'did:webvh:QmP:host:persona',
      entryId: 'e1',
      addedAt: '2026-12-20T10:00:00Z',
      agentSilent: false,
      ...over,
    },
  ],
})
const list = (over: Partial<SignInAppList> = {}): SignInAppList => ({
  apps: [app()],
  silentAgents: [],
  agentCount: 1,
  ...over,
})

const show = async () => {
  const tree = render(
    <BasicAppContext>
      <VtaSignInApps />
    </BasicAppContext>
  )
  await act(async () => undefined)
  return tree
}
type Tree = Awaited<ReturnType<typeof show>>
const press = async (tree: Tree, testID: string) => {
  await act(async () => {
    fireEvent.press(tree.getByTestId(id(testID)))
  })
}
const removeIt = async (tree: Tree) => {
  await press(tree, `SignInAppRemove_${KEY}`)
  await press(tree, 'RemoveSignInAppSheetRemove')
}

beforeEach(() => {
  mockLanguage = en
  mockListApps.mockReset()
  mockRemove.mockReset()
  mockListApps.mockResolvedValue(list())
  ;(useFocusEffect as jest.Mock).mockImplementation((effect: () => void) =>
    require('react').useEffect(effect, [effect])
  )
  ;(useAgent as jest.Mock).mockReturnValue({ agent: {} })
})

describe.each([
  ['en', en],
  ['fr', fr],
  ['pt-br', ptBr],
])('Sign-in apps in %s', (_name, words) => {
  beforeEach(() => {
    mockLanguage = words
  })

  it('has every string the English has', () => {
    expect(Object.keys(words.SignInApps).sort()).toEqual(Object.keys(en.SignInApps).sort())
    expect(words.Screens.VtaSignInApps).toBeTruthy()
  })

  it('shows an app by its address, when it was added, and Remove named for it', async () => {
    const tree = await show()
    expect(tree.getByTestId(id(`SignInApp_${KEY}`))).toHaveTextContent(/login\.example\.org/)
    expect(tree.getByTestId(id(`SignInAppAdded_${KEY}`))).toHaveTextContent(/2026/)
    expect(tree.getByTestId(id(`SignInAppRemove_${KEY}`)).props.accessibilityLabel).toContain('login.example.org')
    expect(tree.getByTestId(id(`SignInAppIdentity_${KEY}Toggle`))).toHaveTextContent(
      new RegExp(words.SignInApps.Identity)
    )
    // Kept by is said only with more than one agent.
    expect(tree.queryByText(/Home agent/)).toBeNull()
  })

  it('Remove reads as its title and spoken name do, on the card and on the sheet', async () => {
    const tree = await show()
    const card = tree.getByTestId(id(`SignInAppRemove_${KEY}`))
    const verb = words.Devices.Remove
    expect(card).toHaveTextContent(verb)
    expect(card.props.accessibilityLabel.startsWith(verb)).toBe(true)
    await press(tree, `SignInAppRemove_${KEY}`)
    expect(tree.getByTestId(id('RemoveSignInAppSheetRemove'))).toHaveTextContent(verb)
    expect(words.SignInApps.RemoveTitle.startsWith(verb)).toBe(true)
  })

  it("the sheet says what removing doesn't do; Keep it sends nothing", async () => {
    const tree = await show()
    await press(tree, `SignInAppRemove_${KEY}`)
    for (const line of ['RemoveSession', 'RemoveNotTold', 'RemoveIdentity'] as const) {
      expect(tree.getByText(words.SignInApps[line])).toBeTruthy()
    }
    await press(tree, 'RemoveSignInAppSheetKeep')
    expect(tree.queryByTestId(id('RemoveSignInAppSheet'))).toBeNull()
    expect(mockRemove).not.toHaveBeenCalled()
  })

  it('removed: said, and the app is off the list', async () => {
    mockRemove.mockResolvedValue({ kind: 'removed' })
    const tree = await show()
    mockListApps.mockResolvedValue(list({ apps: [] }))
    await removeIt(tree)
    expect(mockRemove).toHaveBeenCalledWith(expect.anything(), APP)
    expect(tree.getByTestId(id('SignInAppsRemoved'))).toHaveTextContent(/login\.example\.org/)
    expect(tree.queryByTestId(id(`SignInApp_${KEY}`))).toBeNull()
    expect(tree.getByTestId(id('SignInAppsEmpty'))).toHaveTextContent(words.SignInApps.Empty)
  })
})

describe('the other states', () => {
  it('loading, then the list', async () => {
    mockListApps.mockReturnValue(new Promise(() => {}))
    const tree = await show()
    expect(tree.queryByTestId(id('SignInAppsEmpty'))).toBeNull()
    expect(tree.UNSAFE_getByType(require('react-native').ActivityIndicator)).toBeTruthy()
  })

  it('not linked', async () => {
    mockListApps.mockResolvedValue(list({ apps: [], agentCount: 0 }))
    const tree = await show()
    expect(tree.getByTestId(id('SignInAppsNotLinked'))).toBeTruthy()
    expect(tree.queryByTestId(id('SignInAppsEmpty'))).toBeNull()
  })

  it('a list that failed is said, and Try again reads it again', async () => {
    mockListApps.mockRejectedValueOnce(new Error('no linked agent answered'))
    const tree = await show()
    expect(tree.getByTestId(id('SignInAppsUnread'))).toHaveTextContent(en.SignInApps.Unread)
    await press(tree, 'SignInAppsTryAgain')
    expect(tree.queryByTestId(id('SignInAppsUnread'))).toBeNull()
    expect(tree.getByTestId(id(`SignInApp_${KEY}`))).toBeTruthy()
  })

  it('a silent agent: what is known, a notice, and no Remove for an app known only from this phone', async () => {
    mockListApps.mockResolvedValue(
      list({ apps: [app({ agentSilent: true })], silentAgents: ['Home agent'], agentCount: 2 })
    )
    const tree = await show()
    expect(tree.getByTestId(id('SignInAppsSilent'))).toHaveTextContent(/Home agent/)
    expect(tree.getByTestId(id(`SignInApp_${KEY}`))).toHaveTextContent(/Kept by Home agent/)
    expect(tree.queryByTestId(id(`SignInAppRemove_${KEY}`))).toBeNull()
  })

  it('no apps but a silent agent is not said to be empty', async () => {
    mockListApps.mockResolvedValue(list({ apps: [], silentAgents: ['Work agent'], agentCount: 2 }))
    const tree = await show()
    expect(tree.queryByTestId(id('SignInAppsEmpty'))).toBeNull()
  })

  it('removing: busy, and Remove disabled', async () => {
    let finish: (value: unknown) => void = () => undefined
    mockRemove.mockReturnValue(new Promise((resolve) => (finish = resolve)))
    const tree = await show()
    await removeIt(tree)
    const button = tree.getByTestId(id(`SignInAppRemove_${KEY}`))
    expect(button.props.accessibilityState).toMatchObject({ busy: true, disabled: true })
    await act(async () => finish({ kind: 'removed' }))
  })

  it('partial: names the agents that may keep it', async () => {
    mockRemove.mockResolvedValue({ kind: 'partial', agents: ['Work agent'] })
    const tree = await show()
    await removeIt(tree)
    expect(tree.getByTestId(id('SignInAppsPartial'))).toHaveTextContent(/may still be kept by Work agent/)
  })

  it("refused: the agent's refusal in words, and the app stays", async () => {
    mockRemove.mockRejectedValue(new DeviceActionRefused('notPermitted'))
    const tree = await show()
    await removeIt(tree)
    expect(tree.getByTestId(id('SignInAppsError'))).toHaveTextContent(en.CreateAgent.Device.notPermitted)
    expect(tree.getByTestId(id(`SignInApp_${KEY}`))).toBeTruthy()
  })
})
