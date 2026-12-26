/**
 * What the invite flow believes: the code (made here by the service's own `makeCode`), the consent request and the
 * agent's acceptance.
 */
import { jcsCanonicalize, taskDigestMultibase } from '@bifold/trust-tasks'
import { TypedArrayEncoder } from '@credo-ts/core'
import { ed25519 } from '@noble/curves/ed25519.js'

import { buildVdcAcceptance } from '../../connected-agents/vdc'
import { newThrowawayKey } from '../../trust-tasks/module/oobSignIn'
import en from '../../../localization/en/en.json'
import fr from '../../../localization/fr/fr.json'
import ptBr from '../../../localization/pt-br/pt-br.json'
import { CODE_LIFETIME_MS, readInvitationCode } from '../invite/code'
import { findInvitationConsent, readInvitationConsent } from '../invite/consent'
import { stepRanges, untilChoices } from '../invite/flow'
import { getInvitation, getPlans } from '../invite/api'
import { acceptanceOf, invitationVdc, limitsOf, scopesFor } from '../invite/vdc'
import { endOf } from '../screens/inviteWords'

import { CLIENT, consentEffects, consentRequest, INVITE, MADE_AT, NOW, THREAD, VTA } from './fixtures/mockInvites'
import { PERSONA, SERVICE_DID, signCredential } from './fixtures/mockService'
import lengths from './fixtures/serviceInvitationCodes.json'

jest.mock('@bifold/credo-tsp-adapter', () => ({}))

const decoded = () =>
  JSON.parse(TypedArrayEncoder.toUtf8String(TypedArrayEncoder.fromBase64Url(INVITE.code.slice('crctl-invite:'.length))))
const encoded = (document: unknown) => `crctl-invite:${Buffer.from(jcsCanonicalize(document)).toString('base64url')}`

describe('the invitation code', () => {
  it("reads the service's own code", () => {
    expect(readInvitationCode(` ${INVITE.code}\n`, NOW)).toEqual({
      agent: INVITE.agent,
      runner: INVITE.runner,
      developer: INVITE.developer,
      createdAt: INVITE.createdAt,
    })
  })

  // unpadded base64 is 0, 2 or 3 characters past a multiple of 4, never 1: these are all the lengths a code can have
  it("has a code of the service's own for every length remainder", () => {
    expect(lengths.codes.map(({ code }) => code.slice('crctl-invite:'.length).length % 4)).toEqual([0, 2, 3])
  })

  it.each(lengths.codes)('reads a code whatever its length (remainder $remainder)', ({ code, name }) => {
    expect(readInvitationCode(code, Date.parse(lengths.createdAt) + 1000)).toMatchObject({
      agent: lengths.agent,
      runner: lengths.runner,
      developer: { name },
    })
  })

  it('is refused 24 hours after it was made (US-29)', () => {
    expect(readInvitationCode(INVITE.code, MADE_AT + CODE_LIFETIME_MS - 1)).toHaveProperty('agent')
    expect(readInvitationCode(INVITE.code, MADE_AT + CODE_LIFETIME_MS)).toEqual({ problem: 'expired' })
  })

  it.each([
    ['another developer', (d: any) => ({ ...d, developer: { ...d.developer, email: 'eve@example.com' } })],
    ['another time', (d: any) => ({ ...d, createdAt: '2030-04-01T10:00:00.000Z' })],
    ['an added member', (d: any) => ({ ...d, merge: true })],
    ['no agent proof', ({ agentProof: _, ...d }: any) => d],
    ['another agent', (d: any) => ({ ...d, agent: INVITE.runner })],
  ])('is refused with %s', (_, change) => {
    expect(readInvitationCode(encoded(change(decoded())), NOW)).toEqual({ problem: 'badCode' })
  })

  it('is refused when the runner signs for an agent that did not', () => {
    const runner = newThrowawayKey(ed25519.utils.randomSecretKey())
    const { proof: _, ...document } = decoded()
    const forged = runner.sign({ ...document, issuer: runner.did }, 'assertionMethod')
    expect(readInvitationCode(encoded(forged), NOW)).toEqual({ problem: 'badCode' })
  })

  it.each(['', 'did:web:control.example.org', 'crctl-invite:', 'crctl-invite:!!!'])('is not %p', (code) => {
    expect(readInvitationCode(code, NOW)).toEqual({ problem: 'badCode' })
  })
})

