/**
 * §3.7 (native HCP developer note) and VTI-LNK-101, -060: for `sign-in`, a reader acts only for a service already in its
 * own records, and for one that is not it sends nothing until the person has continued. The steps' half: `checkService`
 * ("Check it") reads and verifies the sender's document and sends nothing; `addService` ("Continue") checks again,
 * makes the persona that is the identity for this service and records the service; a host that breaks the host rules,
 * on the portal, the Trust Task endpoint or the DID, sends nothing; and a joined community is read as before.
 */
import { claimSignIn, SignInError } from '../module/oobSignIn'
import { removeSignInApp } from '../module/signInApps'
import { agentSignInSteps, signInCommunityOf, type PersonaSignInIdentity } from '../module/signInSteps'

const SERVICE = 'did:webvh:QmSvc:login.example.org'
const AGENT = 'did:webvh:QmA:dids.example:agent-a'
const PERSONA = { vtaDid: AGENT, did: 'did:webvh:QmP:host:persona-1', contextId: 'ctx-1', label: 'Alberto' }
const LINK = `https://link.trustoverip.org/t#_from=${SERVICE}&_id=XOcGXOQTCHb5iz4T2JD2RQ&_exp=${Math.floor(Date.now() / 1000) + 300}&_type=/vti/flow/sign-in/0.1`

