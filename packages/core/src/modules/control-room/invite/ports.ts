/**
 * The invite flow's ports on the phone: the person's VTA signing the VDC as their roster identity, the consent requests
 * it sends, and the `hcp/grants/*` tasks sent to it.
 *
 * @module control-room/invite/ports
 */
import type { Agent } from '@credo-ts/core'

import { vtaAgentApprovalSource } from '../../connected-agents/hcp/approvals'
import { HCP_GRANTS_REVOKE } from '../../connected-agents/hcp/types'
import type { HcpVtaPort } from '../../connected-agents/hcp/vtaPort'
import { vtaVdcSigner } from '../../connected-agents/vdc'
import { vtaAgent } from '../../trust-tasks/module/vtaAgent'
import { GenericRecordsIdentityStore } from '../../trust-tasks/module/VtiIdentityStore'
import { isControlRoomEnabled } from '../controlRoomFlag'
import { controlRoom } from '../controller'

import { HCP_GRANTS_ELECT, InvitePorts } from './flow'

const TASK_TIMEOUT_MS = 30000

/** All this port sends: it works with the HCP developer switch off, so it opens nothing else of HCP. */
const TASKS: readonly string[] = [HCP_GRANTS_ELECT, HCP_GRANTS_REVOKE]

/** A task this phone sends about its own grants: it never waits for a consent the phone itself would give. */
export function controlRoomVtaPort(agent: Agent, vtaDid: string): HcpVtaPort {
  return {
    task: async (type, payload) => {
      if (!isControlRoomEnabled()) throw new Error('the control room is switched off')
      if (!TASKS.includes(type)) throw new Error('not a task of the control room')
      return vtaAgent.withAgentSession(agent, vtaDid, (client) =>
        client.task(type, payload, TASK_TIMEOUT_MS, {}, undefined, { waitForConsent: false })
      )
    },
  }
}

export function invitePorts(agent: Agent, reason: string): InvitePorts {
  return {
    access: () => controlRoom.access(reason),
    confirmOwner: (why) => controlRoom.ownerCheck(why),
    signVdc: async (personaDid, unsigned, aborted) => {
      const persona = (await new GenericRecordsIdentityStore(agent).listPersonas()).find(
        (p) => p.did === personaDid && p.vtaKeyIds?.signing
      )
      if (!persona) throw new Error('that identity is not on this phone')
      return vtaAgent.withAgentSession(agent, persona.vtaDid, async (client) => {
        if (aborted()) throw new Error('cancelled')
        return vtaVdcSigner(client, persona.vtaKeyIds.signing as string).sign(unsigned)
      })
    },
    approvals: vtaAgentApprovalSource(),
    vtaPort: (vtaDid) => controlRoomVtaPort(agent, vtaDid),
  }
}
