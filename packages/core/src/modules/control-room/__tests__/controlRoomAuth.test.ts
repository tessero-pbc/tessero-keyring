import { SIGN_TIMEOUT_MS, WATCH_HEADER } from '../client'
import { setControlRoomEnabled } from '../controlRoomFlag'
import { ControlRoomController, LOAD_RETRY_MS } from '../controller'

import { MockControlRoom, mockPorts, ORIGIN, PERSONA, SERVICE_DID, signAsPersona } from './fixtures/mockService'

jest.mock('@bifold/credo-tsp-adapter', () => ({}))

beforeEach(() => setControlRoomEnabled(true))
afterEach(() => {
  setControlRoomEnabled(false)
  jest.useRealTimers()
})

async function setUp(service = new MockControlRoom()) {
  const ports = mockPorts(service)
  const room = new ControlRoomController()
  await room.load(ports)
  await room.readCode(SERVICE_DID)
  return { service, ports, room }
}

async function connected() {
  const set = await setUp()
  await set.room.connect('why')
  await set.room.refresh('why')
  return set
}

describe('signing in to read', () => {
  it('steps up, then has the VTA sign a document naming the service as recipient and proof domain', async () => {
    const { service, ports, room } = await setUp()
    await room.connect('why')
    expect(ports.confirmOwner.mock.invocationCallOrder[0]).toBeLessThan(ports.sign.mock.invocationCallOrder[0])
    const [document] = service.posted('authenticate')
    expect(document).toMatchObject({ issuer: PERSONA, recipient: SERVICE_DID, proof: { domain: ORIGIN } })
    expect(document.payload.sessionKey).toMatch(/^did:key:z6Mk/)
    expect(document.proof.proofPurpose).toBe('authentication')
    expect(ports.store.value).toMatchObject({ serviceDid: SERVICE_DID, origin: ORIGIN, personaDid: PERSONA })
  })

  it('refuses an answer that is not from the service it asked', async () => {
    const service = new MockControlRoom()
    const honest = service.fetch
    service.fetch = async (url, init) => {
      const response = await honest(url, init)
      if (!url.endsWith('/trust-tasks')) return response
      const body = { ...(await response.json()), issuer: 'did:web:another.example' }
      return { ok: true, status: 200, url, json: async () => body } as unknown as Response
    }
    const { ports, room } = await setUp(service)
    await room.connect('why')
    expect(ports.sign).not.toHaveBeenCalled()
    expect(room.getState()).toMatchObject({ step: 'confirm', notice: 'unreachable' })
    expect(ports.store.value).toBeUndefined()
  })

  it.each([
    ['refuses', async () => Promise.reject(new Error('keys/sign-document:issuerMismatch'))],
    ['returns no proof', async (document: any) => document],
    ['leaves the domain out', async (document: any) => signAsPersona(document, undefined as never)],
    [
      'changes the document',
      async (document: any, domain: string) => signAsPersona({ ...document, issuedAt: '2000-01-01T00:00:00Z' }, domain),
    ],
  ])('stores and sends nothing more when the VTA %s', async (_, sign) => {
    const { service, ports, room } = await setUp()
    ports.sign.mockImplementation(sign as never)
    await room.connect('why')
    expect(room.getState()).toMatchObject({ step: 'confirm', notice: 'notSigned' })
    expect(service.posted('authenticate')).toHaveLength(0)
    expect(ports.store.value).toBeUndefined()
  })

  it('a cancelled step-up sends nothing and stays on the confirmation', async () => {
    const { service, ports, room } = await setUp()
    ports.confirmOwner.mockResolvedValueOnce({ ok: false, reason: 'cancelled' })
    await room.connect('why')
    expect(room.getState()).toMatchObject({ step: 'confirm', notice: 'cancelled' })
    expect(service.requests).toHaveLength(1) // the DID document only
    expect(ports.store.value).toBeUndefined()
  })

  // Step 7.2: only a DID a maintainer has signed onto the roster (`crctl roster set-did`) opens a session. One that is
  // merely pending is refused as one on no entry is.
  it('refuses a DID that is only pending, and connects once a maintainer has set it', async () => {
    const service = new MockControlRoom()
    service.roster.clear()
    const { ports, room } = await setUp(service)
    await room.connect('why')
    expect(room.getState().step).toBe('notOnRoster')
    expect(ports.store.value).toBeUndefined()

    service.roster.add(PERSONA)
    room.cancelConnect()
    await room.readCode(SERVICE_DID)
    await room.connect('why')
    expect(ports.store.value?.personaDid).toBe(PERSONA)
  })

  it('says so when the DID is on no roster entry', async () => {
    const service = new MockControlRoom()
    service.roster.clear()
    const { ports, room } = await setUp(service)
    await room.connect('why')
    expect(room.getState()).toMatchObject({ step: 'notOnRoster', refusedDid: PERSONA })
    expect(ports.store.value).toBeUndefined()
  })
})

