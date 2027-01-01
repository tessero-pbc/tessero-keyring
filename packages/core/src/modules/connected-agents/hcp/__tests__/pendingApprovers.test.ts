import { PENDING_APPROVER_MS, pendingApproverStep, type PendingApprover } from '../pendingApprovers'

const NOW = Date.parse('2026-12-31T12:00:00Z')
const record: PendingApprover = {
  vtaDid: 'did:webvh:vta',
  did: 'did:key:temporary',
  createdAt: '2026-12-31T11:00:00Z',
  createdBy: 'did:peer:me',
  since: '2026-12-31T11:00:00Z',
}
const entry = (subject: string, extra = {}) => ({
  subject,
  role: 'admin',
  createdAt: record.createdAt,
  createdBy: record.createdBy,
  ...extra,
})
const acl = (...entries: ReturnType<typeof entry>[]) => ({ entries, partial: false })

describe('what to do about a device waiting to approve memory access', () => {
  const step = (list: ReturnType<typeof acl>, listed: string[] = [], r = record) =>
    pendingApproverStep(r, list, listed, NOW)

  it('adds the key it was granted under while that is on the access list', () => {
    expect(step(acl(entry(record.did)))).toEqual({ kind: 'add', did: record.did })
    expect(step(acl(entry(record.did)), [record.did])).toEqual({ kind: 'wait' })
  })

  it('leaves off a key someone took off the approver list', () => {
    expect(step(acl(entry(record.did)), [], { ...record, listedAs: record.did })).toEqual({ kind: 'done' })
  })

  it('follows a key swap by what the swap keeps', () => {
    const moved = acl(entry('did:peer:lasting'))
    expect(step(moved)).toEqual({ kind: 'add', did: 'did:peer:lasting' })
    expect(step(moved, ['did:peer:lasting'])).toEqual({ kind: 'done' })
    // Listed under the temporary key before the swap: the lasting one is still added.
    expect(step(moved, [], { ...record, listedAs: record.did })).toEqual({ kind: 'add', did: 'did:peer:lasting' })
  })

  it('adds no one else: another grant, another maker, a limited entry, or two that look the same', () => {
    expect(step(acl(entry('did:a', { createdAt: '2026-12-30T00:00:00Z' })))).toEqual({ kind: 'done' })
    expect(step(acl(entry('did:a', { createdBy: 'did:other' })))).toEqual({ kind: 'done' })
    expect(step(acl(entry('did:a', { role: 'application' })))).toEqual({ kind: 'done' })
    expect(step(acl(entry('did:a'), entry('did:b')))).toEqual({ kind: 'done' })
  })

  it('waits on a list it could not read to the end, and gives up on an old record', () => {
    expect(step({ entries: [], partial: true })).toEqual({ kind: 'wait' })
    expect(pendingApproverStep(record, acl(entry(record.did)), [], NOW + PENDING_APPROVER_MS)).toEqual({ kind: 'done' })
  })
})
