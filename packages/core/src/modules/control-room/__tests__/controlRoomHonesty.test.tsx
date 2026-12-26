/**
 * What the phone may say of a request (J5): only what the service or the runner has confirmed, and never a silent end.
 */
import { act, fireEvent, render, waitFor } from '@testing-library/react-native'
import React from 'react'
import { Linking } from 'react-native'

import { BasicAppContext } from '../../../../__tests__/helpers/app'
import en from '../../../localization/en/en.json'
import fr from '../../../localization/fr/fr.json'
import ptBr from '../../../localization/pt-br/pt-br.json'
import { testIdWithKey } from '../../../utils/testable'
import { setControlRoomEnabled } from '../controlRoomFlag'
import { PAUSE_LIFE_MS } from '../requests'
import { controlRoom } from '../controller'
import ControlRoom from '../screens/ControlRoom'
import ControlRoomAgent from '../screens/ControlRoomAgent'
import { POLL_MS } from '../useControlRoom'

import { MockControlRoom, mockPorts, ORIGIN, SERVICE_DID } from './fixtures/mockService'

jest.mock('@bifold/credo-tsp-adapter', () => ({}))
jest.mock('@bifold/react-hooks', () => ({ useAgent: () => ({ agent: mockAgent }) }))
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('../../../../__mocks__/@react-navigation/native'),
  useIsFocused: () => true,
}))
jest.mock('../ports', () => ({ controlRoomPorts: () => mockPhone }))
jest.mock('../../../screens/agents/ConnectAgentScreen', () => ({ AgentScanCamera: () => null }))
// Keys with their values, so that what a line is filled with can be seen.
jest.mock('react-i18next', () => ({
  ...jest.requireActual('react-i18next'),
  useTranslation: () => ({ t: mockT, i18n: { language: 'en', t: mockT } }),
}))

const mockT = (key: string, values?: Record<string, unknown>) =>
  values ? `${key} ${Object.values(values).join('|')}` : key
const mockAgent = {}
let mockPhone: ReturnType<typeof mockPorts>
let service: MockControlRoom

const RUN = 'r-1a2b3c4d'
const AFTER_UNTIL = PAUSE_LIFE_MS + POLL_MS
const id = (key: string) => testIdWithKey(key)
const navigation = { navigate: jest.fn(), goBack: jest.fn(), canGoBack: () => true }
let openURL: jest.SpyInstance

beforeEach(async () => {
  service = new MockControlRoom()
  service.agents = service.agents.map((a) => (a.id === 'agent-5' ? { ...a, id: RUN } : a))
  mockPhone = mockPorts(service)
  controlRoom.reset()
  setControlRoomEnabled(true)
  openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true)
  await controlRoom.load(mockPhone)
  await controlRoom.readCode(SERVICE_DID)
  await controlRoom.connect('connect')
  mockPhone.confirmOwner.mockClear()
  mockPhone.sign.mockClear()
})
afterEach(() => {
  setControlRoomEnabled(false)
  openURL.mockRestore()
  jest.useRealTimers()
})

async function openAgent(agentId: string) {
  const tree = render(
    <BasicAppContext>
      <ControlRoomAgent navigation={navigation as never} route={{ params: { agentId } } as never} />
    </BasicAppContext>
  )
  await waitFor(() => tree.getByTestId(id('ControlRoomAgentPage')))
  await waitFor(() => expect(controlRoom.getState().role).toBeDefined())
  return tree
}

type Tree = Awaited<ReturnType<typeof openAgent>>

async function press(tree: Tree, key: string) {
  await act(async () => {
    fireEvent.press(tree.getByTestId(id(key)))
  })
}

async function confirm(tree: Tree, action: 'Pause' | 'Resume') {
  await press(tree, `ControlRoom${action}`)
  await press(tree, 'ControlRoomActionConfirm')
}

const advance = (ms: number) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)))
const change = (agentId: string, patch: Record<string, string>) => {
  service.agents = service.agents.map((a) => (a.id === agentId ? { ...a, ...patch } : a))
}
const reread = () => act(async () => controlRoom.refresh('again'))
const shows = (tree: Tree, line: string) => expect(tree.getByText(line)).toBeTruthy()
const lacks = (tree: Tree, line: string) => expect(tree.queryByText(line)).toBeNull()

