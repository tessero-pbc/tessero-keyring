/**
 * The controller's ports on the phone: secure storage, the person's personas, their VTA's `keys/sign-document/0.1` and
 * the app's step-up.
 *
 * @module control-room/ports
 */
import type { Agent } from '@credo-ts/core'

import { confirmOwner } from '../trust-tasks/module/ownerConfirm'
import { vtaAgent } from '../trust-tasks/module/vtaAgent'
import { GenericRecordsIdentityStore, VtiPersona } from '../trust-tasks/module/VtiIdentityStore'

import { KEYS_SIGN_DOCUMENT_TYPE } from './constants'
import type { ControlRoomPorts } from './controller'
import { keychainControlRoomStore } from './store'

/** One persona per DID, among those whose VTA signing keyId is recorded. */
async function personas(agent: Agent): Promise<VtiPersona[]> {
  const all = await new GenericRecordsIdentityStore(agent).listPersonas()
  return [...new Map(all.filter((p) => p.vtaKeyIds?.signing).map((p) => [p.did, p])).values()]
}

const portsByAgent = new WeakMap<Agent, ControlRoomPorts>()

/** One set of ports per wallet agent, so the controller can tell that the wallet behind it has changed. */
export function controlRoomPorts(agent: Agent): ControlRoomPorts {
  let ports = portsByAgent.get(agent)
  if (!ports) portsByAgent.set(agent, (ports = newPorts(agent)))
  return ports
}

function newPorts(agent: Agent): ControlRoomPorts {
  return {
    fetch: (url, init) => fetch(url, init),
    now: () => Date.now(),
    store: keychainControlRoomStore,
    identities: async () => (await personas(agent)).map((p) => ({ did: p.did, label: p.label })),
    signer: (personaDid) => async (document, domain, aborted) => {
      const persona = (await personas(agent)).find((p) => p.did === personaDid)
      if (!persona) throw new Error('that identity is not on this phone')
      const keyId = persona.vtaKeyIds.signing
      const answer = (await vtaAgent.withAgentSession(agent, persona.vtaDid, async (client) => {
        // Opening the session takes a while: "Cancel" meanwhile means nothing is signed.
        if (aborted?.()) throw new Error('cancelled')
        return client.task(KEYS_SIGN_DOCUMENT_TYPE, { keyId, document, proofPurpose: 'authentication', domain })
      })) as { keyId?: unknown; signerDid?: unknown; document?: Record<string, unknown> } | undefined
      if (answer?.keyId !== keyId || answer.signerDid !== personaDid || !answer.document)
        throw new Error('the VTA did not sign as that identity')
      return answer.document
    },
    confirmOwner,
  }
}
