/**
 * US-30 and US-31 against a mocked service, and the states of §6.3 at this step.
 */
import Clipboard from '@react-native-clipboard/clipboard'
import { act, fireEvent, render, waitFor } from '@testing-library/react-native'
import React from 'react'
import { RefreshControl, TextInput } from 'react-native'

import { BasicAppContext } from '../../../../__tests__/helpers/app'
import en from '../../../localization/en/en.json'
import fr from '../../../localization/fr/fr.json'
import ptBr from '../../../localization/pt-br/pt-br.json'
import { testIdWithKey } from '../../../utils/testable'
import { WATCH_HEADER } from '../client'
import { setControlRoomEnabled } from '../controlRoomFlag'
import { controlRoom } from '../controller'
import { ControlRoomRow } from '../ControlRoomRow'
import ControlRoom from '../screens/ControlRoom'
import ControlRoomAgent from '../screens/ControlRoomAgent'
import { POLL_MS } from '../useControlRoom'

import { MockControlRoom, mockPorts, PERSONA, SERVICE_DID } from './fixtures/mockService'

jest.mock('@bifold/credo-tsp-adapter', () => ({}))
jest.mock('@bifold/react-hooks', () => ({ useAgent: () => ({ agent: mockAgent }) }))
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('../../../../__mocks__/@react-navigation/native'),
  useIsFocused: () => true,
}))
jest.mock('../ports', () => ({ controlRoomPorts: () => mockPhone }))
jest.mock('../../../screens/agents/ConnectAgentScreen', () => ({ AgentScanCamera: () => null }))

const mockAgent = {}
let mockPhone: ReturnType<typeof mockPorts>
let service: MockControlRoom

const id = (key: string) => testIdWithKey(key)
const navigation = { navigate: jest.fn(), goBack: jest.fn(), canGoBack: () => true }
const list = () => (
  <BasicAppContext>
    <ControlRoom navigation={navigation as never} route={{} as never} />
  </BasicAppContext>
)

beforeEach(() => {
  service = new MockControlRoom()
  mockPhone = mockPorts(service)
  controlRoom.reset()
  navigation.navigate.mockClear()
  navigation.goBack.mockClear()
  setControlRoomEnabled(true)
})
afterEach(() => {
  setControlRoomEnabled(false)
  jest.useRealTimers()
})

async function paste(code = SERVICE_DID) {
  const tree = render(list())
  jest.spyOn(Clipboard, 'getString').mockResolvedValue(code)
  await waitFor(() => tree.getByTestId(id('ControlRoomPaste')))
  fireEvent.press(tree.getByTestId(id('ControlRoomPaste')))
  return tree
}

async function connect() {
  const tree = await paste()
  await waitFor(() => tree.getByTestId(id('ControlRoomConnect')))
  fireEvent.press(tree.getByTestId(id('ControlRoomConnect')))
  await waitFor(() => tree.getByTestId(id('ControlRoomAgent-agent-3')))
  return tree
}

