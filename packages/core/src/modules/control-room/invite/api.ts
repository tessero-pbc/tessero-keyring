/**
 * The service calls of the invite flow: the plans to pick from (`GET /plans`), the invitation
 * (`POST /invitations`, taken only from the session of whoever signed the VDC) and what became of it
 * (`GET /invitations/:agent`, for a maintainer).
 *
 * @module control-room/invite/api
 */
import { ControlRoomError } from '../client'
import { ControlRoomService, FetchLike, fetchWithTimeout } from '../code'

import { limitsOf, nameable } from './vdc'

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
  /** Every step id of the plan in order, those not offered too, so that a range never spans one unsaid. */
  order: string[]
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
  /** Once granted: whether it was elected to be kept, and when it ends the invitation. */
  persistent?: boolean
  until?: string
}

export interface KeptInvitation {
  agent: string
  plan: string
  nodes: string[]
  merge: boolean
  validUntil: string
  vdc: unknown
  acceptance: unknown
  /** Whether it was made with an HCP grant. */
  withHcp: boolean
  /** The grant, only for the person who signed: it stands at their VTA. */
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

/**
 * The plans with a step left that a credential can name. A step in two areas is one step. The limits name nodes and the
 * person reads step ids, so a step is offered only when what is left of it is the one node of its own name.
 */
export async function getPlans(deps: Deps, service: ControlRoomService, accessToken: string): Promise<InvitePlan[]> {
  const { status, body } = await get(deps, `${service.endpoint}/plans`, accessToken)
  if (status === 401) throw new ControlRoomError('sessionEnded')
  if (!Array.isArray(body?.plans)) throw new ControlRoomError('unreachable', `${status}`)
  return body.plans.flatMap((plan: any) => {
    const id = text(plan?.id)
    const steps = new Map<string, PlanStep>()
    const order = new Set<string>()
    const unnameable = new Set<string>()
    for (const row of list(plan?.areas).flatMap((area) => list(area?.steps))) {
      const nodes = list(row?.nodes)
        .filter((n) => n?.state !== 'Merged')
        .map((n) => text(n?.id))
      const step = text(row?.step)
      order.add(step)
      if (!nodes.length) continue
      if (!nodes.every((n) => n === `${id}:${step}` && nameable(id, n))) {
        unnameable.add(step)
        continue
      }
      const held = steps.get(step)
      if (held) held.nodes.push(...nodes)
      else steps.set(step, { step, title: text(row?.title), state: text(row?.state), nodes })
    }
    unnameable.forEach((step) => steps.delete(step))
    if (!id || !steps.size) return []
    return [
      {
        id,
        name: text(plan.name) || id,
        deadline: text(plan.deadline?.date) || undefined,
        steps: [...steps.values()].sort((a, b) => byStep(a.step, b.step)),
        order: [...order].sort(byStep),
      },
    ]
  })
}

const byStep = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true })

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
    persistent: value.persistent === true,
    until: text(value.until) || undefined,
  }
  // A grant that cannot be read is not taken as "without HCP".
  if (!STATES.includes(grant.state) || !grant.client || !grant.vta || !grant.thread)
    throw new ControlRoomError('unreachable', 'the grant cannot be read')
  return grant
}

/** `code` says why in a word the app has its own sentence for; `refusal` is the service's text, never shown. */
export type Proposed = { digest: string; hcp?: Grant } | { refusal: string; code?: string }

export async function postInvitation(
  deps: Deps,
  service: ControlRoomService,
  code: string,
  vdc: unknown,
  accessToken: string
): Promise<Proposed> {
  let status: number
  let body: any
  try {
    const response = await fetchWithTimeout(deps.fetch, `${service.endpoint}/invitations`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({ code, vdc }),
    })
    status = response.status
    body = await response.json()
  } catch {
    throw new ControlRoomError('unreachable')
  }
  if (status === 401) throw new ControlRoomError('sessionEnded')
  if (status === 403 && typeof body?.error === 'string')
    return { refusal: body.error.slice(0, 300), ...(text(body.code) && { code: text(body.code) }) }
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
  if (body?.agent !== agent) return undefined
  // The limits are read from the credential the service sends back. Its proof is not checked on the phone, so they are
  // still the service's word. A temporary grant may end it sooner.
  const limits = limitsOf(body.vdc, agent, service.serviceDid)
  if (!limits) return undefined
  const sooner = Date.parse(text(body.limits?.validUntil))
  // Another maintainer is not told the thread of the signer's request.
  const theirs = !!body.hcp && !body.hcp.thread
  return {
    agent,
    ...limits,
    validUntil: sooner < Date.parse(limits.validUntil) ? body.limits.validUntil : limits.validUntil,
    vdc: body.vdc,
    acceptance: body.acceptance,
    withHcp: !!body.hcp,
    hcp: theirs ? undefined : grantOf(body.hcp),
    problem: text(body.problem) || undefined,
  }
}
