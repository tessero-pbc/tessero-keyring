/**
 * Choosing the device that answers approvals, on the screens: My devices and the notice beside approvals. The
 * controller, the reading and the screens are the real ones; only the VTA on the other end of the session is stood in,
 * answering with replies recorded from its real handlers (management-client-vti.json).
 */
import { useFocusEffect } from '@react-navigation/native'
import { act, fireEvent, render } from '@testing-library/react-native'
import React from 'react'

import { useAgent } from '@bifold/react-hooks'

import { BasicAppContext } from '../../../../__tests__/helpers/app'
import { testIdWithKey } from '../../../utils/testable'
import { setAgentConnectEnabled } from '../../connected-agents/agentConnectFlag'
import recorded from '../../connected-agents/hcp/__tests__/fixtures/management-client-vti.json'
import {
  HCP_MANAGEMENT_CLIENT_GET_VERSIONS as GET,
  HCP_MANAGEMENT_CLIENT_SET_VERSIONS as SET,
} from '../../connected-agents/hcp/approvalsDevice'
import { setHcpEnabled } from '../../connected-agents/hcp/hcpFlag'
import { vtaAgent } from '../module/vtaAgent'
import type { AgentDevice } from '../module/vtaDevices'
import { ApprovalsNeededNotice } from '../screens/ApprovalsDevice'
import VtaDevices, { deviceKey } from '../screens/VtaDevices'

jest.mock('@bifold/credo-tsp-adapter', () => ({}))
jest.mock('../../connected-agents/listedAgents', () => ({
  listedAiAgents: jest.fn(async () => ({ deviceIds: new Set(), dids: new Set() })),
}))

const { first: ME, second: OTHER } = recorded.dids
const id = (key: string) => testIdWithKey(key)

const thisPhone: AgentDevice = {
  did: ME,
  source: 'registered',
  isThisPhone: true,
  displayName: 'Pixel',
  kind: 'keyring',
  accessRevoked: false,
  wipePending: false,
}
const otherPhone: AgentDevice = { ...thisPhone, did: OTHER, isThisPhone: false, displayName: 'Old iPhone' }

/** The VTA: what `get` answers now, and what a `set` does to that. */
let now: keyof typeof recorded.replies
let refuseSet: string | undefined
let types: string[]
const sent: Record<string, unknown>[] = []
const client = {
  managerDid: ME,
  supportedTypes: async () => types,
  task: async (type: string, payload: Record<string, unknown>) => {
    if (type === GET[0]) return recorded.replies[now]
    sent.push(payload)
    if (refuseSet) throw Object.assign(new Error('refused'), { name: 'VtiRefusal', code: refuseSet })
    if (payload.action === 'primary') now = payload.did === ME ? 'takenBackSeenByFirst' : 'handedSeenByFirst'
    else if (!payload.action) now = 'namedSeenByFirst'
    return {}
  },
}
const confirmOwner = jest.fn(async (): Promise<{ ok: boolean; reason?: 'cancelled' }> => ({ ok: true }))

const settle = async () => {
  for (let i = 0; i < 10; i++) await act(async () => undefined)
}
const show = async (node: React.ReactElement = <VtaDevices />) => {
  const tree = render(<BasicAppContext>{node}</BasicAppContext>)
  await settle()
  return tree
}
const press = async (tree: Awaited<ReturnType<typeof show>>, testID: string) => {
  fireEvent.press(tree.getByTestId(testID))
  await settle()
}

beforeEach(() => {
  jest.restoreAllMocks()
  ;(useFocusEffect as jest.Mock).mockImplementation((effect: () => void) => require('react').useEffect(effect, []))
  const agent = {}
  ;(useAgent as jest.Mock).mockReturnValue({ agent })
  setAgentConnectEnabled(true)
  setHcpEnabled(true)
  now = 'ambiguous'
  refuseSet = undefined
  types = [GET[0], SET[0]]
  sent.length = 0
  client.managerDid = ME
  confirmOwner.mockClear()
  confirmOwner.mockResolvedValue({ ok: true })
  vtaAgent.configure({ confirmOwner })
  jest.spyOn(vtaAgent, 'agentAddress').mockReturnValue('did:webvh:vta')
  jest.spyOn(vtaAgent as unknown as { signedIn: () => Promise<unknown> }, 'signedIn').mockResolvedValue(client)
  jest.spyOn(vtaAgent, 'servedTypes').mockImplementation(async () => types)
  jest.spyOn(vtaAgent, 'canRotatePersonaKeys').mockResolvedValue('unknown')
  jest.spyOn(vtaAgent, 'agentDevices').mockResolvedValue([thisPhone, otherPhone])
})
afterAll(() => {
  setAgentConnectEnabled(false)
  setHcpEnabled(false)
})

