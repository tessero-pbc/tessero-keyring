/**
 * Sign-in apps: what is listed (the apps added from their sign-in codes, by the rule a sign-in follows) and what Remove
 * does (deletes the app's entries on every linked agent, and says when an agent may still keep it).
 */
import { KEYRING_SIGN_IN_LABEL } from '../module/oobSignInAgent'
import { listSignInApps, removeSignInApp } from '../module/signInApps'
import { VAULT_LIST_WAIT_MS } from '../module/signInSteps'
import type { VtaVaultEntry } from '../module/VtaClient'
import { VtiRefusal } from '../module/vtiAgent'

const APP = 'did:webvh:QmApp:login.example.org'
const OTHER_APP = 'did:webvh:QmApp2:another.example.org'
const COMMUNITY = 'did:webvh:QmC:some.community'
const FARM = 'did:webvh:QmF:farm.example'
const A = 'did:webvh:QmA:dids.example:agent-a'
const B = 'did:webvh:QmB:dids.example:agent-b'
const PERSONA = 'did:webvh:QmP:host:app-persona'

const mockAgents = [
  { vtaDid: 'did:webvh:QmA:dids.example:agent-a', name: 'Home agent', current: true },
  { vtaDid: 'did:webvh:QmB:dids.example:agent-b', name: 'Work agent', current: false },
]
let mockLinked = mockAgents
const mockVault: Record<string, VtaVaultEntry[]> = {}
const silent = new Set<string>()
const mockList = jest.fn(async (vtaDid: string, filters: { targetDid?: string }) => {
  if (silent.has(vtaDid)) throw new Error('the VTA did not answer')
  const all = mockVault[vtaDid] ?? []
  return filters.targetDid ? all.filter((e) => e.targets?.some((t) => t.did === filters.targetDid)) : all
})
const drop = (vtaDid: string, id: string) => {
  mockVault[vtaDid] = mockVault[vtaDid].filter((e) => e.id !== id)
}
const mockDelete = jest.fn(async (vtaDid: string, request: { id: string; expectedVersion?: number }) =>
  drop(vtaDid, request.id)
)
jest.mock('../module/vtaAgent', () => ({
  vtaAgent: {
    linkedAgents: async () => mockLinked,
    withAgentSession: async (_a: unknown, vtaDid: string, use: (c: unknown) => Promise<unknown>) =>
      use({
        vaultList: (filters: { targetDid?: string }) => mockList(vtaDid, filters),
        vaultDelete: (request: { id: string }) => mockDelete(vtaDid, request),
      }),
  },
}))
type Persona = Record<string, unknown> & { communityDid: string; vtaDid: string }
let mockPersonas: Persona[] = []
const mockSetPersona = jest.fn(async (persona: Persona) => {
  mockPersonas = mockPersonas.map((p) =>
    p.communityDid === persona.communityDid && p.vtaDid === persona.vtaDid ? persona : p
  )
})
jest.mock('../module/VtiIdentityStore', () => ({
  GenericRecordsIdentityStore: jest.fn(() => ({
    listPersonas: async () => mockPersonas,
    setPersona: (p: Persona) => mockSetPersona(p),
  })),
}))

const agent = { config: { logger: { info: jest.fn() } } } as never

const entry = (app: string, over: Partial<VtaVaultEntry> = {}): VtaVaultEntry => ({
  id: 'e1',
  contextId: 'ctx',
  principalDid: PERSONA,
  secretKind: 'didSelfIssued',
  targets: [{ kind: 'did', did: app }],
  label: `Keyring sign-in service · ${app}`,
  version: 2,
  createdAt: '2026-12-20T10:00:00Z',
  ...over,
})
const persona = (over: Partial<Persona> = {}): Persona => ({
  communityDid: APP,
  vtaDid: A,
  did: PERSONA,
  contextId: 'ctx',
  forApp: true,
  ...over,
})

