/**
 * US-27 and US-29 through the flow, against the mocked service and VTA.
 */
import { setControlRoomEnabled } from '../controlRoomFlag'
import { ControlRoomController } from '../controller'
import { CONSENT_WAIT_MS, ELECT_RETRY_MS, HCP_GRANTS_ELECT, InviteFlow, VDC_SIGN_TIMEOUT_MS } from '../invite/flow'

import {
  consentEffects,
  consentRequest,
  INVITE,
  MADE_AT,
  MockInviteRoom,
  mockInvitePorts,
  NOW,
  THREAD,
  VTA,
} from './fixtures/mockInvites'
import { mockPorts, PERSONA, SERVICE_DID } from './fixtures/mockService'

jest.mock('@bifold/credo-tsp-adapter', () => ({}))

let now = NOW
let service: MockInviteRoom
let ports: ReturnType<typeof mockInvitePorts>
let flow: InviteFlow

const vtaRefusal = (code: string) => Object.assign(new Error(code), { name: 'VtiRefusal', code })
const flush = async () => {
  for (let i = 0; i < 20; i++) await jest.advanceTimersByTimeAsync(0)
}

beforeEach(async () => {
  jest.useFakeTimers({ now: NOW })
  now = NOW
  setControlRoomEnabled(true)
  service = new MockInviteRoom()
  service.clock = () => now
  const room = new ControlRoomController()
  await room.load(mockPorts(service))
  await room.readCode(SERVICE_DID)
  await room.connect('why')
  await room.refresh('why')
  ports = mockInvitePorts(service, () => room.access('why'))
  service.onInvited = () => ports.approvals.push(consentRequest(now))
  flow = new InviteFlow(ports, () => now)
})
afterEach(() => {
  setControlRoomEnabled(false)
  jest.useRealTimers()
})

const state = () => flow.getState() as any

async function form(merge = false) {
  await flow.readCode(INVITE.code)
  flow.toggleStep('7.18')
  flow.toggleStep('7.19')
  flow.toggleStep('7.20')
  flow.setMerge(merge)
}

async function atApprove() {
  await form()
  await flow.submit('why')
  await flush()
  expect(state().step).toBe('approve')
}

it('offers the steps left, and the plan deadline as the end (E1)', async () => {
  await flow.readCode(INVITE.code)
  expect(state().step).toBe('form')
  expect(state().form.plans[0].steps.map((s: any) => s.step)).toEqual(['7.18', '7.19', '7.20'])
  expect(state().form.steps).toEqual([])
  expect(state().form.merge).toBe(false)
  expect(new Date(state().form.until).getDate()).toBe(new Date('2030-04-03T12:00:00').getDate())
})

it('signs exactly the ticked steps, approves the grant and elects that it is kept (US-27)', async () => {
  await atApprove()
  expect(ports.confirmOwner).toHaveBeenCalledTimes(1)
  const [{ vdc, code }] = service.posted_invitations
  expect(code).toBe(INVITE.code)
  expect(vdc.issuer).toBe(PERSONA)
  expect(vdc.credentialSubject).toEqual({
    id: INVITE.agent,
    delegation: {
      scope: [
        `control-room.service:${SERVICE_DID}`,
        'control-room.plan:p',
        ...['7.18', '7.19', '7.20'].map((s) => `control-room.claim:p:${s}`),
      ],
    },
  })
  expect(state().summary).toMatchObject({ planName: 'Example plan', steps: '7.18–7.20', merge: false })
  expect(ports.approvals.decide).not.toHaveBeenCalled()

  await flow.approve()
  expect(ports.approvals.decide).toHaveBeenCalledWith('consent-1', 'approve', undefined, { skipHook: true })
  expect(ports.vtaPort).toHaveBeenCalledWith(VTA)
  expect(ports.task).toHaveBeenCalledWith(HCP_GRANTS_ELECT, { requestThreadId: THREAD, grantType: 'persistent' })
  expect(state()).toMatchObject({ step: 'done', kept: 'kept' })
})

it('takes a request that arrived before the service answered', async () => {
  service.onInvited = () => undefined
  ports.approvals.push(consentRequest(now))
  await atApprove()
})

it('elects again while the VTA is still taking the approval in', async () => {
  await atApprove()
  ports.task.mockRejectedValueOnce(vtaRefusal('hcp/grants/elect:notAwaiting'))
  const approved = flow.approve()
  await jest.advanceTimersByTimeAsync(ELECT_RETRY_MS)
  await approved
  expect(ports.task).toHaveBeenCalledTimes(2)
  expect(state().kept).toBe('kept')
})

it('says the permission may end within a day when the election is refused', async () => {
  await atApprove()
  ports.task.mockRejectedValue(vtaRefusal('hcp/grants/elect:electionClosed'))
  await flow.approve()
  expect(state()).toMatchObject({ step: 'done', kept: 'temporary' })
  expect(state().until).toBeLessThanOrEqual(now + 24 * 3600_000)
  expect(ports.task).toHaveBeenCalledTimes(1)
})

it('elects nothing where the VTA does not offer to keep the grant', async () => {
  service.onInvited = () =>
    ports.approvals.push(consentRequest(now, { effects: consentEffects(now + 3600_000, false) as never }))
  await atApprove()
  await flow.approve()
  expect(ports.task).not.toHaveBeenCalled()
  expect(state().kept).toBe('temporary')
})

it('keeps the request waiting when the owner check at Approve does not pass', async () => {
  await atApprove()
  ports.approvals.decide.mockRejectedValueOnce(new Error('not confirmed'))
  await flow.approve()
  expect(state()).toMatchObject({ step: 'approve', notice: 'notConfirmed' })
  expect(ports.task).not.toHaveBeenCalled()
})