describe('a request is only sent until its runner answers', () => {
  it.each([
    ['the service says nothing of the runner', undefined],
    ['the runner has not answered', null],
  ])('claims no effect when %s', async (_, result) => {
    service.runnerResult = result
    const tree = await openAgent(RUN)
    await confirm(tree, 'Pause')
    await waitFor(() => tree.getByTestId(id('ControlRoomReceived')))
    shows(tree, 'ControlRoom.Sent')
    shows(tree, 'ControlRoom.AwaitingRunner')
    shows(tree, 'ControlRoom.HandStarted')
    lacks(tree, 'ControlRoom.Pausing')
  })

  it('says "Pausing" once the runner does, and keeps it past the request’s time', async () => {
    jest.useFakeTimers()
    service.runnerResult = null
    const tree = await openAgent(RUN)
    await confirm(tree, 'Pause')
    lacks(tree, 'ControlRoom.Pausing')
    service.runnerResult = { state: 'pausing', changed: true }
    await reread()
    shows(tree, 'ControlRoom.Pausing')
    lacks(tree, 'ControlRoom.HandStarted')
    await advance(AFTER_UNTIL)
    shows(tree, 'ControlRoom.Pausing')
    change(RUN, { word: 'Paused' })
    await reread()
    expect(tree.queryByTestId(id('ControlRoomReceived'))).toBeNull()
    expect(tree.queryByTestId(id('ControlRoomRequestNotice'))).toBeNull()
  })

  it('says a pause the runner did not take up failed', async () => {
    service.runnerResult = { state: 'working', changed: false }
    const tree = await openAgent(RUN)
    await confirm(tree, 'Pause')
    await waitFor(() => tree.getByTestId(id('ControlRoomRequestNotice')))
    shows(tree, 'ControlRoom.CantPause')
    expect(tree.getByTestId(id('ControlRoomPause'))).toBeTruthy()
  })

  it('says a resume the runner did not take up failed', async () => {
    service.runnerResult = { state: 'paused', changed: false }
    const tree = await openAgent('agent-9')
    await confirm(tree, 'Resume')
    await waitFor(() => tree.getByTestId(id('ControlRoomRequestNotice')))
    shows(tree, 'ControlRoom.CantResume')
    // still so on the next read, and gone once somebody else has restarted it
    await reread()
    shows(tree, 'ControlRoom.CantResume')
    change('agent-9', { word: 'Working' })
    await reread()
    lacks(tree, 'ControlRoom.CantResume')
  })

  it.each([
    { state: 'starting', changed: true },
    // delivered to the runner twice: the second time nothing is changed, and the agent has restarted all the same
    { state: 'starting', changed: false },
    { state: 'waitingForPerson', changed: false },
  ])('follows a resume that restarted the agent (%o)', async (result) => {
    service.runnerResult = result
    const tree = await openAgent('agent-9')
    await confirm(tree, 'Resume')
    await waitFor(() => tree.getByTestId(id('ControlRoomReceived')))
    expect(tree.queryByTestId(id('ControlRoomRequestNotice'))).toBeNull()
    change('agent-9', { word: 'Working' })
    await reread()
    expect(tree.queryByTestId(id('ControlRoomReceived'))).toBeNull()
    expect(tree.queryByTestId(id('ControlRoomRequestNotice'))).toBeNull()
  })

  it.each([
    ['Pause' as const, RUN, null],
    ['Pause' as const, RUN, { state: 'working', changed: false }],
    ['Resume' as const, 'agent-9', null],
  ])('says a hand-started agent cannot be reached by a %s', async (action, agentId, result) => {
    service.handStarted = true
    service.runnerResult = result
    const tree = await openAgent(agentId)
    await confirm(tree, action)
    await waitFor(() => tree.getByTestId(id('ControlRoomRequestNotice')))
    shows(tree, 'ControlRoom.HandStartedCannot')
    lacks(tree, 'ControlRoom.AlreadyDone ControlRoom.Pause')
    expect(tree.queryByTestId(id('ControlRoomReceived'))).toBeNull()
  })

  it.each(['paused', 'pausing', 'ended'])('never calls a resume done when the agent is %s', async (state) => {
    service.outcome = {
      state: 'done',
      payload: { runs: [{ runId: 'agent-9', state, changed: false }] },
    }
    const tree = await openAgent('agent-9')
    await confirm(tree, 'Resume')
    await waitFor(() => tree.getByTestId(id('ControlRoomRequestNotice')))
    shows(tree, 'ControlRoom.CantResume')
  })

  it.each([
    ['Pause' as const, RUN, 'ControlRoom.NoAnswerPause'],
    ['Resume' as const, 'agent-9', 'ControlRoom.NoAnswerResume'],
  ])('says so when a %s is not answered in time', async (action, agentId, line) => {
    jest.useFakeTimers()
    const tree = await openAgent(agentId)
    await confirm(tree, action)
    await advance(AFTER_UNTIL)
    shows(tree, line)
    expect(tree.queryByTestId(id('ControlRoomReceived'))).toBeNull()
  })

  it('stops saying a pause was not answered once the status shows it took effect', async () => {
    jest.useFakeTimers()
    const tree = await openAgent(RUN)
    await confirm(tree, 'Pause')
    await advance(AFTER_UNTIL)
    shows(tree, 'ControlRoom.NoAnswerPause')
    change(RUN, { word: 'Paused' })
    await reread()
    lacks(tree, 'ControlRoom.NoAnswerPause')
  })

  it('says so when it runs out while the control room cannot be reached', async () => {
    jest.useFakeTimers()
    const tree = await openAgent(RUN)
    await confirm(tree, 'Pause')
    service.down = true
    await advance(AFTER_UNTIL)
    shows(tree, 'ControlRoom.NoAnswerPause')
  })

  it('says so when it runs out after the sign-in was turned down', async () => {
    jest.useFakeTimers()
    const tree = await openAgent(RUN)
    await confirm(tree, 'Pause')
    service.endSessions()
    mockPhone.confirmOwner.mockResolvedValue({ ok: false, reason: 'cancelled' })
    await advance(AFTER_UNTIL)
    shows(tree, 'ControlRoom.NoAnswerPause')
  })

  it('does not call an answered request unanswered', async () => {
    jest.useFakeTimers()
    service.runnerResult = { state: 'paused', changed: true }
    const tree = await openAgent(RUN)
    await confirm(tree, 'Pause')
    await advance(AFTER_UNTIL)
    shows(tree, 'ControlRoom.NotShownYet')
  })
})

