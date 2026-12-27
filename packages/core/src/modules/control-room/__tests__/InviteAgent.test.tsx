/**
 * The invite screens against the mockups (07 to 09, 42 to 47), and Revoke of an invited agent (US-28).
 */
import Clipboard from '@react-native-clipboard/clipboard'
import { fireEvent, render, waitFor } from '@testing-library/react-native'
import React from 'react'
import { Linking } from 'react-native'

import { BasicAppContext } from '../../../../__tests__/helpers/app'
import { Screens } from '../../../types/navigators'
import { testIdWithKey } from '../../../utils/testable'
import { buildVdcAcceptance } from '../../connected-agents/vdc'
import { setControlRoomEnabled } from '../controlRoomFlag'
import { controlRoom } from '../controller'
import { invitationVdc } from '../invite/vdc'
import ControlRoom from '../screens/ControlRoom'
import ControlRoomAgent from '../screens/ControlRoomAgent'
import InviteAgent from '../screens/InviteAgent'

import {
  consentRequest,
  GRANT_ID,
  INVITE,
  MADE_AT,
  MockInviteRoom,
  mockInvitePorts,
  NOW,
  VTA,
} from './fixtures/mockInvites'
import { AGENTS, mockPorts, PERSONA, SERVICE_DID, signCredential } from './fixtures/mockService'

jest.mock('@bifold/credo-tsp-adapter', () => ({}))
jest.mock('@bifold/react-hooks', () => ({ useAgent: () => ({ agent: mockAgent }) }))
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('../../../../__mocks__/@react-navigation/native'),
  useIsFocused: () => true,
}))
jest.mock('../ports', () => ({ controlRoomPorts: () => mockPhone }))
jest.mock('../invite/ports', () => ({
  invitePorts: () => mockInvite,
  controlRoomVtaPort: (_: unknown, vta: string) => mockInvite.vtaPort(vta),
}))
jest.mock('../../../screens/agents/ConnectAgentScreen', () => ({ AgentScanCamera: () => null }))

const mockAgent = {}
let mockPhone: ReturnType<typeof mockPorts>
let mockInvite: ReturnType<typeof mockInvitePorts>
let service: MockInviteRoom

const id = testIdWithKey
const navigation = { navigate: jest.fn(), goBack: jest.fn(), canGoBack: () => true, setOptions: jest.fn() }

beforeEach(async () => {
  jest.useFakeTimers({ now: NOW })
  setControlRoomEnabled(true)
  service = new MockInviteRoom()
  service.role = 'maintainer'
  mockPhone = mockPorts(service)
  mockInvite = mockInvitePorts(service, () => controlRoom.access('why'))
  service.onInvited = () => mockInvite.approvals.push(consentRequest(Date.now()))
  controlRoom.reset()
  navigation.navigate.mockClear()
  navigation.goBack.mockClear()
  await controlRoom.load(mockPhone)
  await controlRoom.readCode(SERVICE_DID)
  await controlRoom.connect('why')
  await controlRoom.refresh('why')
})
afterEach(() => {
  setControlRoomEnabled(false)
  jest.useRealTimers()
  jest.restoreAllMocks()
})

const inApp = (screen: React.ReactElement) => render(<BasicAppContext>{screen}</BasicAppContext>)
const list = () => inApp(<ControlRoom navigation={navigation as never} route={{} as never} />)
const invite = () => inApp(<InviteAgent navigation={navigation as never} route={{} as never} />)

async function paste(code: string) {
  const tree = invite()
  jest.spyOn(Clipboard, 'getString').mockResolvedValue(code)
  fireEvent.press(await waitFor(() => tree.getByTestId(id('ControlRoomInvitePaste'))))
  return tree
}

async function toApprove() {
  const tree = await paste(INVITE.code)
  await waitFor(() => tree.getByTestId(id('ControlRoomInviteForm')))
  for (const step of ['7.18', '7.19', '7.20']) fireEvent.press(tree.getByTestId(id(`ControlRoomInviteStep-${step}`)))
  fireEvent.press(tree.getByTestId(id('ControlRoomInviteContinue')))
  await waitFor(() => tree.getByTestId(id('ControlRoomInviteApprove')))
  return tree
}

