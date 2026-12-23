/** The phone's side: what the VTA is asked to sign, what its answer must say, and how the session is kept. */
import * as Keychain from 'react-native-keychain'

import { controlRoomPorts } from '../ports'
import { CONTROL_ROOM_KEYCHAIN_SERVICE, keychainControlRoomStore } from '../store'

const mockTask = jest.fn()
const mockWithSession = jest.fn(async (_agent: unknown, _vta: string, use: (client: unknown) => Promise<unknown>) =>
  use({ task: mockTask })
)

jest.mock('@bifold/credo-tsp-adapter', () => ({}))
jest.mock('../../trust-tasks/module/ownerConfirm', () => ({ confirmOwner: jest.fn() }))
jest.mock('../../trust-tasks/module/vtaAgent', () => ({
  vtaAgent: { withAgentSession: (...args: [unknown, string, any]) => mockWithSession(...args) },
}))
jest.mock('../../trust-tasks/module/VtiIdentityStore', () => ({
  GenericRecordsIdentityStore: class {
    public listPersonas = async () => [
      { did: 'did:example:me', vtaDid: 'did:example:vta', label: 'Me', vtaKeyIds: { signing: 'key-1' } },
      { did: 'did:example:no-key', vtaDid: 'did:example:vta', vtaKeyIds: {} },
    ]
  },
}))

const document = { id: 'urn:uuid:1', issuer: 'did:example:me' }
const signed = { ...document, proof: {} }
const answer = { keyId: 'key-1', signerDid: 'did:example:me', document: signed }
const sign = (aborted?: () => boolean) =>
  controlRoomPorts({} as never).signer('did:example:me')(document, 'https://room.example', aborted)

beforeEach(() => {
  jest.clearAllMocks()
  mockTask.mockResolvedValue(answer)
})

describe('signing through the VTA', () => {
  it('asks keys/sign-document for an authentication proof with the domain, under the recorded key', async () => {
    await expect(sign()).resolves.toBe(signed)
    expect(mockWithSession.mock.calls[0][1]).toBe('did:example:vta')
    expect(mockTask).toHaveBeenCalledWith('https://trusttasks.org/spec/keys/sign-document/0.1', {
      keyId: 'key-1',
      document,
      proofPurpose: 'authentication',
      domain: 'https://room.example',
    })
  })

  it.each([
    ['another key', { ...answer, keyId: 'key-2' }],
    ['another signer', { ...answer, signerDid: 'did:example:other' }],
    ['no document', { ...answer, document: undefined }],
    ['nothing', undefined],
  ])('refuses an answer with %s', async (_, wrong) => {
    mockTask.mockResolvedValue(wrong)
    await expect(sign()).rejects.toThrow('did not sign')
  })

  it('asks nothing when cancelled while the session was opening', async () => {
    await expect(sign(() => true)).rejects.toThrow('cancelled')
    expect(mockTask).not.toHaveBeenCalled()
  })

  it('offers only personas with a signing key', async () => {
    expect(await controlRoomPorts({} as never).identities()).toEqual([{ did: 'did:example:me', label: 'Me' }])
  })

  it('has one set of ports per wallet agent', () => {
    const agent = {} as never
    expect(controlRoomPorts(agent)).toBe(controlRoomPorts(agent))
    expect(controlRoomPorts(agent)).not.toBe(controlRoomPorts({} as never))
  })
})

describe('the Keychain item', () => {
  const service = CONTROL_ROOM_KEYCHAIN_SERVICE

  it('is written for this device only, readable while unlocked, and removed by its own service', async () => {
    const write = jest.spyOn(Keychain, 'setGenericPassword')
    const reset = jest.spyOn(Keychain, 'resetGenericPassword')
    const value = { refreshToken: 'rt' } as never
    await keychainControlRoomStore.write(value)
    expect(write).toHaveBeenCalledWith('control-room', JSON.stringify(value), {
      service,
      accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    })
    expect(Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY).toBeDefined()
    await keychainControlRoomStore.clear()
    expect(reset).toHaveBeenCalledWith({ service })
  })
})
