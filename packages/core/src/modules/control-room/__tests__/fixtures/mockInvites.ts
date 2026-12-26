/**
 * The service's invite routes (`src/api/app.ts`, `src/invite/store.ts` after step 7.24 I1), the person's VTA with its
 * consent request, and the phone's invite ports. `serviceInvitation.json` is a code made by the service's own
 * `makeCode`, at the time it names.
 *
 * As the service does, it takes the phone's Bearer token on `GET /plans` and `GET /invitations/:agent`.
 */
import type { VtiApproval } from '../../../trust-tasks/module/vtaAgent'
import { hcpMatchNumber } from '../../../connected-agents/hcp/matchNumber'
import type { HcpApprovalSource } from '../../../connected-agents/hcp/approvals'
import { INVITATION_CATEGORY, INVITATION_PURPOSE } from '../../invite/consent'
import type { InvitePorts } from '../../invite/flow'

import { MockControlRoom, ORIGIN, PERSONA, personaSigned, signCredential } from './mockService'
import fixture from './serviceInvitation.json'

export const INVITE = fixture
export const MADE_AT = Date.parse(fixture.createdAt)
/** An hour after the code was made. */
export const NOW = MADE_AT + 60 * 60 * 1000
export const CLIENT = fixture.client
export const THREAD = fixture.thread
export const VTA = 'did:webvh:QmTest:vta.example.org'
export const GRANT_ID = 'urn:uuid:11111111-1111-4111-8111-111111111111'

const node = (step: string, state: string) => ({ id: `p:${step}`, state })
const row = (step: string, title: string, state: string) => ({ step, title, state, nodes: [node(step, state)] })

export const PLANS = [
  {
    id: 'p',
    name: 'Example plan',
    repo: 'o/r',
    deadline: { date: '2030-04-03' },
    areas: [
      {
        steps: [
          row('7.17', 'Forecast', 'Merged'),
          row('7.18', 'People room', 'Ready'),
          row('7.19', 'Cloud take-in', 'Blocked by 7.18'),
          row('7.20', 'Open interface', 'Ready'),
        ],
      },
    ],
  },
]

const json = (url: string, body: unknown, status = 200) =>
  ({ ok: status < 300, status, url, json: async () => body }) as unknown as Response

export class MockInviteRoom extends MockControlRoom {
  public plans: unknown[] = PLANS
  /** Null: the maintainer's VTA is not configured, so the invitation is made without HCP. */
  public grant: Record<string, unknown> | null = {
    state: 'asked',
    reason: null,
    client: CLIENT,
    vta: VTA,
    thread: THREAD,
    number: hcpMatchNumber(THREAD, CLIENT),
    grantId: null,
    persistent: null,
    until: null,
  }
  public inviteRefusal?: string
  public inviteRefusalCode?: string
  public posted_invitations: { code: string; vdc: any }[] = []
  /** What `GET /invitations/:agent` answers, when the agent has one. */
  public invitation?: Record<string, unknown>
  /** Runs when an invitation was taken: the VTA's consent request goes out. */
  public onInvited: () => void = () => undefined
  public clock = () => Date.now()

  public constructor() {
    super()
    const base = this.fetch
    this.fetch = async (url, init) => {
      const api = `${ORIGIN}/api/v1`
      const authorization = (init?.headers as Record<string, string> | undefined)?.authorization
      if (url === `${api}/invitations`) {
        this.requests.push({ url, document: JSON.parse(String(init?.body)) })
        // taken only from a session, the one `GET /me` takes
        const me = await base(`${api}/me`, { headers: { authorization: authorization ?? '' } })
        if (!me.ok) return json(url, { error: 'sign in' }, 401)
        return this.propose(url, JSON.parse(String(init?.body)))
      }
      if (url === `${api}/plans` || url.startsWith(`${api}/invitations/`)) {
        this.requests.push({ url })
        // the same token `GET /me` takes
        const me = await base(`${api}/me`, { headers: { authorization: authorization ?? '' } })
        if (!me.ok) return json(url, {}, 401)
        if (url === `${api}/plans`) return json(url, { plans: this.plans })
        return this.invitation && url.endsWith(String(this.invitation.agent))
          ? json(url, this.invitation)
          : json(url, { error: 'the agent is not invited' }, 404)
      }
      return base(url, init)
    }
  }

