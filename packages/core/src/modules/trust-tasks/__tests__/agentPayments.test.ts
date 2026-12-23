/**
 * Agent payments, offline parts (agent-payments-plan.md §3, §6): the switch and its kill, reading a payment code, the
 * amount in minor units, the failure words, and where a scanned code goes.
 */
import { routeKeyringAgentLink } from '../module/vtiLinks'
import {
  AGENT_PAYMENTS_REMOTE_OFF,
  isAgentPaymentsKilled,
  isAgentPaymentsOn,
  setAgentPaymentsEnabled,
} from '../payments/agentPaymentsSwitch'
import { decimalsOf, formatMinorUnits } from '../payments/currency'
import { isPaymentCode, paymentCodeOf, PaymentStepUpRefused } from '../payments/paymentCode'
import { isSettledState, isShowableTarget, nextPaymentState } from '../payments/paymentStepUp'
import { sellerOf } from '../payments/screens/ApprovePayment'
import { failureWords } from '../payments/screens/paymentsWiring'
import { ApproverKeyError } from '../vtcApprover/approverKey'
import { NotSent, OutcomeUnknown } from '../vtcApprover/communityPost'
import { NotAllowed } from '../vtcApprover/gate'

const FROM = 'did:webvh:QmCommScid:portal.community.example'
const now = () => Math.floor(Date.now() / 1000)
const code = (type = '/vti/flow/step-up/0.1', exp = now() + 120) =>
  `https://link.trustoverip.org/t#_from=${FROM}&_id=q3Vn7Zk2Xo9Rt1LwPb4HdA&_exp=${exp}&_type=${type}`

const t = ((key: string, o?: Record<string, unknown>) => (o ? `${key} ${JSON.stringify(o)}` : key)) as never

afterEach(() => {
  setAgentPaymentsEnabled(false)
  AGENT_PAYMENTS_REMOTE_OFF.off = false
})

describe('the switch', () => {
  test('off by default; on only with the developer switch and no kill', () => {
    expect(isAgentPaymentsOn()).toBe(false)
    setAgentPaymentsEnabled(true)
    expect(isAgentPaymentsOn()).toBe(true)
    AGENT_PAYMENTS_REMOTE_OFF.off = true
    expect(isAgentPaymentsOn()).toBe(false)
    expect(isAgentPaymentsKilled()).toBe(true)
  })

  test('only a real true turns it on', () => {
    setAgentPaymentsEnabled('yes' as unknown as boolean)
    expect(isAgentPaymentsOn()).toBe(false)
  })
})

describe('a payment code, read offline', () => {
  test('with the switch on, a step-up code names its community and handle', () => {
    setAgentPaymentsEnabled(true)
    expect(paymentCodeOf(code())).toEqual({ communityDid: FROM, handle: 'q3Vn7Zk2Xo9Rt1LwPb4HdA' })
    expect(isPaymentCode(code())).toBe(true)
  })

  test('control: with the switch off the same code is not a payment code', () => {
    expect(isPaymentCode(code())).toBe(false)
    expect(() => paymentCodeOf(code())).toThrow(PaymentStepUpRefused)
  })

  test('another flow, or plain text, is not a payment code', () => {
    setAgentPaymentsEnabled(true)
    expect(isPaymentCode(code('/vti/flow/sign-in/0.1'))).toBe(false)
    expect(isPaymentCode('hello')).toBe(false)
  })

  test('a step-up code longer than 300 s is refused before anything is sent', () => {
    setAgentPaymentsEnabled(true)
    expect(isPaymentCode(code(undefined, now() + 3600))).toBe(false)
  })
})

describe('where a scanned or pasted code goes', () => {
  test('a payment code opens Approve a payment, each scan its own screen', async () => {
    setAgentPaymentsEnabled(true)
    const navigate = jest.fn()
    await routeKeyringAgentLink(code(), {} as never, navigate)
    expect(navigate).toHaveBeenCalledWith({ screen: 'ApprovePayment', link: code(), scanId: expect.any(String) })
  })

  test('control: with the switch off it opens nothing', async () => {
    const navigate = jest.fn()
    await expect(routeKeyringAgentLink(code(), {} as never, navigate)).rejects.toThrow()
    expect(navigate).not.toHaveBeenCalled()
  })
})