describe('the agents list', () => {
  it('ends with "Invite an agent" for a maintainer', async () => {
    const tree = list()
    fireEvent.press(await waitFor(() => tree.getByTestId(id('ControlRoomInviteRow'))))
    expect(navigation.navigate).toHaveBeenCalledWith(Screens.ControlRoomInvite)
  })

  it('has no such row for a developer', async () => {
    service.role = 'developer'
    await controlRoom.refresh('why', true)
    const tree = list()
    await waitFor(() => tree.getByTestId(id('ControlRoomAgent-agent-3')))
    expect(tree.queryByTestId(id('ControlRoomInviteRow'))).toBeNull()
  })

  it('says a declined invitation granted nothing, until dismissed', async () => {
    controlRoom.say('declined')
    const tree = list()
    fireEvent.press(await waitFor(() => tree.getByTestId(id('ControlRoomDeclined'))))
    expect(tree.queryByTestId(id('ControlRoomDeclined'))).toBeNull()
  })
})

describe('inviting (US-27)', () => {
  it('leaves the screen for a developer', async () => {
    service.role = 'developer'
    await controlRoom.refresh('why', true)
    const left = jest.spyOn(controlRoom, 'leftByItself')
    const tree = invite()
    await waitFor(() => expect(navigation.goBack).toHaveBeenCalled())
    expect(left).toHaveBeenCalled()
    expect(tree.toJSON()).toBeNull()
  })

  it('offers scan and paste, then the plan, steps, merge switch and end', async () => {
    const tree = await paste(INVITE.code)
    await waitFor(() => tree.getByTestId(id('ControlRoomInviteForm')))
    expect(tree.getByText('Example plan', { exact: false })).toBeTruthy()
    expect(tree.getByText('7.18 People room · ControlRoom.Invite.Ready', { exact: false })).toBeTruthy()
    expect(tree.getByText('7.19 Cloud take-in · ControlRoom.Invite.Blocked', { exact: false })).toBeTruthy()
    expect(tree.queryByTestId(id('ControlRoomInviteStep-7.17'))).toBeNull()
    expect(tree.getByText('ControlRoom.Invite.MergeOff')).toBeTruthy()
    fireEvent(tree.getByTestId(id('ControlRoomInviteMerge')), 'valueChange', true)
    expect(tree.getByText('ControlRoom.Invite.MergeOn')).toBeTruthy()
  })

  it('shows every line of the approve screen, then where to confirm', async () => {
    const tree = await toApprove()
    for (const line of ['LetWork', 'MayBuild', 'MayNotMerge', 'Until', 'RunsOn', 'CommitsAs', 'CanRevoke'])
      expect(tree.getByText(`ControlRoom.Invite.${line}`)).toBeTruthy()
    fireEvent.press(tree.getByTestId(id('ControlRoomInviteApproveButton')))
    await waitFor(() => tree.getByTestId(id('ControlRoomInviteDone')))
    expect(tree.getByText('ControlRoom.Invite.ConfirmOnBoard')).toBeTruthy()
    expect(tree.queryByText('ControlRoom.Invite.ConfirmNotYet')).toBeNull()
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined)
    fireEvent.press(tree.getByTestId(id('ControlRoomInviteOpenBoard')))
    expect(open).toHaveBeenCalledWith('https://control.example.org/agents')
  })

  it('returns to the list on Decline', async () => {
    const left = jest.spyOn(controlRoom, 'leftByItself')
    const tree = await toApprove()
    fireEvent.press(tree.getByTestId(id('ControlRoomInviteDecline')))
    await waitFor(() => expect(navigation.goBack).toHaveBeenCalled())
    // The person pressed it: the list's next read is theirs.
    expect(left).not.toHaveBeenCalled()
    expect(controlRoom.getState().listNotice).toBe('declined')
  })

  it('says an old invitation has expired, and scans again (US-29)', async () => {
    jest.setSystemTime(MADE_AT + 24 * 3600_000)
    const tree = await paste(INVITE.code)
    await waitFor(() => tree.getByTestId(id('ControlRoomInviteExpired')))
    expect(tree.getByText('ControlRoom.Invite.Expired')).toBeTruthy()
    expect(tree.getByText('ControlRoom.Invite.AskForNewCode')).toBeTruthy()
    fireEvent.press(tree.getByTestId(id('ControlRoomInviteScanAgain')))
    expect(tree.getByTestId(id('ControlRoomInviteStart'))).toBeTruthy()
  })
})

