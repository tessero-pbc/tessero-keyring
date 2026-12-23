/**
 * The member this phone is at a community, for agent payments: the persona the phone joined with, held by an agent
 * this phone is linked to now. Read from the phone's own records only, so the Payments section shows with no agent
 * session (agent-payments-plan.md §6.2); enrolling and approving open the session.
 *
 * @module trust-tasks/payments/paymentMember
 */
import type { Agent } from '@credo-ts/core'

import { vtaAgent } from '../module/vtaAgent'
import { GenericRecordsCommunityStore, isCurrentMembership } from '../module/VtiCommunityStore'
import { GenericRecordsIdentityStore } from '../module/VtiIdentityStore'
import type { PersonaSignInIdentity } from '../module/signInSteps'

export type PaymentMember = Pick<PersonaSignInIdentity, 'vtaDid' | 'did' | 'contextId' | 'entryId'> & {
  communityDid: string
}

/** Every community where this phone is a current member through an agent it is linked to, one identity each. */
export async function paymentMembers(agent: Agent): Promise<PaymentMember[]> {
  const [personas, memberships] = await Promise.all([
    new GenericRecordsIdentityStore(agent).listPersonas(),
    new GenericRecordsCommunityStore(agent).listMemberships(),
  ])
  const found: PaymentMember[] = []
  for (const membership of memberships) {
    if (!isCurrentMembership(membership)) continue
    const persona = personas.find(
      (p) =>
        p.communityDid === membership.communityDid && p.did === membership.personaDid && vtaAgent.hasAgent(p.vtaDid)
    )
    if (!persona) continue
    if (found.some((m) => m.communityDid === membership.communityDid)) continue
    found.push({
      communityDid: membership.communityDid,
      vtaDid: persona.vtaDid,
      did: persona.did,
      contextId: persona.contextId,
    })
  }
  return found
}

/** The member's identity at one community, or nothing when the phone is not a current member there. */
export async function paymentMemberAt(agent: Agent, communityDid: string): Promise<PaymentMember | undefined> {
  return (await paymentMembers(agent)).find((m) => m.communityDid === communityDid)
}
