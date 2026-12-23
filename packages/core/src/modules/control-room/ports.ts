/**
 * The controller's ports on the phone: secure storage, the person's personas, their VTA's `keys/sign-document/0.1` and
 * the app's step-up.
 *
 * @module control-room/ports
 */
import type { Agent } from '@credo-ts/core'
import * as Keychain from 'react-native-keychain'

import { confirmOwner } from '../trust-tasks/module/ownerConfirm'
import { vtaAgent } from '../trust-tasks/module/vtaAgent'
import { GenericRecordsIdentityStore, VtiPersona } from '../trust-tasks/module/VtiIdentityStore'

import { KEYS_SIGN_DOCUMENT_TYPE } from './constants'
import type { ControlRoomPorts, ControlRoomStore, StoredControlRoom } from './controller'

export const CONTROL_ROOM_KEYCHAIN_SERVICE = 'keyring.control-room.session'

export const keychainControlRoomStore: ControlRoomStore = {
  async read() {
    const item = await Keychain.getGenericPassword({ service: CONTROL_ROOM_KEYCHAIN_SERVICE })
    return item ? (JSON.parse(item.password) as StoredControlRoom) : undefined
  },
  async write(value) {
    await Keychain.setGenericPassword('control-room', JSON.stringify(value), {
      service: CONTROL_ROOM_KEYCHAIN_SERVICE,
      accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    })
  },
}

/** One persona per DID, among those whose VTA signing keyId is recorded. */
async function personas(agent: Agent): Promise<VtiPersona[]> {
  const all = await new GenericRecordsIdentityStore(agent).listPersonas()
  return [...new Map(all.filter((p) => p.vtaKeyIds?.signing).map((p) => [p.did, p])).values()]
}

export function controlRoomPorts(agent: Agent): ControlRoomPorts {
  return {
    fetch: (url, init) => fetch(url, init),
    now: () => Date.now(),
    store: keychainControlRoomStore,
    identities: async () => (await personas(agent)).map((p) => ({ did: p.did, label: p.label })),
    signer: (personaDid) => async (document, domain) => {
      const persona = (await personas(agent)).find((p) => p.did === personaDid)
      if (!persona) throw new Error('that identity is not on this phone')
      const keyId = persona.vtaKeyIds.signing
      const answer = (await vtaAgent.withAgentSession(agent, persona.vtaDid, (client) =>
        client.task(KEYS_SIGN_DOCUMENT_TYPE, { keyId, document, proofPurpose: 'authentication', domain })
      )) as { keyId?: unknown; signerDid?: unknown; document?: Record<string, unknown> } | undefined
      if (answer?.keyId !== keyId || answer.signerDid !== personaDid || !answer.document)
        throw new Error('the VTA did not sign as that identity')
      return answer.document
    },
    confirmOwner,
  }
}
