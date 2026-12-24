/**
 * A payment code from another app is never opened (agent-payments-plan.md §6.1, B0x), through the scan-or-deep-link
 * entry; the same code scanned in the app opens Approve a payment. Controls: the scan, and the switch off.
 */
import { connectFromScanOrDeepLink } from '../../../utils/helpers'
import { KeyringLinkError } from '../module/vtiLinks'
import { setAgentPaymentsEnabled } from '../payments/agentPaymentsSwitch'

jest.mock('@bifold/credo-tsp-adapter', () => ({}))

const FROM = 'did:webvh:QmCommScid:portal.community.example'
const code = () =>
  `https://link.trustoverip.org/t#_from=${FROM}&_id=q3Vn7Zk2Xo9Rt1LwPb4HdA&_exp=${
    Math.floor(Date.now() / 1000) + 120
  }&_type=/vti/flow/step-up/0.1`

const logger = { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() } as never
const agent = { oob: { parseInvitation: jest.fn() }, dids: { resolve: jest.fn() } } as never

afterEach(() => setAgentPaymentsEnabled(false))

test('a payment code opened from another app is refused in words, and nothing is opened', async () => {
  setAgentPaymentsEnabled(true)
  const navigation = { navigate: jest.fn() }
  const refused = connectFromScanOrDeepLink(code(), agent, logger, navigation, true)
  await expect(refused).rejects.toBeInstanceOf(KeyringLinkError)
  await expect(refused).rejects.toMatchObject({ messageKey: 'AgentPayments.LinkRefused' })
  expect(navigation.navigate).not.toHaveBeenCalled()
})

test('control: the same code scanned in the app opens Approve a payment', async () => {
  setAgentPaymentsEnabled(true)
  const navigation = { navigate: jest.fn() }
  await connectFromScanOrDeepLink(code(), agent, logger, navigation, false)
  expect(navigation.navigate).toHaveBeenCalledTimes(1)
  expect(JSON.stringify(navigation.navigate.mock.calls[0])).toContain('Approve a payment')
})

test('control: with the switch off a deep link is not a payment code, and opens nothing', async () => {
  const navigation = { navigate: jest.fn() }
  await expect(connectFromScanOrDeepLink(code(), agent, logger, navigation, true)).rejects.not.toMatchObject({
    messageKey: 'AgentPayments.LinkRefused',
  })
  expect(navigation.navigate).not.toHaveBeenCalled()
})