it('does not say nothing was sent when the approval was sent and not taken in time', async () => {
  await atApprove()
  ports.approvals.decide.mockImplementationOnce(async () => {
    ports.approvals.fail('consent-1')
    throw new Error('the VTA did not take the decision within 30 s')
  })
  await flow.approve()
  expect(state()).toEqual({ step: 'failed', why: 'notApproved' })
  expect(ports.task).not.toHaveBeenCalled()
})

it('says a grant already given is temporary unless it was kept', async () => {
  const until = new Date(now + 3600_000).toISOString()
  service.grant = { ...service.grant, state: 'granted', grantId: 'g', persistent: false, until }
  await form()
  await flow.submit('why')
  expect(state()).toMatchObject({ step: 'done', kept: 'temporary', until: Date.parse(until) })
})

it('grants nothing on Decline', async () => {
  await atApprove()
  await flow.decline()
  expect(ports.approvals.decide.mock.calls).toEqual([['consent-1', 'deny', 'declined', { skipHook: true }]])
  expect(state().step).toBe('declined')
})

it('declines a request left on the approve screen', async () => {
  await atApprove()
  flow.dispose()
  expect(ports.approvals.decide).toHaveBeenCalledWith('consent-1', 'deny', 'declined', { skipHook: true })
})

it('declines a request that asks for more than an invitation', async () => {
  const effects = consentEffects(now + 3600_000) as any[]
  effects[1].detail.actions = ['read', 'write']
  service.onInvited = () => ports.approvals.push(consentRequest(now, { effects: effects as never }))
  await form()
  await flow.submit('why')
  await flush()
  expect(state()).toEqual({ step: 'failed', why: 'askedTooMuch' })
  expect(ports.approvals.decide.mock.calls[0][1]).toBe('deny')
})

it('says the request did not arrive after 60 s, and sends the same code and credential again', async () => {
  service.onInvited = () => undefined
  await form()
  await flow.submit('why')
  expect(state().step).toBe('waiting')
  await jest.advanceTimersByTimeAsync(CONSENT_WAIT_MS)
  expect(state().step).toBe('notArrived')
  expect(ports.approvals.listening()).toBe(0)

  service.onInvited = () => ports.approvals.push(consentRequest(now))
  await flow.retry()
  await flush()
  expect(state().step).toBe('approve')
  expect(ports.signVdc).toHaveBeenCalledTimes(1)
  expect(service.posted_invitations[1]).toEqual(service.posted_invitations[0])
})

it('is made with the VDC alone where the service has no VTA for the signer', async () => {
  service.grant = null
  await form(true)
  await flow.submit('why')
  expect(state()).toMatchObject({ step: 'approve', hcp: false, summary: { merge: true } })
  await flow.approve()
  expect(state()).toMatchObject({ step: 'done', kept: 'withoutHcp' })
  expect(ports.approvals.decide).not.toHaveBeenCalled()
})

it('refuses an old code before anything is signed (US-29)', async () => {
  now = MADE_AT + 24 * 3600_000
  await flow.readCode(INVITE.code)
  expect(state()).toEqual({ step: 'expired' })
  expect(service.posted_invitations).toEqual([])
  expect(ports.signVdc).not.toHaveBeenCalled()
})

it('says so when the code runs out while the limits are chosen, or the service says so (US-29)', async () => {
  await form()
  now = MADE_AT + 24 * 3600_000
  await flow.submit('why')
  expect(state()).toEqual({ step: 'expired' })
  expect(service.posted_invitations).toEqual([])

  flow.restart()
  now = NOW
  service.inviteRefusal = 'This invitation has expired.'
  await form()
  await flow.submit('why')
  expect(state()).toEqual({ step: 'expired' })
})

it('shows what the service refuses', async () => {
  service.inviteRefusal = 'that agent or runner has been invited: a new invitation needs new keys'
  service.inviteRefusalCode = 'keysUsed'
  await form()
  await flow.submit('why')
  // the code, for the app's own sentence: never the service's text
  expect(state()).toEqual({ step: 'failed', why: 'refused', detail: 'keysUsed' })
})

it('signs and sends nothing without the owner check, or with no step', async () => {
  await flow.readCode(INVITE.code)
  await flow.submit('why')
  expect(state().notice).toBe('noSteps')
  flow.toggleStep('7.18')
  ports.confirmOwner.mockResolvedValueOnce({ ok: false, reason: 'cancelled' } as never)
  await flow.submit('why')
  expect(state()).toMatchObject({ step: 'form', notice: 'cancelled' })
  expect(ports.signVdc).not.toHaveBeenCalled()
  expect(service.posted_invitations).toEqual([])
})

it('posts nothing when the VTA does not sign in time', async () => {
  ports.signVdc.mockImplementationOnce(() => new Promise(() => undefined))
  await form()
  const sent = flow.submit('why')
  await jest.advanceTimersByTimeAsync(VDC_SIGN_TIMEOUT_MS)
  await sent
  expect(state()).toMatchObject({ step: 'form', notice: 'notSigned' })
  expect(service.posted_invitations).toEqual([])
})

it('posts nothing once the person has left', async () => {
  let signed = (_: unknown) => undefined as void
  ports.signVdc.mockImplementationOnce(
    (_, unsigned) => new Promise((resolve) => (signed = () => resolve(unsigned as never)))
  )
  await form()
  const sent = flow.submit('why')
  await flush()
  flow.dispose()
  signed(undefined)
  await jest.advanceTimersByTimeAsync(VDC_SIGN_TIMEOUT_MS)
  await sent
  expect(service.posted_invitations).toEqual([])
})
