/**
 * A product that runs no control room (`controlRoomTypeAuthority: null`) has no Type URI to sign: nothing is asked of the
 * person, their VTA or the service.
 */
import { setControlRoomEnabled } from '../controlRoomFlag'
import { ControlRoomController } from '../controller'

import { MockControlRoom, mockPorts, SERVICE_DID } from './fixtures/mockService'

jest.mock('../constants', () => ({
  ...jest.requireActual('../constants'),
  CONTROL_ROOM_TYPE_AUTHORITY: null,
}))

afterEach(() => setControlRoomEnabled(false))

it.each(['pause' as const, 'resume' as const])('signs and sends no %s with no type authority', async (action) => {
  setControlRoomEnabled(true)
  const service = new MockControlRoom()
  const ports = mockPorts(service)
  const room = new ControlRoomController()
  await room.load(ports)
  await room.readCode(SERVICE_DID)
  await room.connect('why')
  await room.refresh('why')
  ports.sign.mockClear()
  ports.confirmOwner.mockClear()
  const sent = service.requests.length
  await room.request(action, 'agent-5', 'why')
  expect(ports.confirmOwner).not.toHaveBeenCalled()
  expect(ports.sign).not.toHaveBeenCalled()
  expect(service.requests).toHaveLength(sent)
  expect(room.getState().requests).toBeUndefined()
})