describe('the session', () => {
  it('renews silently with a proof by the session key', async () => {
    const { service, ports, room } = await connected()
    service.expireAccessTokens()
    await room.refresh('why')
    const refreshes = service.posted('refresh')
    expect(refreshes).toHaveLength(1)
    expect(refreshes[0].proof.verificationMethod).toContain(service.posted('authenticate')[0].payload.sessionKey)
    expect(ports.confirmOwner).toHaveBeenCalledTimes(1)
    expect(room.getState().unreachable).toBe(false)
  })

  it('renews before the access token runs out', async () => {
    const { service, room } = await connected()
    jest.useFakeTimers({ now: Date.now() + 60 * 60 * 1000 })
    await room.refresh('why')
    expect(service.posted('refresh')).toHaveLength(1)
  })

  it('after a restart reads again from what is stored, with no scan and no step-up', async () => {
    const { service, ports } = await connected()
    const again = new ControlRoomController()
    await again.load(ports)
    expect(again.getState().connection).toEqual({ origin: ORIGIN, teamName: 'Example team', agentCount: 4 })
    await again.refresh('why')
    expect(again.getState().status?.agents).toHaveLength(4)
    expect(ports.confirmOwner).toHaveBeenCalledTimes(1)
    expect(service.posted('authenticate')).toHaveLength(1)
  })

  it('signs in again with no scan once the session has ended (idle, or its 7 days)', async () => {
    const { service, ports, room } = await connected()
    service.endSessions()
    await room.refresh('why')
    expect(service.posted('authenticate')).toHaveLength(2)
    expect(ports.confirmOwner).toHaveBeenCalledTimes(2)
    expect(room.getState()).toMatchObject({ step: 'start', unreachable: false })
  })

  it('does not ask again on every poll after the person turns the sign-in down, until "Try again"', async () => {
    const { service, ports, room } = await connected()
    service.endSessions()
    ports.confirmOwner.mockResolvedValueOnce({ ok: false, reason: 'cancelled' })
    await room.refresh('why')
    await room.refresh('why')
    expect(ports.confirmOwner).toHaveBeenCalledTimes(2)
    expect(room.getState().unreachable).toBe(true)
    expect(room.getState().status?.agents).toHaveLength(4)
    await room.refresh('why', true)
    expect(room.getState().unreachable).toBe(false)
  })

  it('keeps the last status, with its time, while the service does not answer', async () => {
    const { service, room } = await connected()
    const at = room.getState().status?.at
    service.down = true
    await room.refresh('why')
    expect(room.getState().unreachable).toBe(true)
    expect(room.getState().status?.at).toBe(at)
  })

  it('forgets a connection whose identity is no longer on the phone', async () => {
    const { ports } = await connected()
    ports.identities.mockResolvedValue([])
    const again = new ControlRoomController()
    await again.load(ports)
    expect(again.getState().connection).toBeUndefined()
  })
})

describe('a failed re-sign-in', () => {
  it.each([
    [
      'the VTA will not sign',
      (set: Awaited<ReturnType<typeof connected>>) => set.ports.sign.mockRejectedValue(new Error('no')),
    ],
    [
      'the service refuses the signature',
      (set: Awaited<ReturnType<typeof connected>>) =>
        set.ports.sign.mockImplementation(async (document, domain) => ({
          ...signAsPersona(document, domain),
          proof: { ...(signAsPersona(document, domain).proof as object), proofValue: 'z1111' },
        })),
    ],
    [
      'the step-up itself fails',
      (set: Awaited<ReturnType<typeof connected>>) => set.ports.confirmOwner.mockRejectedValue(new Error('no')),
    ],
  ])('stops until "Try again" when %s', async (_, break_) => {
    const set = await connected()
    set.service.endSessions()
    break_(set)
    await set.room.refresh('why')
    const asked = set.ports.confirmOwner.mock.calls.length
    const sent = set.service.requests.length
    await set.room.refresh('why')
    await set.room.refresh('why')
    expect(set.ports.confirmOwner).toHaveBeenCalledTimes(asked)
    expect(set.service.requests).toHaveLength(sent)
    expect(set.room.getState().unreachable).toBe(true)
    await set.room.refresh('why', true)
    expect(set.ports.confirmOwner).toHaveBeenCalledTimes(asked + 1)
  })
})

