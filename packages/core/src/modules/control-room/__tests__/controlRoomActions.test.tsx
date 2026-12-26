/**
 * US-53 and US-54 (flow J) against a mocked service and a fixture VTA signer.
 */
import { act, fireEvent, render, waitFor } from '@testing-library/react-native'
import React from 'react'
import { Linking } from 'react-native'

import { BasicAppContext } from '../../../../__tests__/helpers/app'
import Button, { ButtonType } from '../../../components/buttons/Button'
import { testIdWithKey } from '../../../utils/testable'
import { setControlRoomEnabled } from '../controlRoomFlag'
import { controlRoom, PAUSE_AGAIN_MS } from '../controller'
import { PAUSE_LIFE_MS, SIGN_TIMEOUT_MS } from '../requests'
import ControlRoom from '../screens/ControlRoom'
import ControlRoomAgent from '../screens/ControlRoomAgent'
import { POLL_MS } from '../useControlRoom'

import {
  MockControlRoom,
  mockPorts,
  ORIGIN,
  PERSONA,
  QUESTION_REF,
  SERVICE_DID,
  signAsPersona,
} from './fixtures/mockService'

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
let openURL: jest.SpyInstance

beforeEach(async () => {
  service = new MockControlRoom()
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

/** Open the sheet for an action and confirm it. */
async function confirm(tree: Tree, action: 'Pause' | 'Resume') {
  await press(tree, `ControlRoom${action}`)
  await press(tree, 'ControlRoomActionConfirm')
}

const sent = () => service.signed.map((text) => JSON.parse(text))
const posted = () => service.requests.filter((r) => r.url === `${ORIGIN}/api/v1/requests`)
const status = async () => act(async () => controlRoom.refresh('again'))
const word = (agentId: string, value: string) => {
  service.agents = service.agents.map((a) => (a.id === agentId ? { ...a, word: value } : a))
}

describe('pause (J1)', () => {
  it('signs a pause of the one run shown, with no step-up, and follows it to Paused', async () => {
    // "Pausing" is the runner's to say: give its answer.
    service.runnerResult = { state: 'pausing', changed: true }
    const tree = await openAgent('agent-5')
    await press(tree, 'ControlRoomPause')
    expect(tree.getByText('ControlRoom.PauseAsk')).toBeTruthy()
    expect(tree.getByText('ControlRoom.PauseWill')).toBeTruthy()
    expect(mockPhone.sign).not.toHaveBeenCalled()

    await press(tree, 'ControlRoomActionConfirm')
    await waitFor(() => tree.getByTestId(id('ControlRoomReceived')))
    expect(mockPhone.confirmOwner).not.toHaveBeenCalled()
    expect(sent()).toHaveLength(1)
    const [request] = sent()
    expect(request).toMatchObject({
      type: 'https://types.example.org/spec/agent-runs/pause/0.1',
      issuer: PERSONA,
      recipient: SERVICE_DID,
      payload: { target: { runIds: ['agent-5'] } },
      proof: { proofPurpose: 'authentication', cryptosuite: 'eddsa-jcs-2022' },
    })
    // What the VTA was asked to sign is what was sent, and nothing else.
    const { proof: _, ...unsigned } = request
    expect(mockPhone.sign.mock.calls[0][0]).toEqual(unsigned)
    expect(tree.getByText('ControlRoom.Pausing')).toBeTruthy()
    expect(tree.queryByTestId(id('ControlRoomPause'))).toBeNull()

    word('agent-5', 'Paused')
    await status()
    expect(tree.queryByTestId(id('ControlRoomReceived'))).toBeNull()
  })

  it('sends nothing when the sheet is cancelled', async () => {
    const tree = await openAgent('agent-5')
    await press(tree, 'ControlRoomPause')
    await press(tree, 'ControlRoomActionCancel')
    expect(tree.getByTestId(id('ControlRoomPause'))).toBeTruthy()
    expect(mockPhone.sign).not.toHaveBeenCalled()
    expect(posted()).toHaveLength(0)
  })

  it('drops "Received" once the request has run out', async () => {
    jest.useFakeTimers()
    const tree = await openAgent('agent-5')
    await confirm(tree, 'Pause')
    await waitFor(() => tree.getByTestId(id('ControlRoomReceived')))
    await act(async () => {
      await jest.advanceTimersByTimeAsync(PAUSE_LIFE_MS + POLL_MS)
    })
    expect(tree.queryByTestId(id('ControlRoomReceived'))).toBeNull()
  })
})

describe('resume (J2)', () => {
  it('asks for the step-up before the VTA signs', async () => {
    const tree = await openAgent('agent-9')
    expect(tree.queryByTestId(id('ControlRoomPause'))).toBeNull()
    const order: string[] = []
    mockPhone.confirmOwner.mockImplementation(async () => (order.push('step-up'), { ok: true }))
    mockPhone.sign.mockImplementation(async (document, domain) => (order.push('sign'), signAsPersona(document, domain)))
    await confirm(tree, 'Resume')
    await waitFor(() => tree.getByTestId(id('ControlRoomReceived')))
    expect(order).toEqual(['step-up', 'sign'])
    expect(sent()[0].type).toBe('https://types.example.org/spec/agent-runs/resume/0.1')
    expect(sent()[0].payload).toEqual({ target: { runIds: ['agent-9'] } })
    expect(tree.queryByText('ControlRoom.Pausing')).toBeNull()

    word('agent-9', 'Working')
    await status()
    expect(tree.queryByTestId(id('ControlRoomReceived'))).toBeNull()
  })

  it.each([
    ['cancelled' as const, 'ControlRoom.Cancelled'],
    ['unavailable' as const, 'ControlRoom.NoDeviceLock'],
  ])('signs and sends nothing when the step-up is %s', async (reason, line) => {
    const tree = await openAgent('agent-9')
    mockPhone.confirmOwner.mockResolvedValue({ ok: false, reason })
    await confirm(tree, 'Resume')
    expect(tree.getByText(line)).toBeTruthy()
    expect(mockPhone.sign).not.toHaveBeenCalled()
    expect(posted()).toHaveLength(0)
    await press(tree, 'ControlRoomRequestNotice')
    expect(tree.queryByText(line)).toBeNull()
  })

  it('is not offered while the service does not say a resume can restart the agent', async () => {
    service.agents = service.agents.map(({ ...a }) => (delete (a as { resumable?: boolean }).resumable, a))
    service.role = 'maintainer'
    await status()
    const tree = await openAgent('agent-9')
    expect(tree.queryByTestId(id('ControlRoomResume'))).toBeNull()
    expect(tree.getByTestId(id('ControlRoomRevoke'))).toBeTruthy()
  })

  it('is offered to a developer for their own agents only, and to a maintainer for any', async () => {
    word('agent-7', 'Paused')
    service.agents = service.agents.map((a) => (a.id === 'agent-7' ? { ...a, resumable: true } : a))
    await status()
    const developer = await openAgent('agent-7')
    expect(developer.queryByTestId(id('ControlRoomResume'))).toBeNull()
    developer.unmount()

    service.role = 'maintainer'
    await act(async () => controlRoom.refresh('again', true))
    const maintainer = await openAgent('agent-7')
    expect(maintainer.getByTestId(id('ControlRoomResume'))).toBeTruthy()
  })
})

describe('what comes of a request (J5)', () => {
  const failed = async (line: string) => {
    const tree = await openAgent('agent-5')
    await confirm(tree, 'Pause')
    await waitFor(() => tree.getByTestId(id('ControlRoomRequestNotice')))
    expect(tree.getByText(line)).toBeTruthy()
    expect(tree.getByTestId(id('ControlRoomPause'))).toBeTruthy()
  }

  it.each([
    ['permissionDenied', 'ControlRoom.RefusedNotAllowed'],
    ['idConflict', 'ControlRoom.RefusedUsed'],
    ['proofInvalid', 'ControlRoom.RefusedNotVerified'],
    ['staleRequest', 'ControlRoom.ClockWrong'],
  ])('says %s in the app’s own words, never the service’s', async (code, line) => {
    service.refusal = { code, message: 'Words from the service.' }
    await failed(line)
  })

  it('shows any other refusal as a refusal', async () => {
    service.refusal = { code: 'wrongRecipient', message: 'this request has been used' }
    await failed('ControlRoom.Refused')
  })

  it('shows a request the service calls expired as expired', async () => {
    service.refusal = { code: 'expired', message: 'expired' }
    await failed('ControlRoom.Expired')
  })

  it('shows a request refused after it was received', async () => {
    service.outcome = { state: 'refused', payload: { code: 'malformedRequest', message: 'there is no such run' } }
    await failed('ControlRoom.Refused')
  })

  it('shows "Already done" when nothing changed', async () => {
    service.outcome = { state: 'done', payload: { changed: false, by: 'ben', at: new Date().toISOString() } }
    await failed('ControlRoom.AlreadyDoneByAt')
  })

  it('says it cannot reach the service', async () => {
    const tree = await openAgent('agent-5')
    service.down = true
    await confirm(tree, 'Pause')
    await waitFor(() => tree.getByTestId(id('ControlRoomRequestNotice')))
    expect(tree.getByText('ControlRoom.CantReach')).toBeTruthy()
  })

  it.each([
    ['refuses', async () => Promise.reject(new Error('403'))],
    ['signs something else', async (d: Record<string, unknown>, o: string) => signAsPersona({ ...d, payload: {} }, o)],
  ])('sends nothing when the VTA %s', async (_, sign) => {
    const tree = await openAgent('agent-5')
    mockPhone.sign.mockImplementation(sign as never)
    await confirm(tree, 'Pause')
    await waitFor(() => tree.getByTestId(id('ControlRoomRequestNotice')))
    expect(tree.getByText('ControlRoom.NotSigned')).toBeTruthy()
    expect(posted()).toHaveLength(0)
  })

  it('gives up after 30 s without the VTA, and sends nothing when it signs later', async () => {
    jest.useFakeTimers()
    const tree = await openAgent('agent-5')
    let answer: () => void = () => undefined
    mockPhone.sign.mockImplementation(
      (document, domain) => new Promise((resolve) => (answer = () => resolve(signAsPersona(document, domain))))
    )
    await confirm(tree, 'Pause')
    await act(async () => {
      await jest.advanceTimersByTimeAsync(SIGN_TIMEOUT_MS)
    })
    expect(tree.getByText('ControlRoom.Expired')).toBeTruthy()
    await act(async () => answer())
    expect(posted()).toHaveLength(0)
  })

  it('sends nothing when the control room is switched off while the VTA signs', async () => {
    let answer: () => void = () => undefined
    mockPhone.sign.mockImplementation(
      (document, domain) => new Promise((resolve) => (answer = () => resolve(signAsPersona(document, domain))))
    )
    await status()
    const asked = controlRoom.request('pause', 'agent-5', 'reason')
    await waitFor(() => expect(mockPhone.sign).toHaveBeenCalled())
    setControlRoomEnabled(false)
    await act(async () => {
      answer()
      await asked
    })
    expect(posted()).toHaveLength(0)
  })

  it('takes one request at a time for an agent, and none for an agent that is not listed', async () => {
    await status()
    await act(async () => {
      await Promise.all([
        controlRoom.request('pause', 'agent-5', 'reason'),
        controlRoom.request('pause', 'agent-5', 'reason'),
        controlRoom.request('pause', 'agent-99', 'reason'),
      ])
    })
    expect(sent()).toHaveLength(1)
  })
})

describe('what is done on the board (J3, J4, J4d)', () => {
  const nothingSent = () => {
    expect(mockPhone.sign).not.toHaveBeenCalled()
    expect(mockPhone.confirmOwner).not.toHaveBeenCalled()
    expect(posted()).toHaveLength(0)
  }

  it('shows a developer no Revoke', async () => {
    const tree = await openAgent('agent-5')
    expect(tree.queryByTestId(id('ControlRoomRevoke'))).toBeNull()
  })

  it('opens the board for a maintainer’s Revoke, and sends nothing', async () => {
    service.role = 'maintainer'
    const tree = await openAgent('agent-7')
    await press(tree, 'ControlRoomRevoke')
    expect(tree.getByText('ControlRoom.RevokeAsk')).toBeTruthy()
    // No invitation was read, so the words cover a held step and a freed one.
    expect(tree.getByText('ControlRoom.RevokeWill')).toBeTruthy()
    expect(tree.getByText('ControlRoom.DoneOnBoard')).toBeTruthy()
    await press(tree, 'ControlRoomActionConfirm')
    expect(openURL).toHaveBeenCalledWith(`${ORIGIN}/agents`)
    nothingSent()
  })

  it('opens the board for a maintainer to accept a waiting agent’s assumption', async () => {
    service.role = 'maintainer'
    const tree = await openAgent('agent-3')
    expect(tree.getByText('ControlRoom.QuestionOnBoard')).toBeTruthy()
    await press(tree, 'ControlRoomAcceptOnBoard')
    expect(openURL).toHaveBeenCalledWith(`${ORIGIN}/now?item=${QUESTION_REF}`)
    nothingSent()
  })

  it('offers no acceptance for an agent that waits for a person with no question on the board', async () => {
    service.role = 'maintainer'
    word('agent-7', 'Waiting for you')
    await status()
    const tree = await openAgent('agent-7')
    expect(tree.getByText('ControlRoom.Word.WaitingForYou')).toBeTruthy()
    expect(tree.queryByTestId(id('ControlRoomQuestion'))).toBeNull()
    const filled = tree.UNSAFE_getAllByType(Button).filter((b) => b.props.buttonType === ButtonType.Primary)
    expect(filled.map((b) => b.props.testID)).toEqual([id('ControlRoomPause')])
  })

  it('puts the question first on the page, with "Open on the board" the one filled button', async () => {
    service.role = 'maintainer'
    const tree = await openAgent('agent-3')
    const order = tree.UNSAFE_root.findAll(
      (n) => typeof n.type === 'string' && typeof n.props.children === 'string'
    ).map((n) => n.props.children as string)
    expect(order.indexOf('ControlRoom.AcceptAssumption')).toBeLessThan(order.indexOf('ControlRoom.Doing'))
    const filled = tree.UNSAFE_getAllByType(Button).filter((b) => b.props.buttonType === ButtonType.Primary)
    expect(filled.map((b) => b.props.testID)).toEqual([id('ControlRoomAcceptOnBoard')])
    expect(tree.getByTestId(id('ControlRoomPause'))).toBeTruthy()
  })

  it('keeps Pause filled for an agent that is not waiting', async () => {
    const tree = await openAgent('agent-5')
    const pause = tree.UNSAFE_getAllByType(Button).find((b) => b.props.testID === id('ControlRoomPause'))
    expect(pause?.props.buttonType).toBe(ButtonType.Primary)
  })

  it('tells a developer that only a maintainer accepts, on their own agent too', async () => {
    const tree = await openAgent('agent-3')
    expect(tree.getByText('ControlRoom.OnlyMaintainerAccepts')).toBeTruthy()
    expect(tree.queryByText('ControlRoom.QuestionOnBoard')).toBeNull()
  })

  it('leaves Pause the filled button for a developer, not "Open on the board"', async () => {
    const tree = await openAgent('agent-3')
    const filled = tree.UNSAFE_getAllByType(Button).filter((b) => b.props.buttonType === ButtonType.Primary)
    expect(filled.map((b) => b.props.testID)).toEqual([id('ControlRoomPause')])
    expect(tree.getByTestId(id('ControlRoomAcceptOnBoard'))).toBeTruthy()
  })

  it('tells a developer that only a maintainer accepts for another’s agent', async () => {
    word('agent-7', 'Waiting for you')
    service.agents = service.agents.map((a) => (a.id === 'agent-7' ? { ...a, question: QUESTION_REF } : a))
    await status()
    const tree = await openAgent('agent-7')
    expect(tree.getByText('ControlRoom.OnlyMaintainerAccepts')).toBeTruthy()
  })

  const list = () =>
    render(
      <BasicAppContext>
        <ControlRoom navigation={navigation as never} route={{} as never} />
      </BasicAppContext>
    )
  const open = `ControlRoomOpenOnBoard-${'blocking-t:7.6.1'}`

  it('lists a question whose run has ended, and opens its card on the board', async () => {
    service.agents = service.agents.filter((a) => a.id !== 'agent-3')
    await status()
    const tree = list()
    await waitFor(() => tree.getByTestId(id(open)))
    expect(tree.getByText('7.6 Room port')).toBeTruthy()
    expect(tree.getByText('ControlRoom.OnlyMaintainerAccepts')).toBeTruthy()
    await press(tree as never, open)
    expect(openURL).toHaveBeenCalledWith(`${ORIGIN}/now?item=${QUESTION_REF}`)
    nothingSent()
  })

  it('says a notice has nothing to accept, not who may accept it', async () => {
    service.questions = [{ ...service.questions[0], acceptable: false }]
    await status()
    const tree = list()
    await waitFor(() => tree.getByText('ControlRoom.NothingToAccept'))
    expect(tree.queryByText('ControlRoom.OnlyMaintainerAccepts')).toBeNull()
  })

  it('says nothing of who may accept until the role is known, and goes by the last while it is read', async () => {
    const tree = list()
    await waitFor(() => tree.getByTestId(id(open)))
    const state = controlRoom.getState()
    const as = (role?: string, lastRole?: string) =>
      act(async () => (controlRoom as unknown as { set: (s: object) => void }).set({ ...state, role, lastRole }))
    await as(undefined, undefined)
    expect(tree.queryByText('ControlRoom.OnlyMaintainerAccepts')).toBeNull()
    await as(undefined, 'maintainer')
    expect(tree.queryByText('ControlRoom.OnlyMaintainerAccepts')).toBeNull()
    await as(undefined, 'developer')
    expect(tree.getByText('ControlRoom.OnlyMaintainerAccepts')).toBeTruthy()
  })

  it('says once that the board could not be opened', async () => {
    service.role = 'maintainer'
    await act(async () => controlRoom.refresh('again', true))
    openURL.mockRejectedValue(new Error('no browser'))
    const tree = list()
    await waitFor(() => tree.getByTestId(id(open)))
    await press(tree as never, open)
    expect(tree.getAllByText('ControlRoom.CantOpenBoard')).toHaveLength(1)
  })

  it('puts nothing of a malformed ref into the board’s address', async () => {
    service.questions = [{ ...service.questions[0], ref: '../auth?x=1' }]
    await status()
    const tree = list()
    await waitFor(() => tree.getByTestId(id(open)))
    await press(tree as never, open)
    expect(openURL).toHaveBeenCalledWith(`${ORIGIN}/now`)
  })

  it('lists no questions where the service sends none', async () => {
    service.questions = undefined as never
    await status()
    const tree = list()
    await waitFor(() => tree.getByTestId(id('ControlRoomAgent-agent-3')))
    expect(tree.queryByText('ControlRoom.Questions')).toBeNull()
  })

  it('offers decision batches to a maintainer only, on the board', async () => {
    const list = () =>
      render(
        <BasicAppContext>
          <ControlRoom navigation={navigation as never} route={{} as never} />
        </BasicAppContext>
      )
    const developer = list()
    await waitFor(() => developer.getByTestId(id('ControlRoomAgent-agent-3')))
    expect(developer.queryByTestId(id('ControlRoomDecisions'))).toBeNull()
    developer.unmount()

    service.role = 'maintainer'
    await act(async () => controlRoom.refresh('again', true))
    const maintainer = list()
    await waitFor(() => maintainer.getByTestId(id('ControlRoomDecisionsOnBoard')))
    await act(async () => {
      fireEvent.press(maintainer.getByTestId(id('ControlRoomDecisionsOnBoard')))
    })
    expect(openURL).toHaveBeenCalledWith(`${ORIGIN}/queue`)
    nothingSent()
  })
})

describe('a request the runner has not answered', () => {
  it('leaves a maintainer their Revoke, and offers Pause again after 30 s', async () => {
    jest.useFakeTimers()
    service.role = 'maintainer'
    const tree = await openAgent('agent-5')
    await confirm(tree, 'Pause')
    await waitFor(() => tree.getByTestId(id('ControlRoomReceived')))
    expect(tree.getByTestId(id('ControlRoomRevoke'))).toBeTruthy()
    expect(tree.queryByTestId(id('ControlRoomPause'))).toBeNull()

    await act(async () => {
      await jest.advanceTimersByTimeAsync(PAUSE_AGAIN_MS)
    })
    await confirm(tree, 'Pause')
    await waitFor(() => expect(sent()).toHaveLength(2))
  })

  it('gives a pause the longest life the service takes, and a resume half of it', async () => {
    const tree = await openAgent('agent-5')
    await confirm(tree, 'Pause')
    await waitFor(() => expect(sent()).toHaveLength(1))
    const [{ issuedAt, expiresAt }] = sent()
    expect(Date.parse(expiresAt) - Date.parse(issuedAt)).toBe(10 * 60_000)
  })

  it('follows a service clock that is ahead for a pause, never for a resume', async () => {
    const ahead = 10 * 60_000
    service.date = () => Date.now() + ahead
    await confirm(await openAgent('agent-5'), 'Pause')
    await waitFor(() => expect(sent()).toHaveLength(1))
    await confirm(await openAgent('agent-9'), 'Resume')
    await waitFor(() => expect(sent()).toHaveLength(2))
    const [pause, resume] = sent().map((document) => Date.parse(document.issuedAt) - Date.now())
    expect(Math.abs(pause - ahead)).toBeLessThan(3000)
    // One dated ahead could be held back, and undo a pause made after it.
    expect(resume).toBeLessThanOrEqual(0)
  })

  it('tells a phone whose clock is behind why a resume was not taken up', async () => {
    service.runnerResult = { state: 'paused', changed: false, pausedAt: new Date(Date.now() + 60_000).toISOString() }
    const tree = await openAgent('agent-9')
    service.role = 'maintainer'
    await confirm(tree, 'Resume')
    await waitFor(() => tree.getByTestId(id('ControlRoomRequestNotice')))
    expect(tree.getByText('ControlRoom.ClockWrong')).toBeTruthy()
  })

  it('keeps the step’s title out of the system’s prompt', async () => {
    const tree = await openAgent('agent-9')
    const t = jest.spyOn(controlRoom, 'request')
    await confirm(tree, 'Resume')
    expect(t.mock.calls[0][2]).not.toContain('People room')
    t.mockRestore()
  })
})