describe('a request the service says ran out (runs[].expired)', () => {
  it.each([
    ['Pause' as const, RUN, 'ControlRoom.RanOutPause'],
    ['Resume' as const, 'agent-9', 'ControlRoom.RanOutResume'],
  ])('says so of a %s at once, and lets it be sent again', async (action, agentId, line) => {
    service.runnerResult = null
    const tree = await openAgent(agentId)
    await confirm(tree, action)
    await waitFor(() => tree.getByTestId(id('ControlRoomReceived')))
    service.ranOut = true
    await reread()
    shows(tree, line)
    expect(tree.queryByTestId(id('ControlRoomReceived'))).toBeNull()
    expect(tree.getByTestId(id(`ControlRoom${action}`))).toBeTruthy()
  })

  it('keeps the answer of a runner that did answer', async () => {
    service.runnerResult = { state: 'pausing', changed: true }
    service.ranOut = true
    const tree = await openAgent(RUN)
    await confirm(tree, 'Pause')
    shows(tree, 'ControlRoom.Pausing')
    lacks(tree, 'ControlRoom.RanOutPause')
  })

  it('says a hand-started agent cannot be reached, not that the request ran out', async () => {
    service.handStarted = true
    service.ranOut = true
    const tree = await openAgent(RUN)
    await confirm(tree, 'Pause')
    await waitFor(() => tree.getByTestId(id('ControlRoomRequestNotice')))
    shows(tree, 'ControlRoom.HandStartedCannot')
    lacks(tree, 'ControlRoom.RanOutPause')
  })

  it.each([
    ['Pause' as const, RUN, 'ControlRoom.RanOutPause', 'Paused'],
    ['Resume' as const, 'agent-9', 'ControlRoom.RanOutResume', 'Working'],
  ])('stops saying so of a %s once the status shows it took effect', async (action, agentId, line, word) => {
    service.ranOut = true
    const tree = await openAgent(agentId)
    await confirm(tree, action)
    await waitFor(() => tree.getByTestId(id('ControlRoomRequestNotice')))
    await reread()
    shows(tree, line)
    change(agentId, { word })
    await reread()
    expect(tree.queryByTestId(id('ControlRoomRequestNotice'))).toBeNull()
  })

  it('says so when the reply to the request was lost', async () => {
    service.loseReply = true
    service.ranOut = true
    const tree = await openAgent(RUN)
    await confirm(tree, 'Pause')
    await waitFor(() => tree.getByTestId(id('ControlRoomRequestNotice')))
    shows(tree, 'ControlRoom.RanOutPause')
  })
})