test('two devices and none named: it says why, and changes nothing until the person presses', async () => {
  const tree = await show()
  expect(tree.getByTestId(id('ApprovalsNeeded'))).toHaveTextContent(/Approvals\.NeededBody/)
  expect(sent).toEqual([])
  expect(confirmOwner).not.toHaveBeenCalled()
  await press(tree, id('ApprovalsUseThisPhone'))
  expect(confirmOwner).toHaveBeenCalledTimes(1)
  expect(sent).toEqual([recorded.sent.name])
  expect(tree.getByTestId(id('ApprovalsThisPhone'))).toBeTruthy()
  expect(tree.queryByTestId(id('ApprovalsNeeded'))).toBeNull()
})

test('a cancelled confirmation sends nothing and says nothing', async () => {
  confirmOwner.mockResolvedValue({ ok: false, reason: 'cancelled' })
  const tree = await show()
  await press(tree, id('ApprovalsUseThisPhone'))
  expect(sent).toEqual([])
  expect(tree.queryByTestId(id('ApprovalsError'))).toBeNull()
  expect(tree.getByTestId(id('ApprovalsNeeded'))).toBeTruthy()
})

test('another device got there first: the refusal is said in words, and who has them is read back', async () => {
  // This phone is the second device: the first names itself while the card is open.
  client.managerDid = OTHER
  const tree = await show()
  refuseSet = recorded.replies.secondNamesItself.code
  now = 'namedSeenBySecond'
  await press(tree, id('ApprovalsUseThisPhone'))
  expect(tree.getByTestId(id('ApprovalsError'))).toHaveTextContent('Approvals.Refused.alreadySet')
  expect(tree.getByTestId(id('ApprovalsOtherDevice'))).toHaveTextContent(/Approvals\.MoveThere/)
  expect(tree.queryByTestId(id('ApprovalsUseThisPhone'))).toBeNull()
})

test('a refusal that leaves it as it was keeps the card and says it did not change', async () => {
  refuseSet = 'hcp/management-client/set:notEligible'
  const tree = await show()
  await press(tree, id('ApprovalsUseThisPhone'))
  expect(tree.getByTestId(id('ApprovalsError'))).toHaveTextContent('Approvals.Refused.notEligible')
  expect(tree.getByTestId(id('ApprovalsNeeded'))).toBeTruthy()
})

test('another device has them and this phone is not on the list: how to move them, and no button', async () => {
  client.managerDid = OTHER
  now = 'namedSeenBySecond'
  const tree = await show()
  expect(tree.getByTestId(id('ApprovalsOtherDevice'))).toHaveTextContent(/Approvals\.MoveThere/)
  expect(tree.queryByTestId(id('ApprovalsUseThisPhone'))).toBeNull()
})

test('another device has them and this phone is on the list: it takes them back', async () => {
  now = 'handedSeenByFirst'
  const tree = await show()
  await press(tree, id('ApprovalsUseThisPhone'))
  expect(sent).toEqual([recorded.sent.takeBack])
  expect(tree.getByTestId(id('ApprovalsThisPhone'))).toBeTruthy()
})

test('the phone that has them can send them to the other phone', async () => {
  now = 'namedSeenByFirst'
  const tree = await show()
  await press(tree, id(`AgentDeviceSendApprovals_${deviceKey(OTHER)}`))
  expect(sent).toEqual([recorded.sent.handOverAdd, recorded.sent.handOverPrimary])
  expect(tree.getByTestId(id('ApprovalsOtherDevice'))).toBeTruthy()
})

test('approvals are never offered to a computer or a plugin', async () => {
  now = 'namedSeenByFirst'
  jest
    .spyOn(vtaAgent, 'agentDevices')
    .mockResolvedValue([thisPhone, { ...otherPhone, kind: undefined, source: 'aclOnly' }])
  const tree = await show()
  expect(tree.queryByTestId(id(`AgentDeviceSendApprovals_${deviceKey(OTHER)}`))).toBeNull()
})

test('a VTA without HCP shows nothing about approvals', async () => {
  types = ['https://trusttasks.org/spec/acl/list/0.4']
  const tree = await show()
  expect(tree.queryByTestId(/^.*Approvals/)).toBeNull()
})

test('a VTA that cannot be asked says so, and Try again reads it', async () => {
  const ask = jest.spyOn(client, 'task').mockRejectedValueOnce(new Error('timed out'))
  const tree = await show()
  expect(tree.getByTestId(id('ApprovalsUnchecked'))).toBeTruthy()
  ask.mockRestore()
  await press(tree, id('ApprovalsTryAgain'))
  expect(tree.getByTestId(id('ApprovalsNeeded'))).toBeTruthy()
})

describe('the notice beside approvals', () => {
  test('shows only when a device is needed, and stays to say it was done', async () => {
    const tree = await show(<ApprovalsNeededNotice />)
    await press(tree, id('ApprovalsUseThisPhone'))
    expect(tree.getByTestId(id('ApprovalsThisPhone'))).toBeTruthy()
  })

  test.each(['soleAdmin', 'namedSeenByFirst', 'handedSeenByFirst'] as const)('says nothing for %s', async (state) => {
    now = state
    const tree = await show(<ApprovalsNeededNotice />)
    expect(tree.queryByTestId(/^.*Approvals/)).toBeNull()
  })
})
