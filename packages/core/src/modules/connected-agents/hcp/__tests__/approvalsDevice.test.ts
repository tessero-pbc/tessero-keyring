/**
 * Which device the agent asks (approvalsDevice.ts), read from answers recorded from a real VTA's handlers
 * (fixtures/management-client-vti.json, which says how), so the states and the payloads are the VTA's and not ours.
 */
import { setAgentConnectEnabled } from '../../agentConnectFlag'
import {
  approvalsDeviceOf,
  approvalsRefusalOf,
  readApprovalsDevice,
  sendApprovals,
  takeApprovals,
  HCP_MANAGEMENT_CLIENT_GET_VERSIONS as GET,
  HCP_MANAGEMENT_CLIENT_SET_VERSIONS as SET,
  type ApprovalsDevicePort,
} from '../approvalsDevice'
import { setHcpEnabled } from '../hcpFlag'

import recorded from './fixtures/management-client-vti.json'

const { first: ME, second: OTHER } = recorded.dids
const answer = (label: keyof typeof recorded.replies) => recorded.replies[label]

const refusalCode = (label: keyof typeof recorded.replies) => (answer(label) as { code: string }).code
const refusal = (code: string) => Object.assign(new Error('refused'), { name: 'VtiRefusal', code })

const port = (over: Partial<ApprovalsDevicePort> = {}) => ({
  managerDid: ME,
  supportedTypes: jest.fn(async (): Promise<string[] | undefined> => [GET[0], SET[0]]),
  task: jest.fn(async (): Promise<unknown> => answer('ambiguous')),
  ...over,
})

beforeEach(() => {
  setAgentConnectEnabled(true)
  setHcpEnabled(true)
})
afterAll(() => {
  setAgentConnectEnabled(false)
  setHcpEnabled(false)
})

describe("the VTA's own answers", () => {
  test('one administrator: approvals come to this phone, and there is no list to hand on', () => {
    expect(approvalsDeviceOf(answer('soleAdmin'), ME)).toMatchObject({ kind: 'thisPhone', named: false })
  })

  test('a second administrator and none named: a device is needed', () => {
    expect(approvalsDeviceOf(answer('ambiguous'), ME)).toEqual({ kind: 'needed' })
    expect(approvalsDeviceOf(answer('ambiguous'), OTHER)).toEqual({ kind: 'needed' })
  })

  test('named: this phone for itself, and another device it cannot take over for the other', () => {
    expect(approvalsDeviceOf(answer('namedSeenByFirst'), ME)).toMatchObject({ kind: 'thisPhone', named: true })
    expect(approvalsDeviceOf(answer('namedSeenBySecond'), OTHER)).toEqual({
      kind: 'otherDevice',
      did: ME,
      canTakeOver: false,
      fixed: false,
    })
  })

  test('handed over: the first stays on the list and can take them back', () => {
    expect(approvalsDeviceOf(answer('handedSeenByFirst'), ME)).toEqual({
      kind: 'otherDevice',
      did: OTHER,
      canTakeOver: true,
      fixed: false,
    })
    expect(approvalsDeviceOf(answer('handedSeenBySecond'), OTHER)).toMatchObject({ kind: 'thisPhone', named: true })
    expect(approvalsDeviceOf(answer('takenBackSeenByFirst'), ME)).toMatchObject({ kind: 'thisPhone' })
  })

  test("the VTA's refusal of a device not on the list is read as alreadySet", () => {
    expect(approvalsRefusalOf(refusal(refusalCode('secondNamesItself')))).toBe('alreadySet')
    expect(approvalsRefusalOf(refusal(refusalCode('secondMakesItselfPrimary')))).toBe('alreadySet')
    expect(approvalsRefusalOf(refusal(refusalCode('primaryWithNothingNamed')))).toBe('other')
    expect(approvalsRefusalOf(refusal('permissionDenied'))).toBeUndefined()
    expect(approvalsRefusalOf(new Error('no answer'))).toBeUndefined()
  })
})

describe('reading', () => {
  test("a VTA's configured client cannot be moved by any device", () => {
    const configured = { ...answer('namedSeenByFirst'), source: 'config' }
    expect(approvalsDeviceOf(configured, OTHER)).toMatchObject({ canTakeOver: false, fixed: true })
  })

  test('nothing is said where nobody could be named, or HCP is not served', () => {
    const none = { ...answer('ambiguous'), readiness: { ready: false, reason: 'noCandidate' } }
    expect(approvalsDeviceOf(none, ME)).toEqual({ kind: 'none' })
    expect(approvalsDeviceOf({ ...answer('ambiguous'), hcpServed: false }, ME)).toEqual({ kind: 'none' })
  })

  test('the newest version the VTA lists is asked', async () => {
    const p = port({ supportedTypes: jest.fn(async () => [GET[1], SET[1]]) })
    expect(await readApprovalsDevice(p)).toEqual({ kind: 'needed' })
    expect(p.task).toHaveBeenCalledWith(GET[1], {})
  })

  test('a VTA without these tasks is sent nothing and says nothing', async () => {
    const p = port({ supportedTypes: jest.fn(async () => ['https://trusttasks.org/spec/acl/list/0.4']) })
    expect(await readApprovalsDevice(p)).toEqual({ kind: 'none' })
    expect(p.task).not.toHaveBeenCalled()
  })

  test('with HCP off nothing is asked', async () => {
    setHcpEnabled(false)
    const p = port()
    expect(await readApprovalsDevice(p)).toEqual({ kind: 'none' })
    expect(p.supportedTypes).not.toHaveBeenCalled()
  })

  test('refused the read says nothing; no list or no answer is unchecked', async () => {
    const refused = port({ task: jest.fn(async () => Promise.reject(refusal('permissionDenied'))) })
    expect(await readApprovalsDevice(refused)).toEqual({ kind: 'none' })
    const silent = port({ task: jest.fn(async () => Promise.reject(new Error('timed out'))) })
    expect(await readApprovalsDevice(silent)).toEqual({ kind: 'unchecked' })
    const unlisted = port({ supportedTypes: jest.fn(async () => undefined) })
    expect(await readApprovalsDevice(unlisted)).toEqual({ kind: 'unchecked' })
  })
})

describe('changing: the payloads the VTA was recorded accepting', () => {
  test('naming this phone, and taking approvals back', async () => {
    const p = port()
    await takeApprovals(p, false)
    expect(p.task).toHaveBeenLastCalledWith(SET[0], recorded.sent.name)
    await takeApprovals(p, true)
    expect(p.task).toHaveBeenLastCalledWith(SET[0], recorded.sent.takeBack)
  })

  test('handing over adds the device, then makes it the one asked', async () => {
    const p = port()
    await sendApprovals(p, OTHER)
    expect((p.task as jest.Mock).mock.calls).toEqual([
      [SET[0], recorded.sent.handOverAdd],
      [SET[0], recorded.sent.handOverPrimary],
    ])
  })
})
