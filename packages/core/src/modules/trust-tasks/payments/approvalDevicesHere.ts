/**
 * The communities where this phone is a live payment approval device, from its own records only: what Developer
 * options asks before agent payments are turned off (E1o, D29), since turning them off hides the screens while the
 * phone stays an approval device at each community (agent-payments-plan.md §9).
 *
 * @module trust-tasks/payments/approvalDevicesHere
 */
import type { Agent } from '@credo-ts/core'

import { GenericRecordsApproverStore } from '../vtcApprover/approverRecords'

export async function approvalDeviceCommunities(agent: Agent): Promise<string[]> {
  const records = await new GenericRecordsApproverStore(agent).list()
  const live = records.filter((r) => r.madeFor === 'payments' && r.state === 'enrolled')
  return [...new Set(live.map((r) => r.communityDid))]
}
