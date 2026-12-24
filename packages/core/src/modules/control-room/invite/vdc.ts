/**
 * The invitation's limits (plan §3.16 step 3): the control room's scope strings in an agent VDC
 * (`connected-agents/vdc.ts`), and what is shown of a grant and its acceptance.
 *
 * @module control-room/invite/vdc
 */
import { digestBytesEqual, taskDigestMultibase } from '@bifold/trust-tasks'

import { buildVdcGrant, UnsignedVdc, vdcShapeProblem, VDC_MAX_VALIDITY_MS } from '../../connected-agents/vdc'

import { didKeyProofHolds } from './code'

export interface Limits {
  plan: string
  /** Node ids, `<plan>:<step>`. */
  nodes: string[]
  merge: boolean
  validUntil: string
}

/** The service takes a plan scope, a merge scope and this many claims (`src/invite/vdc.ts`). */
export const MAX_CLAIMS = 64

const SUFFIX = /^[A-Za-z0-9._-]{1,64}$/

/** The node ids the service can name in a scope: of this plan, with a plain step id. */
export const nameable = (plan: string, node: string) =>
  node.startsWith(`${plan}:`) && SUFFIX.test(node.slice(plan.length + 1))

export const scopesFor = (plan: string, nodes: string[], merge: boolean): string[] => [
  `control-room.plan:${plan}`,
  ...nodes.map((node) => `control-room.claim:${plan}:${node.slice(plan.length + 1)}`),
  ...(merge ? [`control-room.merge:${plan}`] : []),
]

/** The VDC to be signed: from `now` until the chosen end, never more than 7 days. */
export function invitationVdc(options: {
  personaDid: string
  agent: string
  plan: string
  nodes: string[]
  merge: boolean
  until: number
  now: number
}): UnsignedVdc {
  const { plan, nodes } = options
  if (!nodes.length || nodes.length > MAX_CLAIMS || !nodes.every((n) => nameable(plan, n)))
    throw new Error('the steps cannot be named in a credential')
  return buildVdcGrant({
    personaDid: options.personaDid,
    agentDid: options.agent,
    scope: scopesFor(plan, nodes, options.merge),
    now: options.now,
    entryExpiresAt: new Date(Math.min(options.until, options.now + VDC_MAX_VALIDITY_MS)).toISOString(),
  })
}

export type Acceptance = 'accepted' | 'notYet' | 'doesNotVerify'

/** Whether the runner's acceptance is the agent's own, of this grant, under its `did:key`. */
export function acceptanceOf(acceptance: unknown, grant: unknown, agent: string): Acceptance {
  if (!acceptance) return 'notYet'
  if (vdcShapeProblem(grant, 'grant') || vdcShapeProblem(acceptance, 'acceptance')) return 'doesNotVerify'
  const given = grant as UnsignedVdc & { proof?: unknown }
  const theirs = acceptance as UnsignedVdc & Record<string, unknown>
  const holds =
    theirs.issuer === agent &&
    given.credentialSubject.id === agent &&
    theirs.credentialSubject.id === given.issuer &&
    Date.parse(theirs.validUntil) === Date.parse(given.validUntil) &&
    digestBytesEqual(
      theirs.credentialSubject.delegation.accepts as string,
      taskDigestMultibase(given as unknown as Record<string, unknown>)
    ) &&
    didKeyProofHolds(theirs, agent)
  return holds ? 'accepted' : 'doesNotVerify'
}
