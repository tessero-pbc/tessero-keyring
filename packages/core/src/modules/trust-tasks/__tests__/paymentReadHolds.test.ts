/**
 * Reading a payment code reads the stored links first, before the code's handle is spent: until they are read once
 * after a launch every agent's keys are held, and the card and group reads would be refused (Flow B, a payment pasted
 * straight after a launch). Control: links read, the read goes on to the community.
 */
import { PaymentLinksUnread } from '../payments/paymentEnrol'
import { setAgentPaymentsEnabled } from '../payments/agentPaymentsSwitch'
import { PaymentStepUpRefused, readPaymentStepUp } from '../payments/paymentStepUp'
import { readHolds } from '../vtcApprover/linkReads'
import { strictFetch } from '../vtcApprover/strictFetch'

jest.mock('@bifold/credo-tsp-adapter', () => ({}))
jest.mock('../vtcApprover/linkReads', () => ({ readHolds: jest.fn() }))
jest.mock('../vtcApprover/strictFetch', () => ({ strictFetch: jest.fn() }))
jest.mock('../payments/paymentMember', () => ({
  paymentMemberAt: jest.fn(async () => ({
    communityDid: 'did:webvh:QmCommScid:portal.community.example',
    did: 'did:webvh:QmMember:member.example',
    vtaDid: 'did:webvh:QmVta:vta.example',
    contextId: 'ctx',
  })),
}))

const FROM = 'did:webvh:QmCommScid:portal.community.example'
const code = () =>
  `https://link.trustoverip.org/t#_from=${FROM}&_id=q3Vn7Zk2Xo9Rt1LwPb4HdA&_exp=${
    Math.floor(Date.now() / 1000) + 120
  }&_type=/vti/flow/step-up/0.1`

const community = {
  id: FROM,
  service: [{ id: `${FROM}#tt`, type: 'TrustTaskHTTPS', serviceEndpoint: 'https://portal.community.example' }],
}
const reading = () => ({
  agent: {} as never,
  keys: { enrolledAt: jest.fn(async () => undefined) } as never,
  communities: { read: jest.fn(async () => community) } as never,
})

const fetchOnce = jest.fn()

beforeEach(() => {
  setAgentPaymentsEnabled(true)
  fetchOnce.mockReset().mockRejectedValue(new Error('offline'))
  ;(strictFetch as jest.Mock).mockReturnValue(fetchOnce)
  ;(readHolds as jest.Mock).mockReset()
})
afterEach(() => setAgentPaymentsEnabled(false))

test('links unread: nothing is sent, so the code is not spent', async () => {
  ;(readHolds as jest.Mock).mockResolvedValue(false)
  await expect(readPaymentStepUp(code(), reading())).rejects.toBeInstanceOf(PaymentLinksUnread)
  expect(readHolds).toHaveBeenCalledTimes(1)
  expect(fetchOnce).not.toHaveBeenCalled()
})

test('control: links read, the read goes on to the community, after them', async () => {
  ;(readHolds as jest.Mock).mockResolvedValue(true)
  await expect(readPaymentStepUp(code(), reading())).rejects.toMatchObject({
    constructor: PaymentStepUpRefused,
    reason: 'unreachable',
  })
  expect(readHolds).toHaveBeenCalledTimes(1)
  expect(fetchOnce).toHaveBeenCalledTimes(1)
  expect((readHolds as jest.Mock).mock.invocationCallOrder[0]).toBeLessThan(fetchOnce.mock.invocationCallOrder[0])
})
