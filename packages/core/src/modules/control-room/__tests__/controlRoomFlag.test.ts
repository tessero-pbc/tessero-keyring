import { isControlRoomEnabled, setControlRoomEnabled, subscribeControlRoomEnabled } from '../controlRoomFlag'
import { ControlRoomController } from '../controller'

import { MockControlRoom, mockPorts, SERVICE_DID } from './fixtures/mockService'

jest.mock('@bifold/credo-tsp-adapter', () => ({}))

afterEach(() => setControlRoomEnabled(false))

describe('the Control room Developer switch', () => {
  it('is off by default, and tells its listeners of a change without a restart', () => {
    expect(isControlRoomEnabled()).toBe(false)
    const listener = jest.fn()
    const stop = subscribeControlRoomEnabled(listener)
    setControlRoomEnabled(true)
    expect(isControlRoomEnabled()).toBe(true)
    setControlRoomEnabled(false)
    stop()
    setControlRoomEnabled(true)
    expect(listener).toHaveBeenCalledTimes(2)
  })

  it('sends the service nothing while off, as installed', async () => {
    const service = new MockControlRoom()
    const ports = mockPorts(service)
    const room = new ControlRoomController()
    await room.load(ports)
    await room.readCode(SERVICE_DID)
    await room.connect('why')
    await room.refresh('why')
    expect(ports.fetch).not.toHaveBeenCalled()
    expect(ports.confirmOwner).not.toHaveBeenCalled()
  })

  it('sends nothing once turned off again, keeps the connection, and reads again when turned on', async () => {
    const service = new MockControlRoom()
    const ports = mockPorts(service)
    const room = new ControlRoomController()
    await room.load(ports)
    setControlRoomEnabled(true)
    await room.readCode(SERVICE_DID)
    await room.connect('why')
    setControlRoomEnabled(false)
    const sent = ports.fetch.mock.calls.length
    await room.refresh('why')
    expect(ports.fetch).toHaveBeenCalledTimes(sent)
    expect(ports.store.value?.serviceDid).toBe(SERVICE_DID)

    setControlRoomEnabled(true)
    await room.refresh('why')
    expect(room.getState().status?.agents).toHaveLength(4)
    expect(ports.confirmOwner).toHaveBeenCalledTimes(1)
  })
})