// What the service publishes, and what the agent's vault holds (made by the entry the consent adds).
let mockDocument: Record<string, unknown> | Error
const mockVault: Record<string, unknown[]> = {}
/** The agent stops answering. */
let mockSilent = false
const mockList = async (vtaDid: string) => {
  if (mockSilent) throw new Error('the VTA did not answer')
  return mockVault[vtaDid] ?? []
}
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
const mockIdentify = jest.fn()
jest.mock('../module/oobSignInAgent', () => ({
  ...jest.requireActual('../module/oobSignInAgent'),
  ensureSignInVaultEntry: (...args: unknown[]) => mockEnsure(...args),
  identifyAndProve: (...args: unknown[]) => mockIdentify(...args),
  signInAgentDeps: () => ({}),
}))
const mockPost = jest.fn(async () => ({}))
jest.mock('../module/oobSignIn', () => ({
  ...jest.requireActual('../module/oobSignIn'),
  httpsPost: (...args: unknown[]) => mockPost(...(args as [])),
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
      use({
        vaultList: () => mockList(vtaDid),
        vaultDelete: async ({ id }: { id: string }) => {
          mockVault[vtaDid] = (mockVault[vtaDid] ?? []).filter((e) => (e as { id: string }).id !== id)
        },
        ensurePersona: (o: unknown) => mockMint(o),
      }),
  },
}))
let mockPersonas: unknown[] = []
// The agent's mint: the persona is recorded as the phone's store would, and a second ask for the same service reuses it.
const MINTED = 'did:webvh:QmM:dids.example:minted-1'
const mockMint = jest.fn(async (options: unknown) => {
  const { communityDid } = options as { communityDid: string }
  const kept = (mockPersonas as { communityDid: string; did: string }[]).find((p) => p.communityDid === communityDid)
  if (kept) return kept
  const { forApp } = options as { forApp?: boolean }
  const persona = { vtaDid: AGENT, did: MINTED, contextId: 'ctx-1', label: 'keyring-x', communityDid, forApp }
  mockPersonas.push({ ...persona, vtaKeyIds: {}, createdAt: '' })
  return persona
})
jest.mock('../module/VtiIdentityStore', () => ({
  ...jest.requireActual('../module/VtiIdentityStore'),
  GenericRecordsIdentityStore: jest.fn(() => ({
    listPersonas: async () => mockPersonas,
    setPersona: async (persona: { communityDid: string }) => {
      mockPersonas = mockPersonas.map((p) =>
        (p as { communityDid: string }).communityDid === persona.communityDid ? persona : p
      )
    },
  })),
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
  mockSilent = false
  mockEnsure.mockClear()
  for (const k of Object.keys(mockVault)) delete mockVault[k]
  mockPersonas = [{ ...PERSONA, communityDid: 'did:webvh:QmC:some.community', vtaKeyIds: {}, createdAt: '' }]
  mockDocument = serviceDocument()
  agent.dids.resolve.mockClear()
  agent.dids.resolveDidDocument.mockClear()
})

const COMMUNITY = 'did:webvh:QmC:some.community'
const sentNothing = () => {
  expect(mockPost).not.toHaveBeenCalled()
  expect(mockMint).not.toHaveBeenCalled()
  expect(mockEnsure).not.toHaveBeenCalled()
}

describe('a sign-in service this phone has not met', () => {
  beforeEach(() => {
    mockMint.mockClear()
    mockPost.mockClear()
    mockIdentify.mockReset()
  })

  it('is not a member; reading it resolves nothing', async () => {
    const steps = agentSignInSteps(agent as never)
    expect(await steps.community(SERVICE)).toMatchObject({ member: false })
    expect(agent.dids.resolveDidDocument).not.toHaveBeenCalled()
    sentNothing()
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

  it('"Check it" reads the document and says what to show, and makes, records and sends nothing', async () => {
    const steps = agentSignInSteps(agent as never)
    expect(await steps.checkService?.(SERVICE)).toEqual({
      kind: 'service',
      portalHost: 'login.example.org',
      portalPath: '/portal',
      identifierHostPath: 'login.example.org',
    })
    sentNothing()
    expect(await steps.community(SERVICE)).toMatchObject({ member: false })
  })

  it('a sender that is a community or an agent is not a service: the "join first" message stays, nothing is made', async () => {
    const steps = agentSignInSteps(agent as never)
    for (const document of [
      serviceDocument([{ type: 'VTCRest', serviceEndpoint: 'https://vtc.example' }]),
      serviceDocument([{ type: 'VTARest', serviceEndpoint: 'https://vta.example' }]),
    ]) {
      mockDocument = document
      expect(await steps.checkService?.(SERVICE)).toEqual({ kind: 'notService' })
      await expect(steps.addService?.(SERVICE)).rejects.toMatchObject({ reason: 'noSignIn' })
    }
    sentNothing()
  })

  describe('VTI-LNK-060: a host that breaks the host rules sends nothing', () => {
    const portal = (serviceEndpoint: string) => ({ type: 'SignInPortal', serviceEndpoint })
    const base = (serviceEndpoint: string) => ({ type: 'TrustTaskHTTPS', serviceEndpoint })
    const withServices = (...service: unknown[]) => ({ id: SERVICE, service })
    const cases: [string, Record<string, unknown>][] = [
      ['a portal on localhost', withServices(base('https://login.example.org'), portal('https://localhost/portal'))],
      [
        'a portal with a port',
        withServices(base('https://login.example.org'), portal('https://login.example.org:8443/')),
      ],
      ['a portal at an IP address', withServices(base('https://login.example.org'), portal('https://10.0.0.5/portal'))],
      [
        'a portal that is not https',
        withServices(base('https://login.example.org'), portal('http://login.example.org')),
      ],
      ['a portal under .local', withServices(base('https://login.example.org'), portal('https://app.local/'))],
      [
        'a Trust Task endpoint at an IP address',
        withServices(base('https://127.0.0.1'), portal('https://login.example.org')),
      ],
      [
        'a Trust Task endpoint with userinfo',
        withServices(base('https://a@login.example.org'), portal('https://login.example.org')),
      ],
      [
        'a Trust Task endpoint on localhost',
        withServices(base('https://app.localhost'), portal('https://login.example.org')),
      ],
    ]

    it.each(cases)(
      '%s: "Check it" ends at not checked, Continue makes nothing, nothing is posted',
      async (_name, document) => {
        mockDocument = document
        const steps = agentSignInSteps(agent as never)
        await expect(steps.checkService?.(SERVICE)).rejects.toMatchObject({ reason: 'appNotChecked' })
        await expect(steps.addService?.(SERVICE)).rejects.toMatchObject({ reason: 'appNotChecked' })
        sentNothing()
      }
    )

    it.each(['did:webvh:QmSvc:localhost', 'did:web:login.example.org%3A8443', 'did:webvh:QmSvc:10.0.0.5'])(
      'a DID whose host fails (%s): not checked',
      async (did) => {
        mockDocument = { id: did, service: serviceDocument().service }
        const steps = agentSignInSteps(agent as never)
        await expect(steps.checkService?.(did)).rejects.toMatchObject({ reason: 'appNotChecked' })
        sentNothing()
      }
    )

    it('a document that is not the DID asked for, or that cannot be read, is not checked', async () => {
      const steps = agentSignInSteps(agent as never)
      mockDocument = { id: 'did:webvh:QmOther:elsewhere.example', service: serviceDocument().service }
      await expect(steps.checkService?.(SERVICE)).rejects.toMatchObject({ reason: 'appNotChecked' })
      mockDocument = new Error('timeout')
      await expect(steps.checkService?.(SERVICE)).rejects.toMatchObject({ reason: 'appNotChecked' })
      sentNothing()
    })

    it('a service already recorded whose document later breaks the rules: the claim posts nothing', async () => {
      const steps = agentSignInSteps(agent as never)
      await steps.addService?.(SERVICE)
      mockPost.mockClear()
      mockDocument = withServices(base('https://login.example.org'), portal('https://localhost/portal'))
      await expect(steps.claim(LINK)).rejects.toMatchObject({ reason: 'appNotChecked' })
      expect(mockPost).not.toHaveBeenCalled()
    })
  })

  it('Continue makes the persona for the service, then records it; the service is then a member', async () => {
    const steps = agentSignInSteps(agent as never)
    expect(await steps.community(SERVICE)).toMatchObject({ member: false })
    const found = await steps.addService?.(SERVICE)
    expect(mockMint).toHaveBeenCalledTimes(1)
    expect(mockMint).toHaveBeenCalledWith(expect.objectContaining({ communityDid: SERVICE }))
    expect(mockEnsure).toHaveBeenCalledTimes(1)
    expect(mockEnsure.mock.calls[0][0]).toBe(SERVICE)
    expect(mockEnsure.mock.calls[0][1]).toMatchObject({
      did: MINTED,
      contextId: 'ctx-1',
      label: `Keyring sign-in service · ${SERVICE}`,
    })
    expect(found).toEqual([expect.objectContaining({ did: MINTED, entryId: 'entry-new', addedApp: true })])
    expect(await steps.community(SERVICE)).toMatchObject({ member: true })
    // Minting is not a send to the service.
    expect(mockPost).not.toHaveBeenCalled()
  })

  it('a mint failure says so, records nothing, and the service is still unmet', async () => {
    mockMint.mockRejectedValueOnce(new Error('the agent refused to mint'))
    const steps = agentSignInSteps(agent as never)
    await expect(steps.addService?.(SERVICE)).rejects.toMatchObject({ reason: 'mintFailed' })
    expect(mockEnsure).not.toHaveBeenCalled()
    expect(mockPersonas).toHaveLength(1)
    expect(await steps.community(SERVICE)).toMatchObject({ member: false })
  })

  it('no linked agent: the identity cannot be made, and nothing is recorded', async () => {
    mockAgents.splice(0, mockAgents.length)
    try {
      await expect(agentSignInSteps(agent as never).addService?.(SERVICE)).rejects.toMatchObject({
        reason: 'mintFailed',
      })
      sentNothing()
    } finally {
      mockAgents.push({ vtaDid: AGENT, name: 'Home agent', current: true })
    }
  })

  it('a code that ran out while the identity was made: the claim is refused unsent, and the app and identity stay', async () => {
    const steps = agentSignInSteps(agent as never)
    await steps.addService?.(SERVICE)
    const stale = LINK.replace(/_exp=\d+/, `_exp=${Math.floor(Date.now() / 1000) - 600}`)
    await expect(steps.claim(stale)).rejects.toMatchObject({ reason: 'expired' })
    expect(mockPost).not.toHaveBeenCalled()
    // Kept: the same identity signs in on the next code, with nothing minted or added again.
    expect(await steps.community(SERVICE)).toMatchObject({
      member: true,
      identities: [expect.objectContaining({ did: MINTED, addedApp: true })],
    })
    expect(mockMint).toHaveBeenCalledTimes(1)
    expect(mockEnsure).toHaveBeenCalledTimes(1)
  })

  it('a refusal of the identity step by an added app is "refused" for the person, and the identity is reused next time', async () => {
    const steps = agentSignInSteps(agent as never)
    const [identity] = (await steps.addService?.(SERVICE)) ?? []
    mockIdentify.mockRejectedValueOnce(new SignInError('refused', 'auth/oob:notAuthorized'))
    const claimed = { requestId: 'r', vtcDid: SERVICE } as never
    await expect(steps.identifyAndProve(claimed, '42', identity)).rejects.toMatchObject({
      reason: 'appRefused',
      detail: 'auth/oob:notAuthorized',
    })
    // The next try: still a member, the same persona, no second mint or record.
    const again = await steps.community(SERVICE)
    expect(again).toMatchObject({ member: true, identities: [expect.objectContaining({ did: identity.did })] })
    expect(mockMint).toHaveBeenCalledTimes(1)
    expect(mockEnsure).toHaveBeenCalledTimes(1)
    // Even asked to add it once more, the persona on record is the one used.
    const [second] = (await steps.addService?.(SERVICE)) ?? []
    expect(second.did).toBe(identity.did)
    expect(mockPersonas.filter((p) => (p as { communityDid: string }).communityDid === SERVICE)).toHaveLength(1)
  })

  // VTI-LNK-101: the sign-in entry is the record of the app. The phone's persona for it is not one by itself.
  it('once the entry is deleted from the agent the app is unmet again: nothing sent, the consent screen next', async () => {
    await agentSignInSteps(agent as never).addService?.(SERVICE)
    mockVault[AGENT] = []
    mockEnsure.mockClear()
    const steps = agentSignInSteps(agent as never)
    expect(await steps.community(SERVICE)).toMatchObject({ member: false, identities: [] })
    await expect(steps.claim(LINK)).rejects.toMatchObject({ reason: 'notAMember' })
    expect(mockEnsure).not.toHaveBeenCalled()
    expect(mockPost).not.toHaveBeenCalled()
    // Added again on consent: the same identity, and the entry is made as an app's.
    const [identity] = (await steps.addService?.(SERVICE)) ?? []
    expect(identity).toMatchObject({ did: MINTED, addedApp: true })
    expect(mockEnsure.mock.calls[0][1]).toMatchObject({ label: `Keyring sign-in service · ${SERVICE}` })
    expect(mockEnsure.mock.calls[0][1]).not.toHaveProperty('onlyExisting')
  })

  it('an app identity with no entry in hand only looks for one: signing in never records the app again', async () => {
    const steps = agentSignInSteps(agent as never)
    await steps.addService?.(SERVICE)
    mockEnsure.mockClear()
    mockIdentify.mockResolvedValueOnce({})
    const identity = { vtaDid: AGENT, did: MINTED, contextId: 'ctx-1', addedApp: true, source: 'thisPhone' }
    await steps.identifyAndProve({ requestId: 'r', vtcDid: SERVICE } as never, '42', identity as never)
    expect(mockEnsure.mock.calls[0][1]).toMatchObject({ onlyExisting: true })
  })

  describe('VTI-LNK-101: an app removed on Sign-in apps is asked about again', () => {
    it.each([
      ['with the agent answering', false],
      ['with the agent silent', true],
    ])('%s: the next code is not a member, and the claim posts nothing', async (_name, silent) => {
      await agentSignInSteps(agent as never).addService?.(SERVICE)
      await expect(removeSignInApp(agent as never, SERVICE)).resolves.toEqual({ kind: 'removed' })
      mockSilent = silent
      mockPost.mockClear()
      const steps = agentSignInSteps(agent as never)
      expect(await steps.community(SERVICE)).toMatchObject({ member: false, identities: [] })
      await expect(steps.claim(LINK)).rejects.toMatchObject({ reason: 'notAMember' })
      expect(mockPost).not.toHaveBeenCalled()
    })

    it('a remove the silent agent never got: still asked again while it is silent', async () => {
      await agentSignInSteps(agent as never).addService?.(SERVICE)
      mockSilent = true
      await expect(removeSignInApp(agent as never, SERVICE)).resolves.toEqual({
        kind: 'partial',
        agents: ['Home agent'],
      })
      expect(await agentSignInSteps(agent as never).community(SERVICE)).toMatchObject({ member: false })
    })
  })

  describe('a joined community behaves exactly as before', () => {
    const joined = (): PersonaSignInIdentity => ({
      vtaDid: AGENT,
      agentName: 'Home agent',
      current: true,
      did: PERSONA.did,
      contextId: 'ctx-1',
      source: 'thisPhone',
    })

    beforeEach(() => {
      mockPersonas = [{ ...PERSONA, communityDid: COMMUNITY, vtaKeyIds: {}, createdAt: '' }]
      mockDocument = {
        id: COMMUNITY,
        service: [{ type: 'VTCRest', serviceEndpoint: 'https://vtc.example' }, ...serviceDocument().service],
      }
    })

    it('a member community is read as a member, and a refusal of its identity stays "refused"', async () => {
      const steps = agentSignInSteps(agent as never)
      expect(await steps.community(COMMUNITY)).toMatchObject({ member: true })
      mockIdentify.mockRejectedValueOnce(new SignInError('refused', 'auth/oob:notAuthorized'))
      await expect(
        steps.identifyAndProve({ requestId: 'r', vtcDid: COMMUNITY } as never, '42', joined())
      ).rejects.toMatchObject({ reason: 'refused' })
    })

    it('its claim is read as before and posted to, with no service check in front', async () => {
      mockDocument = {
        id: COMMUNITY,
        service: [
          { type: 'VTCRest', serviceEndpoint: 'https://vtc.example' },
          { type: 'TrustTaskHTTPS', serviceEndpoint: 'https://vtc.example' },
          { type: 'SignInPortal', serviceEndpoint: 'https://portal.example' },
        ],
      }
      const link = LINK.replace(SERVICE, COMMUNITY)
      await agentSignInSteps(agent as never)
        .claim(link)
        .catch(() => undefined)
      expect(mockPost).toHaveBeenCalled()
    })

    it('"Check it" on it says it is not a service, and makes nothing', async () => {
      expect(await agentSignInSteps(agent as never).checkService?.(COMMUNITY)).toEqual({ kind: 'notService' })
      sentNothing()
    })
  })

  it('the code names the same sender the record is made for', () => {
    expect(signInCommunityOf(LINK)).toMatchObject({ vtcDid: SERVICE })
  })
})