describe('connecting (US-31)', () => {
  it('offers scan and paste and no field for an address', async () => {
    const tree = render(list())
    await waitFor(() => tree.getByTestId(id('ControlRoomScan')))
    expect(tree.getByText('ControlRoom.ScanTheCode')).toBeTruthy()
    expect(tree.getByTestId(id('ControlRoomPaste'))).toBeTruthy()
    expect(tree.UNSAFE_queryAllByType(TextInput)).toHaveLength(0)
    expect(service.requests).toHaveLength(0)
  })

  it('confirms the origin, then lists the agents', async () => {
    const tree = await paste()
    await waitFor(() => tree.getByTestId(id('ControlRoomConnect')))
    expect(tree.getByText('ControlRoom.ConnectTo')).toBeTruthy()
    expect(mockPhone.sign).not.toHaveBeenCalled()
    fireEvent.press(tree.getByTestId(id('ControlRoomConnect')))
    await waitFor(() => tree.getByText('Example team'))
  })

  it("shows Can't verify for a code that is not one, and scans again", async () => {
    const tree = await paste('https://control.example.org')
    await waitFor(() => tree.getByText('ControlRoom.CantVerify'))
    fireEvent.press(tree.getByTestId(id('ControlRoomScanAgain')))
    expect(tree.getByText('ControlRoom.ScanTheCode')).toBeTruthy()
  })

  it('shows the not-on-roster message and offers the DID to give a maintainer', async () => {
    service.roster.clear()
    const tree = await paste()
    await waitFor(() => tree.getByTestId(id('ControlRoomConnect')))
    fireEvent.press(tree.getByTestId(id('ControlRoomConnect')))
    await waitFor(() => tree.getByText('ControlRoom.NotOnRoster'))
    expect(tree.getByTestId(id('ControlRoomCopyMyId'))).toBeTruthy()
  })

  it('shows who it will sign in as, with the whole DID, when there is one identity', async () => {
    const tree = await paste()
    await waitFor(() => tree.getByTestId(id('ControlRoomConnect')))
    expect(tree.getByText('ControlRoom.SignInAs')).toBeTruthy()
    expect(tree.getByText(PERSONA)).toBeTruthy()
  })

  it('disconnects from the list', async () => {
    const tree = await connect()
    fireEvent.press(tree.getByTestId(id('ControlRoomDisconnect')))
    fireEvent.press(tree.getByTestId(id('ControlRoomDisconnectConfirm')))
    await waitFor(() => tree.getByText('ControlRoom.ScanTheCode'))
    expect(mockPhone.store.value).toBeUndefined()
  })

  it('asks before disconnecting, and Cancel keeps the connection', async () => {
    const tree = await connect()
    fireEvent.press(tree.getByTestId(id('ControlRoomDisconnect')))
    expect(tree.getByText('ControlRoom.DisconnectNeedsCode')).toBeTruthy()
    expect(mockPhone.store.value).toBeDefined()
    fireEvent.press(tree.getByTestId(id('ControlRoomDisconnectCancel')))
    expect(tree.getByTestId(id('ControlRoomDisconnect'))).toBeTruthy()
    expect(tree.queryByText('ControlRoom.DisconnectNeedsCode')).toBeNull()
    expect(mockPhone.store.value).toBeDefined()
  })

  it('disconnects from "not on a roster"', async () => {
    await connect().then((tree) => tree.unmount())
    service.roster.clear()
    service.endSessions()
    const tree = render(list())
    await waitFor(() => tree.getByText('ControlRoom.NotOnRoster'))
    fireEvent.press(tree.getByTestId(id('ControlRoomDisconnect')))
    fireEvent.press(tree.getByTestId(id('ControlRoomDisconnectConfirm')))
    await waitFor(() => tree.getByText('ControlRoom.ScanTheCode'))
    expect(mockPhone.store.value).toBeUndefined()
  })

  it('keeps "Cancelled" until dismissed', async () => {
    mockPhone.confirmOwner.mockResolvedValueOnce({ ok: false, reason: 'cancelled' })
    const tree = await paste()
    await waitFor(() => tree.getByTestId(id('ControlRoomConnect')))
    fireEvent.press(tree.getByTestId(id('ControlRoomConnect')))
    await waitFor(() => tree.getByText('ControlRoom.Cancelled'))
    fireEvent.press(tree.getByTestId(id('ControlRoomNotice')))
    expect(tree.queryByText('ControlRoom.Cancelled')).toBeNull()
  })
})