describe('the limits', () => {
  const build = (over = {}) =>
    invitationVdc({
      personaDid: PERSONA,
      agent: INVITE.agent,
      plan: 'p',
      nodes: ['p:7.18', 'p:7.20'],
      merge: false,
      until: NOW + 30 * 24 * 3600_000,
      now: NOW,
      serviceDid: SERVICE_DID,
      ...over,
    })

  it('names each step exactly, merging only when asked, and lasts 7 days at most', () => {
    const vdc = build()
    expect(vdc.credentialSubject).toEqual({
      id: INVITE.agent,
      delegation: {
        scope: [
          `control-room.service:${SERVICE_DID}`,
          'control-room.plan:p',
          'control-room.claim:p:7.18',
          'control-room.claim:p:7.20',
        ],
      },
    })
    expect(Date.parse(vdc.validUntil) - Date.parse(vdc.validFrom)).toBe(7 * 24 * 3600_000)
    expect(scopesFor('p', ['p:7.18'], true, SERVICE_DID)).toContain('control-room.merge:p')
  })

  it.each([[[]], [['q:7.18']], [['p:7.*']]])('refuses the steps %p', (nodes) => {
    expect(() => build({ nodes })).toThrow()
  })

  it('says whether the agent took them', () => {
    const agent = newThrowawayKey(ed25519.utils.randomSecretKey())
    const grant = signCredential(build({ agent: agent.did }))
    const theirs = buildVdcAcceptance(grant, NOW)
    const accepted = agent.sign(theirs as never, 'assertionMethod')
    expect(acceptanceOf(accepted, grant, agent.did)).toBe('accepted')
    expect(acceptanceOf(null, grant, agent.did)).toBe('notYet')
    const other = signCredential(build({ agent: agent.did, merge: true }))
    expect(acceptanceOf(accepted, other, agent.did)).toBe('doesNotVerify')
    expect(acceptanceOf(signCredential(theirs), grant, agent.did)).toBe('doesNotVerify')
    expect(taskDigestMultibase(grant as never)).toBe(theirs.credentialSubject.delegation.accepts)
  })

  it('reads steps as ranges of neighbours, and offers ends within 7 days', () => {
    const plan = { id: 'p', name: 'P', order: ['7.18', '7.19', '7.20', '7.21', '7.22'] }
    expect(stepRanges(plan as never, ['7.18', '7.19', '7.20', '7.22'])).toBe('7.18–7.20, 7.22')
    expect(stepRanges(plan as never, ['7.21', '7.22'])).toBe('7.21, 7.22')
    // 7.19 is not ticked, so no range spans it
    expect(stepRanges(plan as never, ['7.18', '7.20', '7.21', '7.22'])).toBe('7.18, 7.20–7.22')
    const choices = untilChoices(NOW)
    expect(Math.max(...choices)).toBeLessThanOrEqual(NOW + 7 * 24 * 3600_000)
    expect(Math.min(...choices)).toBeGreaterThan(NOW)
  })
})

describe('what the service says of a plan or an invitation', () => {
  const service = { serviceDid: SERVICE_DID, endpoint: 'https://control.example.org/api/v1' } as never
  const answering = (body: unknown) =>
    ({ fetch: async (url: string) => ({ ok: true, status: 200, url, json: async () => body }) }) as never
  const row = (step: string, ...nodes: [string, string][]) => ({
    step,
    title: step,
    state: 'Ready',
    nodes: nodes.map(([id, state]) => ({ id, state })),
  })

  it('offers only a step whose limits name exactly it, and keeps the others in order', async () => {
    const steps = [
      row('7.1', ['p:7.1', 'Ready']),
      row('7.2', ['p:7.2', 'Merged']),
      row('7.3', ['p:7.3', 'Ready'], ['p:7.3:port', 'Ready']),
      row('7.4', ['p:9.9', 'Ready']),
      row('7.10', ['p:7.10', 'Ready']),
    ]
    const [plan] = await getPlans(answering({ plans: [{ id: 'p', name: 'P', areas: [{ steps }] }] }), service, 'token')
    expect(plan.steps.map((s) => s.step)).toEqual(['7.1', '7.10'])
    expect(plan.order).toEqual(['7.1', '7.2', '7.3', '7.4', '7.10'])
    expect(stepRanges(plan, ['7.1', '7.10'])).toBe('7.1, 7.10')
  })

  const vdc = signCredential(
    invitationVdc({
      personaDid: PERSONA,
      agent: INVITE.agent,
      plan: 'p',
      nodes: ['p:7.18'],
      merge: true,
      until: NOW + 48 * 3600_000,
      now: NOW,
      serviceDid: service.serviceDid,
    })
  )
  const hcp = { state: 'granted', client: CLIENT, vta: VTA, thread: THREAD, number: INVITE.number, grantId: 'g' }
  const body = { agent: INVITE.agent, vdc, limits: { plan: 'p', nodes: ['p:1'], merge: false }, acceptance: null, hcp }
  const read = (over: object) => getInvitation(answering({ ...body, ...over }), service, 'token', INVITE.agent)

  it('shows the limits the credential states, not those the service says', async () => {
    expect(await read({})).toMatchObject({ plan: 'p', nodes: ['p:7.18'], merge: true, validUntil: vdc.validUntil })
    const sooner = new Date(NOW + 3600_000).toISOString()
    const later = new Date(NOW + 99 * 3600_000).toISOString()
    expect((await read({ limits: { validUntil: sooner } }))?.validUntil).toBe(sooner)
    expect((await read({ limits: { validUntil: later } }))?.validUntil).toBe(vdc.validUntil)
    expect(await read({ vdc: { ...vdc, credentialSubject: { ...vdc.credentialSubject, id: INVITE.runner } } })).toBe(
      undefined
    )
  })

  it('is read by another maintainer, who is given no grant to end', async () => {
    const theirs = await read({ hcp: { ...hcp, thread: null, number: null } })
    expect(theirs).toMatchObject({ withHcp: true, nodes: ['p:7.18'] })
    expect(theirs?.hcp).toBeUndefined()
    expect((await read({}))?.hcp).toMatchObject({ grantId: 'g' })
    expect(await read({ hcp: false })).toMatchObject({ withHcp: false, hcp: undefined })
  })

  it('takes no limits from a grant with a scope it does not know', () => {
    const scoped = (scope: string[]) => ({
      ...vdc,
      credentialSubject: { id: INVITE.agent, delegation: { scope } },
    })
    const known = [`control-room.service:${service.serviceDid}`, 'control-room.plan:p', 'control-room.claim:p:7.18']
    // one that names no control room, or another one, is not this one's
    expect(limitsOf(scoped(known.slice(1)), INVITE.agent, service.serviceDid)).toBeUndefined()
    expect(limitsOf(scoped(known), INVITE.agent, 'did:web:look-alike.example')).toBeUndefined()
    expect(limitsOf(scoped(known), INVITE.agent, service.serviceDid)).toMatchObject({ nodes: ['p:7.18'], merge: false })
    expect(limitsOf(scoped([...known, 'control-room.admin:p']), INVITE.agent, service.serviceDid)).toBeUndefined()
    expect(limitsOf(scoped([...known, 'control-room.claim:q:1']), INVITE.agent, service.serviceDid)).toBeUndefined()
    expect(limitsOf(scoped(['control-room.plan:p']), INVITE.agent, service.serviceDid)).toBeUndefined()
  })

  it('says the time an end falls at, unless it is the end of the day', () => {
    expect(endOf(new Date(2030, 3, 2, 23, 59, 59).getTime(), 'en')).not.toMatch(/:/)
    expect(endOf(new Date(2030, 3, 2, 10, 5).getTime(), 'en')).toMatch(/10:05/)
  })
})