describe('a read refused straight after a sign-in', () => {
  it.each([
    ['the app holds no session', true],
    ['the held session is refused', false],
  ])('asks once, then stops until "Try again", when %s', async (_, restarted) => {
    const { service, ports, room: first } = await connected()
    let room = first
    if (restarted) {
      room = new ControlRoomController()
      await room.load(ports)
    }
    service.endSessions()
    // Every sign-in is good, and the session it gives is gone by the time it reads.
    ports.fetch.mockImplementation(async (url, init) => {
      if (url.endsWith('/agents')) service.endSessions()
      return service.fetch(url, init)
    })
    for (let poll = 0; poll < 5; poll++) await room.refresh('why')
    expect(ports.confirmOwner).toHaveBeenCalledTimes(2)
    expect(service.posted('authenticate')).toHaveLength(2)
    expect(room.getState().unreachable).toBe(true)
    await room.refresh('why', true)
    expect(ports.confirmOwner).toHaveBeenCalledTimes(3)
  })
})

describe('stopping', () => {
  /** A promise the test lets go of when it likes. */
  function held<T>() {
    let release!: (value: T) => void
    const promise = new Promise<T>((resolve) => (release = resolve))
    return { promise, release }
  }
  const until = async (done: () => boolean) => {
    while (!done()) await new Promise((resolve) => setImmediate(resolve))
  }

  it('Cancel before the signature is asked for signs nothing', async () => {
    const { service, ports, room } = await setUp()
    const gate = held<void>()
    const honest = service.fetch
    ports.fetch.mockImplementation(async (url, init) => {
      const response = await honest(url, init)
      await gate.promise
      return response
    })
    const connecting = room.connect('why')
    await until(() => service.posted('challenge').length === 1)
    room.cancelConnect()
    gate.release()
    await connecting
    expect(ports.sign).not.toHaveBeenCalled()
    expect(service.posted('authenticate')).toHaveLength(0)
    expect(ports.store.value).toBeUndefined()
  })

  it('Cancel while signing sends no signature', async () => {
    const { service, ports, room } = await setUp()
    const gate = held<void>()
    ports.sign.mockImplementation(async (document, domain) => {
      await gate.promise
      return signAsPersona(document, domain)
    })
    const connecting = room.connect('why')
    await until(() => ports.sign.mock.calls.length === 1)
    room.cancelConnect()
    gate.release()
    await connecting
    expect(service.posted('authenticate')).toHaveLength(0)
    expect(ports.store.value).toBeUndefined()
    expect(room.getState().step).toBe('start')
  })

  it('a connected controller sends and signs nothing once switched off', async () => {
    const { service, ports, room } = await connected()
    service.endSessions()
    setControlRoomEnabled(false)
    const sent = service.requests.length
    await room.refresh('why')
    await room.refresh('why', true)
    await room.readCode(SERVICE_DID)
    await room.connect('why')
    expect(service.requests).toHaveLength(sent)
    expect(ports.sign).toHaveBeenCalledTimes(1)
  })

  it('Disconnect clears the Keychain and the state, and a read in flight writes nothing back', async () => {
    const { service, ports, room } = await connected()
    service.expireAccessTokens()
    const gate = held<void>()
    const honest = service.fetch
    ports.fetch.mockImplementation(async (url, init) => {
      const response = await honest(url, init)
      if (url.endsWith('/trust-tasks')) await gate.promise
      return response
    })
    const reading = room.refresh('why')
    await until(() => service.posted('refresh').length === 1)
    await room.disconnect()
    gate.release()
    await reading
    expect(ports.store.value).toBeUndefined()
    expect(room.getState()).toEqual({
      loaded: true,
      step: 'start',
      unreachable: false,
      refreshing: false,
    })
    const sent = service.requests.length
    await room.refresh('why', true)
    expect(service.requests).toHaveLength(sent)
  })

  it('a Keychain that will not clear leaves the connection shown', async () => {
    const { ports, room } = await connected()
    ports.store.clear = async () => Promise.reject(new Error('keychain'))
    await expect(room.disconnect()).rejects.toThrow('keychain')
    expect(room.getState().connection).toBeDefined()
  })

  it('reads again for another wallet, and drops a connection that wallet has no identity for', async () => {
    const { service, ports, room } = await connected()
    const other = mockPorts(service, ports.store)
    other.identities.mockResolvedValue([])
    await room.load(other)
    expect(room.getState().connection).toBeUndefined()
    expect(room.getState().status).toBeUndefined()
    const sent = service.requests.length
    await room.refresh('why', true)
    expect(service.requests).toHaveLength(sent)
  })
})

