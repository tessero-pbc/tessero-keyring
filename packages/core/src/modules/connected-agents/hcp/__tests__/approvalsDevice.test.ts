import { approvalsDeviceOf, approverOfferOf } from '../approvalsDevice'

const ME = 'did:peer:me'
const OTHER = 'did:peer:other'
const answer = (source: string, primary: string | null, keys: string[] = primary ? [primary] : []) => ({
  managementClient: primary,
  keys: keys.map((did) => ({ did })),
  source,
})
const offer = (a: unknown) => approverOfferOf(approvalsDeviceOf(a, ME))

describe('whether "Add a device" offers to let the new one approve memory access', () => {
  it('offers where this phone may change the list', () => {
    expect(offer(answer('soleAdmin', ME))).toBe('offer')
    expect(offer(answer('store', ME))).toBe('offer')
    expect(offer(answer('store', OTHER, [OTHER, ME]))).toBe('offer')
  })

  it('says why not where the configuration or another device holds it', () => {
    expect(offer(answer('config', ME))).toBe('fixed')
    expect(offer(answer('config', OTHER))).toBe('fixed')
    expect(offer(answer('store', OTHER))).toBe('elsewhere')
  })

  it('says nothing without HCP, or with none named', () => {
    expect(offer({ hcpServed: false })).toBe('hidden')
    expect(offer({ source: 'none', readiness: { reason: 'ambiguous' } })).toBe('hidden')
    expect(approverOfferOf(undefined)).toBe('hidden')
  })
})