describe('the words for each reply', () => {
  const REPLIES = [
    'Sent',
    'Received',
    'AwaitingRunner',
    'RunnerAnswered',
    'Pausing',
    'Cancelled',
    'NotConfirmed',
    'NoDeviceLock',
    'NotSigned',
    'CantReach',
    'MayHaveArrived',
    'Expired',
    'Refused',
    'RefusedNotAllowed',
    'RefusedUsed',
    'RefusedNotVerified',
    'ClockWrong',
    'AlreadyDone',
    'AlreadyDoneBy',
    'AlreadyDoneByAt',
    'HandStartedCannot',
    'CantPause',
    'CantResume',
    'NoAnswerPause',
    'NoAnswerResume',
    'RanOutPause',
    'RanOutResume',
    'NotShownYet',
  ] as const

  it.each([
    ['en', en],
    ['fr', fr],
    ['pt-br', ptBr],
  ])('are there and differ from each other in %s', (_, { ControlRoom: words }) => {
    const lines = REPLIES.map((key) => words[key])
    expect(lines.filter(Boolean)).toHaveLength(REPLIES.length)
    expect(new Set(lines).size).toBe(REPLIES.length)
  })
})

describe('a lost reply', () => {
  it('asks what became of the request, and follows one that arrived', async () => {
    service.loseReply = true
    const tree = await openAgent(RUN)
    await confirm(tree, 'Pause')
    await waitFor(() => tree.getByTestId(id('ControlRoomReceived')))
    lacks(tree, 'ControlRoom.CantReach')
  })

  it('says it may have arrived when nothing can be learnt', async () => {
    const tree = await openAgent(RUN)
    service.down = true
    await confirm(tree, 'Pause')
    await waitFor(() => tree.getByTestId(id('ControlRoomRequestNotice')))
    shows(tree, 'ControlRoom.CantReach')
    shows(tree, 'ControlRoom.MayHaveArrived')
  })
})

describe('a usage limit', () => {
  it('is named, and offers no Resume', async () => {
    change('agent-9', { phase: 'limited' })
    await reread()
    const tree = await openAgent('agent-9')
    shows(tree, 'ControlRoom.Phase.UsageLimit')
    expect(tree.queryByTestId(id('ControlRoomResume'))).toBeNull()
  })
})

describe('which agent is being approved', () => {
  it('shows the run id on the page, and its step and machine on the sheet and the prompt', async () => {
    change('agent-9', { id: 'r-9f8e7d6c' })
    await reread()
    const tree = await openAgent('r-9f8e7d6c')
    shows(tree, 'r-9f8e7d6c')
    await press(tree, 'ControlRoomResume')
    shows(tree, 'ControlRoom.ResumeAsk r-9f8e7d6c')
    shows(tree, '7.18 People room')
    shows(tree, 'ControlRoom.Where Ana|machine 2')
    await press(tree, 'ControlRoomActionConfirm')
    expect(mockPhone.confirmOwner).toHaveBeenCalledWith('ControlRoom.ResumePrompt r-9f8e7d6c|7.18')
  })
})

describe('the board', () => {
  it('says when it cannot be opened', async () => {
    openURL.mockRejectedValue(new Error('no browser'))
    service.role = 'maintainer'
    const tree = await openAgent(RUN)
    await press(tree, 'ControlRoomRevoke')
    await press(tree, 'ControlRoomActionConfirm')
    shows(tree, 'ControlRoom.CantOpenBoard')
  })

  it('sends Revoke to the board, and says neither it nor accepting is unavailable', async () => {
    service.role = 'maintainer'
    const waiting = await openAgent('agent-3')
    expect(waiting.queryByText('ControlRoom.AcceptNotYet')).toBeNull()
    await press(waiting, 'ControlRoomRevoke')
    shows(waiting, 'ControlRoom.DoneOnBoard')
    expect(waiting.queryByText('ControlRoom.RevokeNotYet')).toBeNull()
  })
})