describe('the agents (US-30)', () => {
  it('lists what waits, then "Yours", then the team\'s, each with its step and one word', async () => {
    const tree = await connect()
    const order = tree.UNSAFE_root.findAll(
      (n) => typeof n.type === 'string' && typeof n.props.children === 'string'
    ).map((n) => n.props.children as string)
    const at = (text: string) => order.indexOf(text)
    const line = (agentId: string) => order.findIndex((text) => text.startsWith(`${agentId} · `))
    expect(line('agent-3')).toBeLessThan(at('ControlRoom.Yours'))
    expect(at('ControlRoom.Yours')).toBeLessThan(line('agent-5'))
    expect(line('agent-9')).toBeLessThan(at('ControlRoom.Team'))
    expect(at('ControlRoom.Team')).toBeLessThan(line('agent-7'))
    expect(tree.getByText('7.8 Dispatcher')).toBeTruthy()
    expect(tree.getByText('ControlRoom.Word.WaitingForYou')).toBeTruthy()
    expect(tree.getByText('ControlRoom.Word.Paused')).toBeTruthy()
    expect(tree.getAllByText('ControlRoom.Word.Working')).toHaveLength(2)
    fireEvent.press(tree.getByTestId(id('ControlRoomAgent-agent-5')))
    expect(navigation.navigate).toHaveBeenCalledWith('Control room agent', { agentId: 'agent-5' })
  })

  const texts = (tree: ReturnType<typeof render>) =>
    tree.UNSAFE_root.findAll((n) => typeof n.type === 'string' && typeof n.props.children === 'string').map(
      (n) => n.props.children as string
    )
  const waits = (agentId: string) => {
    service.agents = service.agents.map((a) => (a.id === agentId ? { ...a, word: 'Waiting for you' as const } : a))
  }

  it('makes what waits for you the heading, above "Yours", with the step before the agent', async () => {
    const tree = await connect()
    const order = texts(tree)
    const at = (text: string) => order.indexOf(text)
    expect(at('ControlRoom.OneWaits')).toBeGreaterThanOrEqual(0)
    expect(at('ControlRoom.OneWaits')).toBeLessThan(at('Example team'))
    // The agent's id is on the second line, never a title of its own.
    expect(at('agent-3')).toBe(-1)
    const card = tree.getByTestId(id('ControlRoomAgent-agent-3'))
    expect(card.props.accessibilityLabel).toMatch(/^7\.6 .*, agent-3 · ControlRoom\.Where/)
    expect(card.props.accessibilityValue).toEqual({ text: 'ControlRoom.Word.WaitingForYou' })
    expect(at('ControlRoom.Word.WaitingForYou')).toBeLessThan(at('ControlRoom.Yours'))
    expect(tree.getAllByTestId(id('ControlRoomAgent-agent-3'))).toHaveLength(1)
  })

  it("does not tell a developer that a teammate's question waits for them", async () => {
    await connect().then((tree) => tree.unmount())
    service.agents = service.agents.map((a) => ({ ...a, word: a.id === 'agent-7' ? 'Waiting for you' : 'Working' }))
    await act(async () => controlRoom.refresh('again', true))
    const tree = render(list())
    await waitFor(() => tree.getByText('ControlRoom.Word.WaitingForYou'))
    expect(tree.queryByText('ControlRoom.OneWaits')).toBeNull()
    const order = texts(tree)
    expect(order.indexOf('ControlRoom.Team')).toBeLessThan(order.indexOf('ControlRoom.Word.WaitingForYou'))
  })

  /** A maintainer, "Ana", with their own agent-3 and a teammate's agent-7 waiting, the teammate's listed first. */
  async function twoWait() {
    await connect().then((tree) => tree.unmount())
    service.role = 'maintainer'
    waits('agent-7')
    service.agents = [
      ...service.agents.filter((a) => a.id === 'agent-7'),
      ...service.agents.filter((a) => a.id !== 'agent-7'),
    ]
    await act(async () => controlRoom.refresh('again', true))
  }
  const translations = () => {
    const t = jest.fn((key: string, _values?: Record<string, unknown>) => key)
    const spy = jest
      .spyOn(require('react-i18next'), 'useTranslation')
      .mockReturnValue({ t, i18n: { language: 'en', t } } as never)
    return { t, restore: () => spy.mockRestore() }
  }
  const waitingIds = (tree: ReturnType<typeof render>) => {
    const order = texts(tree)
    return order
      .slice(0, order.indexOf('ControlRoom.Yours'))
      .filter((text) => text.startsWith('agent-'))
      .map((text) => text.split(' ')[0])
  }

  it("counts every waiting agent for a maintainer, a teammate's too, their own first", async () => {
    await twoWait()
    const { t, restore } = translations()
    const tree = render(list())
    await waitFor(() => tree.getByText('ControlRoom.SomeWait'))
    expect(t).toHaveBeenCalledWith('ControlRoom.SomeWait', { n: 2 })
    expect(waitingIds(tree)).toEqual(['agent-3', 'agent-7'])
    // Its only agent moved up, so there is no empty "Team".
    expect(texts(tree)).not.toContain('ControlRoom.Team')
    restore()
  })

  it('keeps the count and the order, and offers nothing more, when a pull or "Try again" fails', async () => {
    await twoWait()
    const tree = render(list())
    await waitFor(() => tree.getByTestId(id('ControlRoomInviteRow')))
    service.down = true
    const unchanged = () => {
      expect(tree.getByText('ControlRoom.SomeWait')).toBeTruthy()
      expect(waitingIds(tree)).toEqual(['agent-3', 'agent-7'])
      // What only a maintainer is offered stays gated on the role being read again.
      expect(controlRoom.getState().role).toBeUndefined()
      expect(tree.queryByTestId(id('ControlRoomInviteRow'))).toBeNull()
      expect(tree.queryByTestId(id('ControlRoomDecisions'))).toBeNull()
    }
    await act(async () => tree.UNSAFE_getByType(RefreshControl).props.onRefresh())
    await waitFor(() => tree.getByTestId(id('ControlRoomTryAgain')))
    unchanged()
    await act(async () => {
      fireEvent.press(tree.getByTestId(id('ControlRoomTryAgain')))
    })
    unchanged()

    // A role read since then takes its place.
    service.down = false
    service.role = 'developer'
    await act(async () => controlRoom.refresh('again', true))
    await waitFor(() => tree.getByText('ControlRoom.OneWaits'))
    expect(waitingIds(tree)).toEqual(['agent-3'])
  })

  it('keeps Invite and Disconnect at the foot, Invite for a maintainer only', async () => {
    const actions = (tree: ReturnType<typeof render>) =>
      tree.queryAllByRole('button').map((b) => b.props.testID as string)
    const developer = await connect()
    expect(actions(developer).at(-1)).toBe(id('ControlRoomDisconnect'))
    expect(actions(developer)).not.toContain(id('ControlRoomInviteRow'))
    developer.unmount()

    service.role = 'maintainer'
    await act(async () => controlRoom.refresh('again', true))
    const maintainer = render(list())
    await waitFor(() => maintainer.getByTestId(id('ControlRoomInviteRow')))
    expect(actions(maintainer).slice(-2)).toEqual([id('ControlRoomInviteRow'), id('ControlRoomDisconnect')])
    fireEvent.press(maintainer.getByTestId(id('ControlRoomInviteRow')))
    expect(navigation.navigate).toHaveBeenCalledWith('Control room invite')
  })

  it('reads again every 15 s while open, and stops when closed', async () => {
    jest.useFakeTimers()
    const tree = await connect()
    const reads = () => service.requests.filter((r) => r.url.endsWith('/agents')).length
    const first = reads()
    await act(async () => jest.advanceTimersByTime(POLL_MS))
    expect(reads()).toBe(first + 1)
    service.agents = [{ ...service.agents[0], id: 'agent-11' }]
    await act(async () => jest.advanceTimersByTime(POLL_MS))
    await waitFor(() => tree.getByTestId(id('ControlRoomAgent-agent-11')))
    tree.unmount()
    const last = reads()
    await act(async () => jest.advanceTimersByTime(4 * POLL_MS))
    expect(reads()).toBe(last)
  })

  it('marks the timed reads as nobody’s, and not the opening one or a pull', async () => {
    jest.useFakeTimers()
    const tree = await connect()
    const marks = () =>
      mockPhone.fetch.mock.calls
        .filter(([url]) => url.endsWith('/agents'))
        .map(([, init]) => (init?.headers as Record<string, string>)[WATCH_HEADER] === '1')
    expect(marks()).not.toContain(true)
    const opened = marks().length
    await act(async () => jest.advanceTimersByTime(POLL_MS))
    await act(async () => jest.advanceTimersByTime(POLL_MS))
    expect(marks().slice(opened)).toEqual([true, true])
    await act(async () => tree.UNSAFE_getByType(RefreshControl).props.onRefresh())
    expect(marks().slice(opened + 2)).toEqual([false])
    tree.unmount()
  })

  it('tells the controller when an agent’s page closes itself', async () => {
    await connect().then((tree) => tree.unmount())
    const left = jest.spyOn(controlRoom, 'leftByItself')
    render(
      <BasicAppContext>
        <ControlRoomAgent navigation={navigation as never} route={{ params: { agentId: 'agent-gone' } } as never} />
      </BasicAppContext>
    )
    await waitFor(() => expect(navigation.goBack).toHaveBeenCalled())
    expect(left).toHaveBeenCalled()
    left.mockRestore()
  })

  it('does not mark the next opening when the page closes because the switch went off', async () => {
    await connect().then((tree) => tree.unmount())
    const left = jest.spyOn(controlRoom, 'leftByItself')
    setControlRoomEnabled(false)
    navigation.goBack.mockClear()
    render(
      <BasicAppContext>
        <ControlRoomAgent navigation={navigation as never} route={{ params: { agentId: 'agent-gone' } } as never} />
      </BasicAppContext>
    )
    await waitFor(() => expect(navigation.goBack).toHaveBeenCalled())
    expect(left).not.toHaveBeenCalled()
    left.mockRestore()
  })

  it('keeps the last status under the banner when the service cannot be reached', async () => {
    jest.useFakeTimers()
    const tree = await connect()
    service.down = true
    await act(async () => jest.advanceTimersByTime(POLL_MS))
    await waitFor(() => tree.getByText('ControlRoom.CantReachSince'))
    expect(tree.getByTestId(id('ControlRoomAgent-agent-3'))).toBeTruthy()
    service.down = false
    fireEvent.press(tree.getByTestId(id('ControlRoomTryAgain')))
    await waitFor(() => expect(tree.queryByTestId(id('ControlRoomUnreachable'))).toBeNull())
  })

  it('never reached: the banner alone, not "No agents are running."', async () => {
    await connect().then((tree) => tree.unmount())
    controlRoom.reset()
    service.down = true
    const tree = render(list())
    await waitFor(() => tree.getByText('ControlRoom.CantReach'))
    expect(tree.queryByText('ControlRoom.NoAgents')).toBeNull()
  })

  it('says when no agents are running, and shows the origin until a name is published', async () => {
    const tree = await paste()
    service.agents = []
    service.teamName = undefined
    await waitFor(() => tree.getByTestId(id('ControlRoomConnect')))
    fireEvent.press(tree.getByTestId(id('ControlRoomConnect')))
    await waitFor(() => tree.getByText('ControlRoom.NoAgents'))
    expect(tree.getByText('control.example.org')).toBeTruthy()
  })

  it("the agent's page shows the step, and a developer is offered Pause and nothing else", async () => {
    await connect().then((tree) => tree.unmount())
    const tree = render(
      <BasicAppContext>
        <ControlRoomAgent navigation={navigation as never} route={{ params: { agentId: 'agent-5' } } as never} />
      </BasicAppContext>
    )
    await waitFor(() => tree.getByText('7.8 Dispatcher'))
    expect(tree.getByText('ControlRoom.Phase.ApplyingFixes')).toBeTruthy()
    expect(tree.queryAllByRole('button').map((b) => b.props.testID)).toEqual([id('ControlRoomPause')])
  })
})