describe('what counts as use (the service ends a session after 12 idle hours)', () => {
  /** The paths asked since `from`, each with whether it was marked as nobody's. */
  const asked = (ports: ReturnType<typeof mockPorts>, from: number) =>
    ports.fetch.mock.calls.slice(from).map(([url, init]) => {
      const headers = (init?.headers ?? {}) as Record<string, string>
      return [url.slice(url.indexOf('/api/v1/') + 7), headers[WATCH_HEADER] === '1']
    })

  it('marks the poll, its renewal and its role; not a pull, an opening or a screen’s own read', async () => {
    const { service, ports, room } = await connected()
    let from = ports.fetch.mock.calls.length
    service.expireAccessTokens()
    await room.poll('why')
    expect(asked(ports, from)).toEqual([
      ['/agents', true],
      ['/trust-tasks', true],
      ['/agents', true],
    ])

    for (const read of [() => room.refresh('why', true), () => room.shown('why'), () => room.access('why')]) {
      service.expireAccessTokens()
      from = ports.fetch.mock.calls.length
      await read()
      expect(asked(ports, from).filter(([, watched]) => watched)).toEqual([])
      expect(asked(ports, from).map(([path]) => path)).toContain('/trust-tasks')
    }
  })

  it('does not mark anything a button sends', async () => {
    const { ports, room } = await connected()
    for (const action of ['pause', 'resume'] as const) {
      const id = action === 'pause' ? 'agent-5' : 'agent-9'
      const from = ports.fetch.mock.calls.length
      await room.request(action, id, 'why')
      expect(asked(ports, from).map(([path]) => path)).toContain('/requests')
      expect(asked(ports, from).filter(([, watched]) => watched)).toEqual([])
    }
  })

  it('counts a Pause or a Resume as use, with one unmarked read once it is received', async () => {
    const { ports, room } = await connected()
    for (const action of ['pause', 'resume'] as const) {
      const id = action === 'pause' ? 'agent-5' : 'agent-9'
      const from = ports.fetch.mock.calls.length
      await room.request(action, id, 'why')
      expect(room.getState().requests?.[id]?.stage).not.toBe('failed')
      expect(asked(ports, from).filter(([path]) => path === '/agents')).toEqual([['/agents', false]])
    }
  })

  it('marks the role a poll reads', async () => {
    const { ports, room } = await setUp()
    await room.connect('why')
    const from = ports.fetch.mock.calls.length
    await room.poll('why')
    expect(asked(ports, from)).toEqual([
      ['/agents', true],
      ['/me', true],
    ])
  })

  it('reads again for a person who asks while a poll is in flight', async () => {
    const { ports, room } = await connected()
    const from = ports.fetch.mock.calls.length
    const polled = room.poll('why')
    const pulled = room.refresh('why', true)
    // one more waits with the pull, and a poll meanwhile adds nothing
    expect(room.shown('why')).toBe(pulled)
    expect(room.poll('why')).toBe(pulled)
    await Promise.all([polled, pulled])
    expect(asked(ports, from).filter(([path]) => path === '/agents')).toEqual([
      ['/agents', true],
      ['/agents', false],
    ])
    expect(room.getState().refreshing).toBe(false)
  })

  it('does not read again for one who disconnects while the poll is in flight', async () => {
    const { ports, room } = await connected()
    const polled = room.poll('why')
    const pulled = room.refresh('why', true)
    await room.disconnect()
    const from = ports.fetch.mock.calls.length
    await Promise.all([polled, pulled])
    expect(ports.fetch.mock.calls).toHaveLength(from)
    expect(room.getState().connection).toBeUndefined()
  })

  it('does not count a screen the app went back to by itself, once', async () => {
    const { ports, room } = await connected()
    let from = ports.fetch.mock.calls.length
    room.leftByItself()
    await room.shown('why')
    expect(asked(ports, from)).toEqual([['/agents', true]])
    from = ports.fetch.mock.calls.length
    await room.shown('why')
    expect(asked(ports, from)).toEqual([['/agents', false]])
  })

  it('a poll that finds the session ended asks once, then says it cannot read until "Try again"', async () => {
    const { service, ports, room } = await connected()
    service.endSessions()
    ports.confirmOwner.mockResolvedValue({ ok: false, reason: 'cancelled' })
    const from = ports.confirmOwner.mock.calls.length
    await room.poll('why')
    expect(ports.confirmOwner.mock.calls).toHaveLength(from + 1)
    expect(room.getState()).toMatchObject({ unreachable: true, refreshing: false, step: 'start' })
    expect(room.getState().status?.agents).toHaveLength(4)

    const requests = ports.fetch.mock.calls.length
    await room.poll('why')
    await room.shown('why')
    expect(ports.fetch.mock.calls).toHaveLength(requests)
    expect(ports.confirmOwner.mock.calls).toHaveLength(from + 1)

    ports.confirmOwner.mockResolvedValue({ ok: true })
    await room.refresh('why', true)
    expect(room.getState().unreachable).toBe(false)
  })
})

