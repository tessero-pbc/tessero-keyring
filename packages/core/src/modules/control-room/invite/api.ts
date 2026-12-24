/**
 * The service calls of the invite flow: the plans to pick from (`GET /plans`), the invitation
 * (`POST /invitations`, its own authority: the signed code and the signed VDC) and what became of it
 * (`GET /invitations/:agent`, for a maintainer).
 *
 * @module control-room/invite/api
 */
import { ControlRoomError } from '../client'
import { ControlRoomService, FetchLike, fetchWithTimeout } from '../code'

import { nameable } from './vdc'

export interface PlanStep {
  step: string
  title: string
  /** The service's words: "Ready", "Blocked by …" and others. */
  state: string
  /** The step's unmerged node ids. */
  nodes: string[]
}

export interface InvitePlan {
  id: string
  name: string
  /** The plan's deadline, `YYYY-MM-DD`. */
  deadline?: string
  steps: PlanStep[]
}

/** What the person's consent request is matched against (the service's `GrantView`). */
export interface Grant {
  state: 'asked' | 'granted' | 'ended'
  reason?: string
  client: string
  vta: string
  thread: string
  number: string
  grantId?: string
}

export interface KeptInvitation {
  agent: string
  plan: string
  nodes: string[]
  merge: boolean
  validUntil: string
  vdc: unknown
  acceptance: unknown
  /** Absent: invited without HCP. */
  hcp?: Grant
  /** Why the agent may do nothing now. */
  problem?: string
}

interface Deps {
  fetch: FetchLike
}

const text = (value: unknown) => (typeof value === 'string' ? value : '')
const list = (value: unknown): any[] => (Array.isArray(value) ? value : [])

async function get(deps: Deps, url: string, accessToken: string): Promise<{ status: number; body: any }> {
  try {
    const response = await fetchWithTimeout(deps.fetch, url, {
      headers: { accept: 'application/json', authorization: `Bearer ${accessToken}` },
    })
    return { status: response.status, body: response.ok ? await response.json() : undefined }
  } catch {
    throw new ControlRoomError('unreachable')
  }
}

/** The plans with a step left that a credential can name. A step in two areas is one step. */
export async function getPlans(deps: Deps, service: ControlRoomService, accessToken: string): Promise<InvitePlan[]> {
  const { status, body } = await get(deps, `${service.endpoint}/plans`, accessToken)
  if (status === 401) throw new ControlRoomError('sessionEnded')
  if (!Array.isArray(body?.plans)) throw new ControlRoomError('unreachable', `${status}`)
  return body.plans.flatMap((plan: any) => {
    const id = text(plan?.id)
    const steps = new Map<string, PlanStep>()
    for (const row of list(plan?.areas).flatMap((area) => list(area?.steps))) {
      const nodes = list(row?.nodes)
        .filter((n) => n?.state !== 'Merged')
        .map((n) => text(n?.id))
        .filter((n) => nameable(id, n))
      if (!nodes.length) continue
      const step = text(row?.step)
      const held = steps.get(step)
      if (held) held.nodes.push(...nodes)
      else steps.set(step, { step, title: text(row?.title), state: text(row?.state), nodes })
    }
    if (!id || !steps.size) return []
    return [
      {
        id,
        name: text(plan.name) || id,
        deadline: text(plan.deadline?.date) || undefined,
        steps: [...steps.values()].sort((a, b) => a.step.localeCompare(b.step, undefined, { numeric: true })),
      },
    ]
  })
}

const STATES = ['asked', 'granted', 'ended']

function grantOf(value: any): Grant | undefined {
  if (!value) return undefined
  const grant = {
    state: value.state,
    reason: text(value.reason) || undefined,
    client: text(value.client),
    vta: text(value.vta),
    thread: text(value.thread),
    number: text(value.number),
    grantId: text(value.grantId) || undefined,
  }
  // A grant that cannot be read is not taken as "without HCP".
  if (!STATES.includes(grant.state) || !grant.client || !grant.vta || !grant.thread)
    throw new ControlRoomError('unreachable', 'the grant cannot be read')
  return grant
}

export type Proposed = { digest: string; hcp?: Grant } | { refusal: string }

export async function postInvitation(
  deps: Deps,
  service: ControlRoomService,
  code: string,
  vdc: unknown
): Promise<Proposed> {
  let status: number
  let body: any
  try {
    const response = await fetchWithTimeout(deps.fetch, `${service.endpoint}/invitations`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code, vdc }),
    })
    status = response.status
    body = await response.json()
  } catch {
    throw new ControlRoomError('unreachable')
  }
  if (status === 403 && typeof body?.error === 'string') return { refusal: body.error.slice(0, 300) }
  if (status !== 201 || typeof body?.digest !== 'string') throw new ControlRoomError('unreachable', `${status}`)
  return { digest: body.digest, hcp: grantOf(body.hcp) }
}

/** An agent's invitation, or undefined: not invited, not a maintainer, or a service that does not tell this phone. */
export async function getInvitation(
  deps: Deps,
  service: ControlRoomService,
  accessToken: string,
  agent: string
): Promise<KeptInvitation | undefined> {
  const { body } = await get(deps, `${service.endpoint}/invitations/${agent}`, accessToken)
  if (body?.agent !== agent || typeof body.limits?.plan !== 'string') return undefined
  return {
    agent,
    plan: body.limits.plan,
    nodes: list(body.limits.nodes).filter((n) => typeof n === 'string'),
    merge: body.limits.merge === true,
    validUntil: text(body.limits.validUntil),
    vdc: body.vdc,
    acceptance: body.acceptance,
    hcp: grantOf(body.hcp),
    problem: text(body.problem) || undefined,
  }
}
