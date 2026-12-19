/**
 * VTI-LNK-101: for `sign-in`, a reader acts only for a service already in its own records, and for one that is not it
 * sends nothing until the person has added it. The steps' half: `addService` records the service only for the identity
 * the person agreed to, only for a sender that is a sign-in service, and the claim goes on to act for it only after;
 * before, the claim is refused with nothing sent.
 */
import { claimSignIn, SignInError } from '../module/oobSignIn'
import { agentSignInSteps, signInCommunityOf } from '../module/signInSteps'

const SERVICE = 'did:webvh:QmSvc:login.example.org'
const AGENT = 'did:webvh:QmA:dids.example:agent-a'
const PERSONA = { vtaDid: AGENT, did: 'did:webvh:QmP:host:persona-1', contextId: 'ctx-1', label: 'Alberto' }
const OTHER_AGENT_DID = 'did:webvh:QmB:dids.example:agent-b'
const LINK = `https://link.trustoverip.org/t#_from=${SERVICE}&_id=XOcGXOQTCHb5iz4T2JD2RQ&_exp=${Math.floor(Date.now() / 1000) + 300}&_type=/vti/flow/sign-in/0.1`

// What the service publishes, and what the agent's vault holds (made by the entry the consent adds).
let mockDocument: Record<string, unknown> | Error
const mockVault: Record<string, unknown[]> = {}
const mockEnsure = jest.fn(async (...args: unknown[]) => {
  const [vtcDid, persona] = args as [string, { did: string; contextId: string; label?: string }]
  const entry = {
    id: 'entry-new',
    secretKind: 'did-self-issued',
    status: 'active',
    principalDid: persona.did,
    contextId: persona.contextId,
    label: persona.label,
    targets: [{ kind: 'did', did: vtcDid }],
  }
  mockVault[AGENT] = [entry]
  return entry.id
})
jest.mock('../module/oobSignInAgent', () => ({
  ...jest.requireActual('../module/oobSignInAgent'),
  ensureSignInVaultEntry: (...args: unknown[]) => mockEnsure(...args),
  signInAgentDeps: () => ({}),
}))
jest.mock('../module/oobSignIn', () => ({
  ...jest.requireActual('../module/oobSignIn'),
  agentDidResolver: () => async () => {
    if (mockDocument instanceof Error) throw mockDocument
    return mockDocument
  },
}))
jest.mock('../module/releaseLog', () => ({
  ...jest.requireActual('../module/releaseLog'),
  releaseWarn: jest.fn(),
}))
const mockAgents = [{ vtaDid: AGENT, name: 'Home agent', current: true }]
jest.mock('../module/vtaAgent', () => ({
  vtaAgent: {
    linkedAgents: async () => mockAgents,
    getState: () => ({ linkRestored: true, link: { kind: 'linked' } }),
    withAgentSession: async (_a: unknown, vtaDid: string, use: (c: unknown) => Promise<unknown>) =>
      use({ vaultList: async () => mockVault[vtaDid] ?? [] }),
  },
}))
let mockPersonas: unknown[] = []
jest.mock('../module/VtiIdentityStore', () => ({
  ...jest.requireActual('../module/VtiIdentityStore'),
  GenericRecordsIdentityStore: jest.fn(() => ({ listPersonas: async () => mockPersonas })),
}))
jest.mock('../module/VtiCommunityStore', () => ({
  ...jest.requireActual('../module/VtiCommunityStore'),
  GenericRecordsCommunityStore: jest.fn(() => ({
    listMemberships: async () => [],
    listCommunityNames: async () => [],
    listHeldCredentials: async () => [],
    saveCommunityName: async () => undefined,
  })),
}))

const agent = { config: { logger: { info: jest.fn() } }, dids: { resolveDidDocument: jest.fn(), resolve: jest.fn() } }
const serviceDocument = (extra: unknown[] = []) => ({
  id: SERVICE,
  service: [
    { type: 'TrustTaskHTTPS', serviceEndpoint: 'https://login.example.org' },
    { type: 'SignInPortal', serviceEndpoint: 'https://login.example.org/portal' },
    ...extra,
  ],
})

beforeEach(() => {
  mockEnsure.mockClear()
  for (const k of Object.keys(mockVault)) delete mockVault[k]
  mockPersonas = [{ ...PERSONA, communityDid: 'did:webvh:QmC:some.community', vtaKeyIds: {}, createdAt: '' }]
  mockDocument = serviceDocument()
  agent.dids.resolve.mockClear()
  agent.dids.resolveDidDocument.mockClear()
})