describe('the AI agents row', () => {
  const row = () => (
    <BasicAppContext>
      <ControlRoomRow />
    </BasicAppContext>
  )

  it('is not there while the switch is off, and appears without a remount when it is turned on', async () => {
    setControlRoomEnabled(false)
    const tree = render(row())
    expect(tree.queryByTestId(id('ControlRoomRow'))).toBeNull()
    act(() => setControlRoomEnabled(true))
    await waitFor(() => tree.getByText('ControlRoom.RowConnect'))
    act(() => setControlRoomEnabled(false))
    expect(tree.queryByTestId(id('ControlRoomRow'))).toBeNull()
    expect(service.requests).toHaveLength(0)
  })

  it("shows the team's name and count once connected", async () => {
    await connect().then((tree) => tree.unmount())
    const tree = render(row())
    expect(tree.getByText('Example team')).toBeTruthy()
    expect(tree.getByText('ControlRoom.AgentCount')).toBeTruthy()
  })
})

describe('the words', () => {
  const keys = (o: object, prefix = ''): string[] =>
    Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? [prefix + k] : keys(v, `${prefix}${k}.`)))

  it('are in every locale', () => {
    expect(keys(fr.ControlRoom)).toEqual(keys(en.ControlRoom))
    expect(keys(ptBr.ControlRoom)).toEqual(keys(en.ControlRoom))
  })

  it('show no Markdown backticks, which the screens would print as they are', () => {
    for (const words of [en, fr, ptBr]) expect(JSON.stringify(words.ControlRoom)).not.toContain('`')
  })

  it('cover every key the module asks for', () => {
    const fs = jest.requireActual('fs')
    const path = jest.requireActual('path')
    const root = path.join(__dirname, '..')
    const source = fs
      .readdirSync(root, { recursive: true })
      .filter((f: string) => /\.tsx?$/.test(f) && !f.includes('__tests__'))
      .map((f: string) => fs.readFileSync(path.join(root, f), 'utf8'))
      .join('\n')
    const asked = [...source.matchAll(/'ControlRoom\.([A-Za-z.]+)'/g)].map((m) => m[1])
    expect(asked.length).toBeGreaterThan(30)
    expect(asked.filter((k) => !keys(en.ControlRoom).includes(k))).toEqual([])
  })
})
