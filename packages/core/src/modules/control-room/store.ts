/**
 * The stored connection, in the Keychain: the refresh token and `K_k`, on this device only.
 *
 * @module control-room/store
 */
import * as Keychain from 'react-native-keychain'

import type { ControlRoomStore, StoredControlRoom } from './controller'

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
  async clear() {
    await Keychain.resetGenericPassword({ service: CONTROL_ROOM_KEYCHAIN_SERVICE })
  },
}