describe('amounts in minor units', () => {
  test('decimals by currency, none for an asset code', () => {
    expect(decimalsOf('USD')).toBe(2)
    expect(decimalsOf('JPY')).toBe(0)
    expect(decimalsOf('KWD')).toBe(3)
    expect(decimalsOf('USDC')).toBeUndefined()
  })

  test('exact, never through a float', () => {
    expect(formatMinorUnits(2500, 'USD', 'en-US')).toBe('25.00 USD')
    expect(formatMinorUnits(123456789, 'USD', 'en-US')).toBe('1,234,567.89 USD')
    expect(formatMinorUnits(500, 'JPY', 'en-US')).toBe('500 JPY')
    expect(formatMinorUnits(1005, 'KWD', 'en-US')).toBe('1.005 KWD')
    expect(formatMinorUnits(7, 'USDC', 'en-US')).toBe('7 USDC')
    expect(() => formatMinorUnits(-1, 'USD')).toThrow(RangeError)
  })
})

describe('the seller', () => {
  test('a website by its full address, host apart, so two sellers under one host differ', () => {
    expect(sellerOf('https://shop.example/a?item=1')).toEqual({ strong: 'shop.example', rest: '/a?item=1' })
    expect(sellerOf('https://shop.example/b')).toEqual({ strong: 'shop.example', rest: '/b' })
    expect(sellerOf('https://shop.example/')).toEqual({ strong: 'shop.example', rest: '' })
  })

  test('from the parsed address only: lower-cased, user info never shown, the fragment dropped', () => {
    expect(sellerOf('https://Shop.Example:8443/A#x')).toEqual({ strong: 'shop.example:8443', rest: '/A' })
    expect(sellerOf('https://shop.example@evil.example/a')).toEqual({ strong: '', rest: '' })
  })

  test('a parser that ends the path with "/" adds none the address does not have (the phone’s URL did)', () => {
    const Real = URL
    const put = (value: unknown) =>
      Object.defineProperty(globalThis, 'URL', { value, configurable: true, writable: true })
    // The parsed parts the seller is read from, with the path ended by "/".
    function SlashURL(input: string) {
      const { host, username, password, search, hash, pathname } = new Real(input)
      return { host, username, password, search, hash, pathname: pathname.endsWith('/') ? pathname : `${pathname}/` }
    }
    put(SlashURL)
    try {
      expect(sellerOf('https://sportshop.example/kit/ball-5')).toEqual({
        strong: 'sportshop.example',
        rest: '/kit/ball-5',
      })
      expect(sellerOf('https://sportshop.example/kit/ball-5?size=4')).toEqual({
        strong: 'sportshop.example',
        rest: '/kit/ball-5?size=4',
      })
      // Control: an address that has it keeps it.
      expect(sellerOf('https://sportshop.example/kit/')).toEqual({ strong: 'sportshop.example', rest: '/kit/' })
    } finally {
      put(Real)
    }
  })

  test('a payment whose seller cannot be shown as it is is refused: look-alike, user info, spaces', () => {
    expect(isShowableTarget('https://shop.example/a')).toBe(true)
    expect(isShowableTarget('https://xn--shp-9cd.example/a')).toBe(true)
    expect(isShowableTarget('did:web:shop.example')).toBe(true)
    expect(isShowableTarget('https://sh\u03bfp.example/a')).toBe(false)
    expect(isShowableTarget('https://shop.example@evil.example/a')).toBe(false)
    expect(isShowableTarget('https://shop.example/a b')).toBe(false)
    expect(isShowableTarget('https://shop.example/a#b')).toBe(false)
    expect(isShowableTarget('https://shop.example/a#')).toBe(false)
  })

  test('a DID whole, as plain text: two sellers under one host never look the same', () => {
    expect(sellerOf('did:web:shop.example:users:a')).toEqual({ strong: '', rest: 'did:web:shop.example:users:a' })
    expect(sellerOf('did:web:shop.example%2Fevil')).toEqual({ strong: '', rest: 'did:web:shop.example%2Fevil' })
  })
})