beforeEach(() => {
  mockLinked = mockAgents
  mockPersonas = []
  silent.clear()
  for (const k of Object.keys(mockVault)) delete mockVault[k]
  mockList.mockClear()
  mockDelete.mockReset()
  mockDelete.mockImplementation(async (vtaDid, request) => drop(vtaDid, request.id))
  mockSetPersona.mockClear()
})

describe('listSignInApps', () => {
  it('lists an added app with when it was added and the identity made for it', async () => {
    mockVault[A] = [entry(APP)]
    mockPersonas = [persona()]
    await expect(listSignInApps(agent)).resolves.toEqual({
      apps: [
        {
          did: APP,
          identities: [
            {
              vtaDid: A,
              agentName: 'Home agent',
              did: PERSONA,
              entryId: 'e1',
              addedAt: '2026-12-20T10:00:00Z',
              agentSilent: false,
            },
          ],
        },
      ],
      silentAgents: [],
      agentCount: 2,
    })
  })

  it('lists no community, Farm, plain Keyring sign-in, plugin or deleted entry', async () => {
    mockVault[A] = [
      entry(COMMUNITY, { id: 'c', label: `${KEYRING_SIGN_IN_LABEL} · ${COMMUNITY}` }),
      entry(FARM, { id: 'f', label: 'Farm' }),
      entry(APP, { id: 'k', label: `${KEYRING_SIGN_IN_LABEL} · ${APP}` }),
      entry(APP, { id: 'p', label: 'browser' }),
      entry(OTHER_APP, { id: 'd', status: 'deleted' }),
    ]
    mockPersonas = [persona({ communityDid: COMMUNITY, forApp: undefined })]
    await expect(listSignInApps(agent)).resolves.toMatchObject({ apps: [] })
  })

  it('a phone that was reinstalled lists the app from the entry alone; a bad date is left out', async () => {
    mockVault[B] = [entry(APP, { createdAt: 'yesterday' })]
    const { apps } = await listSignInApps(agent)
    expect(apps.map((a) => a.did)).toEqual([APP])
    expect(apps[0].identities[0]).toMatchObject({ vtaDid: B, agentName: 'Work agent' })
    expect(apps[0].identities[0]).not.toHaveProperty('addedAt')
  })

  it('two agents, sorted by address', async () => {
    mockVault[A] = [entry(APP)]
    mockVault[B] = [entry(OTHER_APP, { id: 'e2' })]
    const { apps } = await listSignInApps(agent)
    expect(apps.map((a) => a.did)).toEqual([OTHER_APP, APP])
  })

  it("one agent silent: what is known, marked, with the agent's name", async () => {
    silent.add(A)
    mockVault[B] = [entry(OTHER_APP, { id: 'e2' })]
    mockPersonas = [persona()]
    const list = await listSignInApps(agent)
    expect(list.silentAgents).toEqual(['Home agent'])
    expect(list.apps.map((a) => [a.did, a.identities[0].agentSilent])).toEqual([
      [OTHER_APP, false],
      [APP, true],
    ])
  })

  it('a removed app stays off the list while its agent is silent', async () => {
    silent.add(A)
    mockPersonas = [persona({ appRemovedAt: '2026-12-28T00:00:00Z' })]
    await expect(listSignInApps(agent)).resolves.toMatchObject({ apps: [] })
  })

  it('every agent silent: what this phone records, or a failure when it records nothing', async () => {
    silent.add(A)
    silent.add(B)
    await expect(listSignInApps(agent)).rejects.toThrow()
    mockPersonas = [persona()]
    await expect(listSignInApps(agent)).resolves.toMatchObject({ apps: [{ did: APP }] })
  })

  it('an agent that never answers is waited for only so long', async () => {
    jest.useFakeTimers()
    try {
      mockList.mockImplementationOnce(() => new Promise(() => {}))
      mockPersonas = [persona()]
      const listing = listSignInApps(agent)
      await jest.advanceTimersByTimeAsync(VAULT_LIST_WAIT_MS)
      await expect(listing).resolves.toMatchObject({ silentAgents: ['Home agent'] })
    } finally {
      jest.useRealTimers()
    }
  })

  it('no linked agent: nothing, and said by the count', async () => {
    mockLinked = []
    await expect(listSignInApps(agent)).resolves.toEqual({ apps: [], silentAgents: [], agentCount: 0 })
  })
})