describe('the consent request', () => {
  const grant = { state: 'asked' as const, client: CLIENT, vta: VTA, thread: THREAD, number: INVITE.number }
  const found = (over = {}, changed: object = {}) =>
    findInvitationConsent([consentRequest(NOW, over)], { ...grant, ...changed }, NOW)
  const read = (effects: unknown[]) => readInvitationConsent(consentRequest(NOW, { effects } as never), grant, NOW)

  it('is matched by client, thread and number', () => {
    expect(found()).toBeDefined()
    expect(found({ requester: 'did:key:zOther' })).toBeUndefined()
    expect(found({ parentThreadId: 'urn:uuid:other' })).toBeUndefined()
    expect(found({ status: 'approved' })).toBeUndefined()
    expect(found({}, { number: '0000' })).toBeUndefined()
    expect(found({ forAgent: { agentDid: 'did:key:zX', asker: 'x' } })).toBeUndefined()
  })

  const base = consentEffects(NOW + 3600_000) as any[]
  const swap = (kind: string, detail: object) =>
    base.map((e) => (e.kind === kind ? { ...e, detail: { ...e.detail, ...detail } } : e))

  it('is approved only when it asks for the empty category and nothing else', () => {
    expect(read(base)).toMatchObject({ id: 'consent-1', persistenceOffered: true })
    expect(read(swap('hcpCategory', { category: 'https://hcp.example/category/contacts' }))).toBeUndefined()
    expect(read(swap('hcpCategory', { actions: ['read', 'write'] }))).toBeUndefined()
    expect(read(swap('hcpPurpose', { purpose: 'https://hcp.example/purpose/other' }))).toBeUndefined()
    expect(read([...base, { kind: 'hcpOnwardSharing', summary: 'x', detail: {} }])).toBeUndefined()
    expect(read([...base, { kind: 'hcpCategory', summary: 'x', detail: {} }])).toBeUndefined()
    expect(read([...base, base.find((e) => e.kind === 'hcpPurpose')])).toBeUndefined()
    expect(read(base.filter((e) => e.kind !== 'hcpPurpose'))).toBeUndefined()
    expect(read(swap('hcpGrantTerm', { persistence: 'persistent' }))).toBeUndefined()
    expect(read(swap('hcpGrantTerm', { expiresAt: new Date(NOW + 48 * 3600_000).toISOString() }))).toBeUndefined()
  })
})

it('has the invite words in French and Portuguese, with the same placeholders', () => {
  const holes = (words: object): object =>
    Object.fromEntries(
      Object.entries(words).map(([k, v]) => [
        k,
        typeof v === 'string' ? (v.match(/\{\{\w+\}\}/g) ?? []).sort() : holes(v),
      ])
    )
  expect(holes(fr.ControlRoom.Invite)).toEqual(holes(en.ControlRoom.Invite))
  expect(holes(ptBr.ControlRoom.Invite)).toEqual(holes(en.ControlRoom.Invite))
})