describe('failure words', () => {
  const words = (error: unknown, at: 'add' | 'read' | 'approve' | 'remove') =>
    failureWords(error, at, t, 'Lab', 'Face ID')

  test('a device that cannot hold the key says so, whichever flow', () => {
    expect(words(new ApproverKeyError('notAvailable'), 'add')).toContain('AgentPayments.CantKeepKey')
    expect(words(new NotAllowed('notAvailable'), 'approve')).toContain('AgentPayments.CantKeepKey')
  })

  test('a key ended by a change of biometrics asks to add the phone again', () => {
    expect(words(new ApproverKeyError('lost'), 'approve')).toContain('AgentPayments.KeyEnded')
  })

  test('the agent refusing this phone, by name, in each flow', () => {
    const refused = Object.assign(new Error('x'), { name: 'IdentitySignError', reason: 'agentRefused' })
    expect(words(refused, 'add')).toContain('AgentPayments.AgentGoneAdd')
    expect(words(refused, 'approve')).toContain('AgentPayments.AgentGoneApprove')
    expect(words(refused, 'remove')).toContain('AgentPayments.NothingRemovedAgent')
  })

  test('the community unreachable, and an outcome not known', () => {
    expect(words(new NotSent('communityUnread'), 'add')).toContain('AgentPayments.CommunityUnreachableAdd')
    expect(words(new OutcomeUnknown(new Error()), 'approve')).toContain('AgentPayments.MayHaveGone')
  })

  test('anything else reads as not done, never as done', () => {
    expect(words(new Error('?'), 'add')).toContain('AgentPayments.NotAdded')
    expect(words(new Error('?'), 'approve')).toContain('AgentPayments.Invalid')
    expect(words(new Error('?'), 'remove')).toContain('AgentPayments.NotRemoved')
  })

  test('a payment that could not be read never says the community refused an approval', () => {
    expect(words(new NotAllowed('held'), 'read')).toContain('AgentPayments.ReadFailed')
    expect(words(new Error('?'), 'read')).toContain('AgentPayments.ReadFailed')
    // Control: once an approval was put to the community, a refusal is the community's.
    expect(words(new NotAllowed('held'), 'approve')).toContain('AgentPayments.Invalid')
    // Reading takes approving's words where they are true.
    const refused = Object.assign(new Error('x'), { name: 'IdentitySignError', reason: 'agentRefused' })
    expect(words(refused, 'read')).toContain('AgentPayments.AgentGoneApprove')
  })
})

describe('a payment the community has settled', () => {
  it("takes the approval's place once paid, not paid or with the administrators (B4p, B4n, B4g)", () => {
    expect(['paid', 'notPaid', 'governor'].map((state) => isSettledState(state as never))).toEqual([true, true, true])
  })

  it("control: waiting, no answer or not read yet keep the approval's words (B4w)", () => {
    expect(['waiting', 'unknown', undefined].map((state) => isSettledState(state as never))).toEqual([
      false,
      false,
      false,
    ])
  })

  it('stays once settled: a later read that fails or says waiting does not take "Paid." back', () => {
    expect(nextPaymentState('paid', 'unknown')).toBe('paid')
    expect(nextPaymentState('notPaid', 'waiting')).toBe('notPaid')
    expect(nextPaymentState('governor', 'paid')).toBe('governor')
  })

  it('control: until it is settled, each read is shown', () => {
    expect(nextPaymentState(undefined, 'waiting')).toBe('waiting')
    expect(nextPaymentState('waiting', 'paid')).toBe('paid')
    expect(nextPaymentState('unknown', 'notPaid')).toBe('notPaid')
  })
})