describe('the phone’s clock', () => {
  const stamped = (service: MockControlRoom) => Date.parse(service.posted('authenticate')[0].issuedAt) - Date.now()

  it.each([
    ['slow', 10 * 60_000, 10 * 60_000],
    ['fast', -10 * 60_000, -10 * 60_000],
    ['a second out', 1000, 0],
    ['days out, further than it is followed', 48 * 3600_000, 0],
  ])('stamps documents by the service’s time when the phone is %s', async (_, ahead, followed) => {
    const service = new MockControlRoom()
    service.date = () => Date.now() + ahead
    const { room } = await setUp(service)
    await room.connect('why')
    expect(Math.abs(stamped(service) - followed)).toBeLessThan(2000)
  })
})

describe('Disconnect at the service', () => {
  it('ends the session with its own key, asking the VTA nothing', async () => {
    const { service, ports, room } = await connected()
    const sessionId = ports.store.value?.sessionId
    ports.sign.mockClear()
    await room.disconnect()
    await new Promise((resolve) => setImmediate(resolve))
    expect(service.revoked).toEqual([sessionId])
    expect(ports.sign).not.toHaveBeenCalled()
  })

  it('does not wait for a service that does not answer', async () => {
    const { service, ports, room } = await connected()
    service.down = true
    await room.disconnect()
    expect(ports.store.value).toBeUndefined()
  })
})

describe('a wallet that does not list its identities at once', () => {
  it('is asked again, not shown as not connected', async () => {
    const { ports } = await connected()
    jest.useFakeTimers()
    ports.identities.mockRejectedValueOnce(new Error('not yet'))
    const again = new ControlRoomController()
    await again.load(ports)
    expect(again.getState().loaded).toBe(false)
    await jest.advanceTimersByTimeAsync(LOAD_RETRY_MS)
    expect(again.getState().connection).toBeDefined()
  })

  it('clears the connection of another wallet', async () => {
    const { ports } = await connected()
    ports.identities.mockResolvedValue([])
    await new ControlRoomController().load(ports)
    await new Promise((resolve) => setImmediate(resolve))
    expect(ports.store.value).toBeUndefined()
  })
})

describe('a session the service gives', () => {
  it.each([[undefined], ['soon'], [0]])('is taken to last an hour when its life is %p', async (expiresIn) => {
    const service = new MockControlRoom()
    const honest = service.fetch
    service.fetch = async (url, init) => {
      const response = await honest(url, init)
      if (!url.endsWith('/trust-tasks')) return response
      const body = await response.json()
      if (body.payload.tokens) body.payload.tokens.expiresIn = expiresIn
      return { ok: response.ok, status: response.status, url, json: async () => body } as unknown as Response
    }
    const { room } = await setUp(service)
    await room.connect('why')
    await room.refresh('why')
    await room.refresh('why')
    expect(service.posted('refresh')).toHaveLength(0)
  })

  it('does not stay "Connecting" for a VTA that never signs', async () => {
    const { ports, room } = await setUp()
    jest.useFakeTimers()
    ports.sign.mockImplementation(() => new Promise(() => undefined))
    const connecting = room.connect('why')
    await jest.advanceTimersByTimeAsync(SIGN_TIMEOUT_MS)
    await connecting
    expect(room.getState()).toMatchObject({ step: 'confirm', notice: 'notSigned' })
  })
})
