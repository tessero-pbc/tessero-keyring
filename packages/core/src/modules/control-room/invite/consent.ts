/**
 * The consent request behind an invitation's HCP grant (plan §3.16 step 2). It is taken only when it is the request the
 * service named (client, thread and number) and asks for nothing but the control room's own empty category: the person
 * is shown "may work on these steps", so a request for anything of theirs is never approved from this screen.
 *
 * @module control-room/invite/consent
 */
import { findHcpApproval, hcpApprovalThread, readHcpEffects } from '../../connected-agents/hcp/approvals'
import { hcpMatchNumber } from '../../connected-agents/hcp/matchNumber'
import type { HcpConnectLink } from '../../connected-agents/hcp/types'
import type { VtiApproval } from '../../trust-tasks/module/vtaAgent'
import { CONTROL_ROOM_TYPE_AUTHORITY } from '../constants'

import type { Grant } from './api'

export const INVITATION_CATEGORY = `${CONTROL_ROOM_TYPE_AUTHORITY}/hcp/category/invitation`
export const INVITATION_PURPOSE = `${CONTROL_ROOM_TYPE_AUTHORITY}/hcp/purpose/invitation`

/** HCP 6.1.3's longest temporary grant, with the time the person has to approve and elect. */
const LONGEST_TERM_MS = (24 * 60 + 15) * 60 * 1000

/** The pending request the service's grant names, whatever it asks for. */
export function findInvitationConsent(approvals: VtiApproval[], grant: Grant, now: number): VtiApproval | undefined {
  if (grant.number !== hcpMatchNumber(grant.thread, grant.client)) return undefined
  const link = { clientVid: grant.client, threadId: grant.thread } as HcpConnectLink
  return findHcpApproval(approvals, link, new Date(now))
}

export interface InvitationConsent {
  id: string
  /** The person will be asked whether to keep it, and Keyring answers yes. */
  persistenceOffered: boolean
  /** When the grant ends if it is not kept. */
  temporaryUntil: string
}

/** The request read, or undefined when it asks for more than an invitation does. */
export function readInvitationConsent(approval: VtiApproval, grant: Grant, now: number): InvitationConsent | undefined {
  const effects = readHcpEffects(approval)
  if (!effects || hcpApprovalThread(approval, effects) !== grant.thread) return undefined
  const known = ['hcpClient', 'hcpCategory', 'hcpPurpose', 'hcpUseUntil', 'hcpGrantTerm', 'hcpDirectives']
  const raw = approval.effects as { kind?: string; detail?: any }[]
  const harmless = raw.every((effect) => {
    if (!known.includes(effect.kind ?? '')) return false
    const detail = effect.detail
    if (effect.kind === 'hcpCategory')
      return detail?.category === INVITATION_CATEGORY && JSON.stringify(detail.actions) === '["read"]'
    if (effect.kind === 'hcpPurpose') return detail?.purpose === INVITATION_PURPOSE && !detail.choose
    return true
  })
  // One category and one purpose, no more and no fewer.
  const one = ['hcpCategory', 'hcpPurpose'].every((kind) => raw.filter((e) => e.kind === kind).length === 1)
  const ends = Date.parse(effects.term.expiresAt) - now
  if (!harmless || !one || effects.term.persistence !== 'temporary' || !(ends > 0 && ends <= LONGEST_TERM_MS))
    return undefined
  const term = raw.find((e) => e.kind === 'hcpGrantTerm')
  return {
    id: approval.id,
    persistenceOffered: term?.detail?.persistenceOffered === true,
    temporaryUntil: effects.term.expiresAt,
  }
}