describe('an invited agent (US-28)', () => {
  const open = jest.fn()

  beforeEach(async () => {
    service.agents = AGENTS.map((a) => (a.id === 'agent-9' ? { ...a, agent: INVITE.agent } : a))
    const vdc = signCredential(
      invitationVdc({
        personaDid: PERSONA,
        agent: INVITE.agent,
        plan: 'p',
        nodes: ['p:7.18'],
        merge: false,
        until: NOW + 3600_000,
        now: NOW,
        serviceDid: SERVICE_DID,
      })
    )
    service.invitation = {
      agent: INVITE.agent,
      limits: { plan: 'p', nodes: ['p:7.18'], merge: false, validUntil: vdc.validUntil },
      vdc,
      acceptance: buildVdcAcceptance(vdc, NOW),
      hcp: { ...service.grant, state: 'granted', grantId: GRANT_ID },
      problem: null,
    }
    await controlRoom.refresh('why', true)
    open.mockClear()
    jest.spyOn(Linking, 'openURL').mockImplementation(open.mockResolvedValue(undefined))
  })

  async function revokeSheet() {
    const tree = inApp(
      <ControlRoomAgent navigation={navigation as never} route={{ params: { agentId: 'agent-9' } } as never} />
    )
    await waitFor(() => tree.getByTestId(id('ControlRoomInvitation')))
    fireEvent.press(tree.getByTestId(id('ControlRoomRevoke')))
    return tree
  }

  it('shows its limits, and ends its permission at the VTA before opening the board', async () => {
    const tree = await revokeSheet()
    expect(tree.getByText('ControlRoom.Invite.PermissionEnds')).toBeTruthy()
    // Invited, so its step is freed.
    expect(tree.getByText('ControlRoom.RevokeWillInvited')).toBeTruthy()
    expect(tree.queryByText('ControlRoom.RevokeWill')).toBeNull()
    expect(mockInvite.task).not.toHaveBeenCalled()
    fireEvent.press(tree.getByTestId(id('ControlRoomActionConfirm')))
    await waitFor(() => tree.getByText('ControlRoom.Invite.PermissionRevoked'))
    expect(mockInvite.vtaPort).toHaveBeenCalledWith(VTA)
    expect(mockInvite.task).toHaveBeenCalledWith('https://trusttasks.org/spec/hcp/grants/revoke/0.1', {
      grantId: GRANT_ID,
    })
    expect(open).toHaveBeenCalledWith('https://control.example.org/agents')
  })

  it('says so when the permission could not be revoked', async () => {
    mockInvite.task.mockRejectedValue(new Error('offline'))
    const tree = await revokeSheet()
    fireEvent.press(tree.getByTestId(id('ControlRoomActionConfirm')))
    await waitFor(() => tree.getByText('ControlRoom.Invite.PermissionNotRevoked'))
  })

  it('sends nothing without the owner check', async () => {
    mockPhone.confirmOwner.mockResolvedValue({ ok: false, reason: 'cancelled' } as never)
    const tree = await revokeSheet()
    fireEvent.press(tree.getByTestId(id('ControlRoomActionConfirm')))
    await waitFor(() => tree.getByText('ControlRoom.NotConfirmed'))
    expect(mockInvite.task).not.toHaveBeenCalled()
    expect(open).not.toHaveBeenCalled()
  })

  it('reads "Revoked" and offers no action once the service says so', async () => {
    service.invitation = { ...service.invitation, problem: 'Revoked' }
    const tree = inApp(
      <ControlRoomAgent navigation={navigation as never} route={{ params: { agentId: 'agent-9' } } as never} />
    )
    await waitFor(() => tree.getByText('ControlRoom.Invite.Revoked'))
    expect(tree.queryByTestId(id('ControlRoomRevoke'))).toBeNull()
  })

  it('shows no question for a revoked agent that still reads "Waiting for you"', async () => {
    service.agents = service.agents.map((a) =>
      a.id === 'agent-9' ? { ...a, word: 'Waiting for you', question: 'Q7hVn2rT0sLkYb4mXwZc9A' } : a
    )
    service.invitation = { ...service.invitation, problem: 'Revoked' }
    await controlRoom.refresh('why', true)
    const tree = inApp(
      <ControlRoomAgent navigation={navigation as never} route={{ params: { agentId: 'agent-9' } } as never} />
    )
    await waitFor(() => tree.getByText('ControlRoom.Invite.Revoked'))
    expect(tree.getByText('ControlRoom.Word.WaitingForYou')).toBeTruthy()
    expect(tree.queryByTestId(id('ControlRoomQuestion'))).toBeNull()
  })
})