describe('a sign-in service this phone has not met', () => {
  it('is not a member; reading it resolves nothing', async () => {
    const steps = agentSignInSteps(agent as never)
    expect(await steps.community(SERVICE)).toMatchObject({ member: false })
    expect(agent.dids.resolveDidDocument).not.toHaveBeenCalled()
    expect(mockEnsure).not.toHaveBeenCalled()
  })

  it('VTI-LNK-101: the claim is refused and nothing is sent before it is added', async () => {
    const post = jest.fn()
    const resolveDid = jest.fn()
    const steps = agentSignInSteps(agent as never)
    await expect(
      claimSignIn(LINK, {
        post,
        resolveDid,
        isKnownCommunity: async (did) => (await steps.community(did)).member,
      })
    ).rejects.toMatchObject({ reason: 'notAMember' })
    expect(post).not.toHaveBeenCalled()
    expect(resolveDid).not.toHaveBeenCalled()
  })

  it("offers each persona once, whatever communities it is in, and never an agent's own DID", async () => {
    mockPersonas = [
      { ...PERSONA, communityDid: 'did:a', vtaKeyIds: {}, createdAt: '' },
      { ...PERSONA, communityDid: 'did:b', vtaKeyIds: {}, createdAt: '' },
      { ...PERSONA, did: AGENT, communityDid: 'did:a', vtaKeyIds: {}, createdAt: '' },
      {
        ...PERSONA,
        vtaDid: OTHER_AGENT_DID,
        did: 'did:webvh:QmZ:x:y',
        communityDid: 'did:a',
        vtaKeyIds: {},
        createdAt: '',
      },
    ]
    const found = await agentSignInSteps(agent as never).addableIdentities?.()
    expect(found).toEqual([
      expect.objectContaining({ vtaDid: AGENT, did: PERSONA.did, agentName: 'Home agent', source: 'thisPhone' }),
    ])
  })

  it("addService makes the persona's entry for the service, labelled as the person's own record, and then it is a member", async () => {
    const steps = agentSignInSteps(agent as never)
    const [identity] = (await steps.addableIdentities?.()) ?? []
    // Read before, so the cached "no identities" must not survive the add.
    expect(await steps.community(SERVICE)).toMatchObject({ member: false })
    const found = await steps.addService?.(SERVICE, identity)
    expect(mockEnsure).toHaveBeenCalledTimes(1)
    expect(mockEnsure.mock.calls[0][0]).toBe(SERVICE)
    expect(mockEnsure.mock.calls[0][1]).toMatchObject({
      did: PERSONA.did,
      label: `Keyring sign-in service · ${SERVICE}`,
    })
    expect(found).toEqual([expect.objectContaining({ did: PERSONA.did, entryId: 'entry-new', source: 'agent' })])
    expect(await steps.community(SERVICE)).toMatchObject({ member: true })
  })

  it('a sender that is a community, an agent or neither is not added: no entry is made', async () => {
    const steps = agentSignInSteps(agent as never)
    const [identity] = (await steps.addableIdentities?.()) ?? []
    for (const document of [
      serviceDocument([{ type: 'VTCRest', serviceEndpoint: 'https://vtc.example' }]),
      serviceDocument([{ type: 'VTARest', serviceEndpoint: 'https://vta.example' }]),
      { id: SERVICE, service: [{ type: 'TrustTaskHTTPS', serviceEndpoint: 'https://login.example.org' }] },
      { id: 'did:webvh:QmOther:elsewhere', service: serviceDocument().service },
    ]) {
      mockDocument = document
      await expect(steps.addService?.(SERVICE, identity)).rejects.toBeInstanceOf(SignInError)
    }
    expect(mockEnsure).not.toHaveBeenCalled()
  })

  it('a DID host that cannot be read: unreachable, and nothing is recorded', async () => {
    mockDocument = new Error('timeout')
    const steps = agentSignInSteps(agent as never)
    const [identity] = (await steps.addableIdentities?.()) ?? []
    await expect(steps.addService?.(SERVICE, identity)).rejects.toMatchObject({ reason: 'unreachable' })
    expect(mockEnsure).not.toHaveBeenCalled()
  })

  it('the code names the same sender the record is made for', () => {
    expect(signInCommunityOf(LINK)).toMatchObject({ vtcDid: SERVICE })
  })
})