describe('removeSignInApp', () => {
  it('marks the phone first, then deletes every entry of the app on every agent, with its version', async () => {
    mockVault[A] = [entry(APP), entry(APP, { id: 'dup', version: undefined }), entry(OTHER_APP, { id: 'other' })]
    mockVault[B] = [entry(APP, { id: 'onB', principalDid: 'did:webvh:QmQ:host:second' })]
    mockPersonas = [persona()]
    mockDelete.mockImplementation(async (vtaDid, request) => {
      expect(mockPersonas[0].appRemovedAt).toEqual(expect.any(String))
      drop(vtaDid, request.id)
    })
    await expect(removeSignInApp(agent, APP)).resolves.toEqual({ kind: 'removed' })
    expect(mockDelete.mock.calls).toEqual([
      [A, { id: 'e1', expectedVersion: 2 }],
      [A, { id: 'dup' }],
      [B, { id: 'onB', expectedVersion: 2 }],
    ])
    expect(mockVault[A].map((e) => e.id)).toEqual(['other'])
  })

  it('leaves an entry that also signs in elsewhere, and says that agent may keep the app', async () => {
    mockVault[A] = [
      entry(APP, {
        targets: [
          { kind: 'did', did: APP },
          { kind: 'did', did: OTHER_APP },
        ],
      }),
    ]
    await expect(removeSignInApp(agent, APP)).resolves.toEqual({ kind: 'partial', agents: ['Home agent'] })
    expect(mockDelete).not.toHaveBeenCalled()
  })

  it('a delete whose answer was lost but whose entry is gone counts as removed', async () => {
    mockVault[A] = [entry(APP)]
    mockDelete.mockImplementation(async (vtaDid, request) => {
      drop(vtaDid, request.id)
      throw new Error('the VTA did not answer')
    })
    await expect(removeSignInApp(agent, APP)).resolves.toEqual({ kind: 'removed' })
  })

  it("throws the agent's refusal when nothing was removed", async () => {
    mockVault[A] = [entry(APP)]
    const refused = new VtiRefusal('permissionDenied', 'vault/delete: forbidden')
    mockDelete.mockRejectedValue(refused)
    await expect(removeSignInApp(agent, APP)).rejects.toBe(refused)
    expect(mockVault[A]).toHaveLength(1)
  })

  it('one agent refuses and another removes: partial, naming the one that kept it', async () => {
    mockVault[A] = [entry(APP)]
    mockVault[B] = [entry(APP, { id: 'onB' })]
    mockDelete.mockImplementation(async (vtaDid, request) => {
      if (vtaDid === A) throw new VtiRefusal('permissionDenied', 'no')
      drop(vtaDid, request.id)
    })
    await expect(removeSignInApp(agent, APP)).resolves.toEqual({ kind: 'partial', agents: ['Home agent'] })
  })

  it('a silent agent is partial', async () => {
    mockVault[A] = [entry(APP)]
    silent.add(B)
    await expect(removeSignInApp(agent, APP)).resolves.toEqual({ kind: 'partial', agents: ['Work agent'] })
  })

  it('an app already gone from the agents is removed, and no community record is touched', async () => {
    mockPersonas = [persona(), persona({ communityDid: COMMUNITY, forApp: undefined })]
    await expect(removeSignInApp(agent, APP)).resolves.toEqual({ kind: 'removed' })
    expect(mockSetPersona).toHaveBeenCalledTimes(1)
    expect(mockDelete).not.toHaveBeenCalled()
  })
})