  private propose(url: string, body: { code: string; vdc: any }) {
    const no = (error: string, code = this.inviteRefusalCode) => json(url, { error, ...(code && { code }) }, 403)
    if (this.inviteRefusal) return no(this.inviteRefusal)
    if (this.clock() - MADE_AT >= 24 * 60 * 60 * 1000) return no('This invitation has expired.', 'expired')
    const { vdc } = body
    if (body.code !== fixture.code) return no('This is not an invitation code.')
    if (vdc.issuer !== PERSONA || !personaSigned(vdc)) return no('the credential’s proof does not verify')
    if (vdc.credentialSubject.id !== fixture.agent) return no('the credential’s subject is not the invited agent’s key')
    this.posted_invitations.push(body)
    queueMicrotask(this.onInvited)
    return json(url, { digest: 'zDigest', agent: fixture.agent, ...(this.grant ? { hcp: this.grant } : {}) }, 201)
  }
}

/** The effects VTI `vta-hcp` writes for the service's request (`request.rs`, `effects`). */
export function consentEffects(expiresAt: number, persistenceOffered = true) {
  const effect = (kind: string, detail: object) => ({ kind, summary: kind, detail })
  return [
    effect('hcpClient', { clientId: CLIENT, name: 'control room', operator: { id: CLIENT, name: 'Unknown' } }),
    effect('hcpCategory', { category: INVITATION_CATEGORY, description: 'invitation', actions: ['read'] }),
    effect('hcpPurpose', { purpose: INVITATION_PURPOSE, description: 'Let the agent work.' }),
    effect('hcpUseUntil', { maxUseSeconds: 900 }),
    effect('hcpGrantTerm', {
      persistence: 'temporary',
      expiresAt: new Date(expiresAt).toISOString(),
      ...(persistenceOffered ? { persistenceOffered: true } : {}),
    }),
    effect('hcpDirectives', { followsDirectives: false }),
  ]
}

export const consentRequest = (now: number, over: Partial<VtiApproval> = {}): VtiApproval =>
  ({
    id: 'consent-1',
    taskType: 'https://trusttasks.org/spec/hcp/grants/request/0.1',
    requester: CLIENT,
    parentThreadId: THREAD,
    status: 'pending',
    expiresAt: new Date(now + 5 * 60 * 1000).toISOString(),
    effects: consentEffects(now + 24 * 60 * 60 * 1000),
    ...over,
  }) as VtiApproval

export function mockApprovals() {
  let approvals: VtiApproval[] = []
  const listeners = new Set<() => void>()
  const tell = () => listeners.forEach((l) => l())
  return {
    list: () => approvals,
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    decide: jest.fn<ReturnType<HcpApprovalSource['decide']>, Parameters<HcpApprovalSource['decide']>>(
      async (id, decision) => {
        approvals = approvals.map((a) =>
          a.id === id ? { ...a, status: decision === 'approve' ? 'approved' : 'denied' } : a
        )
        tell()
      }
    ),
    push: (approval: VtiApproval) => {
      approvals = [...approvals, approval]
      tell()
    },
    /** A decision that was sent and got no answer in time. */
    fail: (id: string) => {
      approvals = approvals.map((a) => (a.id === id ? { ...a, status: 'failed' } : a))
      tell()
    },
    listening: () => listeners.size,
  }
}

export function mockInvitePorts(service: MockInviteRoom, access: InvitePorts['access']) {
  const approvals = mockApprovals()
  const task = jest.fn(async (_type: string, _payload: Record<string, unknown>): Promise<unknown> => ({}))
  return {
    access: jest.fn(access),
    confirmOwner: jest.fn<ReturnType<InvitePorts['confirmOwner']>, [string]>(async () => ({ ok: true })),
    signVdc: jest.fn(async (_persona: string, unsigned: object) => signCredential(unsigned) as never),
    approvals,
    vtaPort: jest.fn((_vta: string) => ({ task })),
    task,
  }
}
