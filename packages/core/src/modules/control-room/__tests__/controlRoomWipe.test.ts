import * as Keychain from 'react-native-keychain'

import { wipeThisPhone } from '../../../utils/wipePhone'
import { setControlRoomEnabled } from '../controlRoomFlag'
import { controlRoom } from '../controller'
import { CONTROL_ROOM_KEYCHAIN_SERVICE } from '../store'

import { MockControlRoom, mockPorts, SERVICE_DID } from './fixtures/mockService'

jest.mock('@bifold/credo-tsp-adapter', () => ({}))
jest.mock('@bifold/react-native-attestation', () => ({ deleteHardwareSigningKey: jest.fn() }))
jest.mock('../../trust-tasks/module/walletMailbox', () => ({ closeWalletMailbox: jest.fn() }))
jest.mock('../../trust-tasks/module/uvKey', () => ({ resetUvKey: jest.fn() }))
jest.mock('../../../services/keychain', () => ({ wipeAllWalletSecrets: jest.fn() }))
jest.mock('../../chat/history', () => ({ chatMediaRoot: () => '/none' }))

afterEach(() => setControlRoomEnabled(false))

it('a wipe of the wallet forgets the control room, in memory and in the Keychain', async () => {
  setControlRoomEnabled(true)
  await controlRoom.load(mockPorts(new MockControlRoom()))
  await controlRoom.readCode(SERVICE_DID)
  await controlRoom.connect('why')
  expect(controlRoom.getState().connection).toBeDefined()
  const reset = jest.spyOn(Keychain, 'resetGenericPassword')
  const agent = { modules: { askar: { isStoreOpen: false, deleteStore: jest.fn() } } }

  await wipeThisPhone(agent as never)

  expect(reset).toHaveBeenCalledWith({ service: CONTROL_ROOM_KEYCHAIN_SERVICE })
  expect(controlRoom.getState().connection).toBeUndefined()
})