describe('the step-up and sign-in prompts', () => {
  const held = () => {
    let release: () => void = () => undefined
    const promise = new Promise<{ ok: boolean }>((resolve) => (release = () => resolve({ ok: true })))
    return { promise, release }
  }

  it('reads nothing while a step-up is up', async () => {
    await reread()
    const gate = held()
    mockPhone.confirmOwner.mockReturnValueOnce(gate.promise)
    const asked = controlRoom.request('resume', 'agent-9', 'resume')
    const sent = service.requests.length
    service.endSessions()
    await controlRoom.refresh('sign in')
    expect(service.requests).toHaveLength(sent)
    expect(mockPhone.confirmOwner).toHaveBeenCalledTimes(1)
    await act(async () => {
      gate.release()
      await asked
    })
  })

  it('shows one prompt at a time', async () => {
    await reread()
    const gate = held()
    mockPhone.confirmOwner.mockReturnValueOnce(gate.promise)
    service.endSessions()
    const reading = controlRoom.refresh('sign in')
    await waitFor(() => expect(mockPhone.confirmOwner).toHaveBeenCalledTimes(1))
    const asked = controlRoom.request('resume', 'agent-9', 'resume')
    await new Promise((resolve) => setImmediate(resolve))
    expect(mockPhone.confirmOwner).toHaveBeenCalledTimes(1)
    await act(async () => {
      gate.release()
      await Promise.all([reading, asked])
    })
    expect(mockPhone.confirmOwner.mock.calls.map(([why]) => why)).toEqual(['sign in', 'resume'])
  })

  it('asks to sign in once a visit unprompted, then waits for "Try again"', async () => {
    const signInsAsked = () => mockPhone.confirmOwner.mock.calls.length
    await reread()
    service.endSessions()
    await reread()
    expect(signInsAsked()).toBe(1)
    service.endSessions()
    await reread()
    expect(signInsAsked()).toBe(1)
    expect(controlRoom.getState().unreachable).toBe(true)
    await act(async () => controlRoom.refresh('again', true))
    expect(signInsAsked()).toBe(2)

    // Leaving the control room ends the visit.
    const list = render(
      <BasicAppContext>
        <ControlRoom navigation={navigation as never} route={{} as never} />
      </BasicAppContext>
    )
    await waitFor(() => list.getByTestId(id('ControlRoomAgents')))
    await act(async () => void list.unmount())
    service.endSessions()
    await reread()
    expect(signInsAsked()).toBe(3)
  })
})

describe('a check that fails', () => {
  beforeEach(() => mockPhone.confirmOwner.mockResolvedValue({ ok: false, reason: 'failed' }))

  it('is not called "Cancelled" on Resume', async () => {
    const tree = await openAgent('agent-9')
    await confirm(tree, 'Resume')
    shows(tree, 'ControlRoom.NotConfirmed')
    lacks(tree, 'ControlRoom.Cancelled')
  })

  it('is not called "Cancelled" on Connect', async () => {
    await act(async () => void (await controlRoom.disconnect()))
    await act(async () => controlRoom.readCode(SERVICE_DID))
    await act(async () => controlRoom.connect('connect'))
    expect(controlRoom.getState().notice).toBe('notConfirmed')
  })
})

describe('connecting to a service with a path', () => {
  it('shows the whole DID, so that two tenants of a host can be told apart', async () => {
    const did = `${SERVICE_DID}:tenant-b`
    const honest = service.fetch
    mockPhone.fetch.mockImplementation(async (url, init) =>
      url === `${ORIGIN}/tenant-b/did.json`
        ? ({ ok: true, url, json: async () => ({ ...service.didDocument, id: did }) } as unknown as Response)
        : honest(url, init)
    )
    await controlRoom.disconnect()
    await controlRoom.load(mockPhone)
    await controlRoom.readCode(did)
    const tree = render(
      <BasicAppContext>
        <ControlRoom navigation={navigation as never} route={{} as never} />
      </BasicAppContext>
    )
    await waitFor(() => tree.getByTestId(id('ControlRoomConfirm')))
    expect(tree.getByText(did)).toBeTruthy()
  })
})
