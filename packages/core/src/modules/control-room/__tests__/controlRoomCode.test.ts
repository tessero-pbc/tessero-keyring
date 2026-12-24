import { newThrowawayKey } from '../../trust-tasks/module/oobSignIn'
import { getAgents, refreshSession } from '../client'
import { parseControlRoomCode, resolveControlRoom } from '../code'

import { MockControlRoom, ORIGIN, SERVICE_DID } from './fixtures/mockService'

jest.mock('@bifold/credo-tsp-adapter', () => ({}))

describe("the service's code", () => {
  it('is a did:web, fetched over HTTPS from the host it names', () => {
    expect(parseControlRoomCode(` ${SERVICE_DID}\n`)?.url).toBe(`${ORIGIN}/.well-known/did.json`)
    expect(parseControlRoomCode('did:web:example.org:rooms:one')?.url).toBe('https://example.org/rooms/one/did.json')
  })

  it('takes plain http only for localhost', () => {
    expect(parseControlRoomCode('did:web:localhost%3A8787')?.origin).toBe('http://localhost:8787')
    expect(parseControlRoomCode('did:web:localhost.example.org')?.origin).toBe('https://localhost.example.org')
  })

  it('takes localhost over https outside a development build', () => {
    const dev = (global as any).__DEV__
    ;(global as any).__DEV__ = false
    try {
      expect(parseControlRoomCode('did:web:localhost%3A8787')?.origin).toBe('https://localhost:8787')
      expect(parseControlRoomCode('did:web:127.0.0.1')?.origin).toBe('https://127.0.0.1')
    } finally {
      ;(global as any).__DEV__ = dev
    }
  })

  it.each([
    '',
    'https://control.example.org',
    'did:key:z6Mk',
    'did:web:',
    'did:web:user%40evil.example',
    'did:web:evil.example%2Fpath',
    'did:web:control.example.org#key',
    'did:web:control.example.org:..:x',
  ])('refuses %j', (code) => expect(parseControlRoomCode(code)).toBeUndefined())

  it('gives the origin the document proves and its endpoint', async () => {
    const service = new MockControlRoom()
    expect(await resolveControlRoom(SERVICE_DID, service.fetch)).toEqual({
      serviceDid: SERVICE_DID,
      origin: ORIGIN,
      endpoint: `${ORIGIN}/api/v1`,
    })
  })

  const endpoint = (url: string) => [{ type: 'TrustTaskHTTPS', serviceEndpoint: url }]
  it.each([
    ['does not match the DID', { id: 'did:web:other.example', service: endpoint(`${ORIGIN}/t`) }],
    ['lists no endpoint', { id: SERVICE_DID, service: [] }],
    ['has no services', { id: SERVICE_DID }],
    ['lists a plain http endpoint', { id: SERVICE_DID, service: endpoint('http://control.example.org/t') }],
    ['lists an endpoint on another host', { id: SERVICE_DID, service: endpoint('https://evil.example/t') }],
    ['hides the host behind userinfo', { id: SERVICE_DID, service: endpoint(`${ORIGIN}@evil.example/t`) }],
  ])('cannot be verified when the document %s', async (_, document) => {
    const service = new MockControlRoom()
    service.didDocument = document
    expect(await resolveControlRoom(SERVICE_DID, service.fetch)).toBeUndefined()
  })

  it('cannot be verified when the document cannot be fetched, or comes from another host', async () => {
    const service = new MockControlRoom()
    service.down = true
    expect(await resolveControlRoom(SERVICE_DID, service.fetch)).toBeUndefined()
    const redirected = async () =>
      ({ ok: true, url: 'https://evil.example/did.json', json: async () => service.didDocument }) as unknown as Response
    expect(await resolveControlRoom(SERVICE_DID, redirected)).toBeUndefined()
  })
})

describe('redirects', () => {
  const answering = (url: string, body: unknown) => async () =>
    ({ ok: true, status: 200, url, json: async () => body }) as unknown as Response
  const asked = `${ORIGIN}/.well-known/did.json`
  const service = { serviceDid: SERVICE_DID, origin: ORIGIN, endpoint: `${ORIGIN}/api/v1` }

  it.each(['', 'https://evil.example/.well-known/did.json', `${ORIGIN}/elsewhere.json`])(
    'refuses an answer that says it is from %j',
    async (url) => {
      const document = new MockControlRoom().didDocument
      expect(await resolveControlRoom(SERVICE_DID, answering(url, document))).toBeUndefined()
      expect(await resolveControlRoom(SERVICE_DID, answering(asked, document))).toBeDefined()
      const deps = { fetch: answering(url, { agents: [] }), now: Date.now }
      await expect(getAgents(deps, service, 'token')).rejects.toMatchObject({ kind: 'unreachable' })
      await expect(refreshSession(deps, service, 'did:example:me', newThrowawayKey(), 'rt')).rejects.toMatchObject({
        kind: 'unreachable',
      })
    }
  )
})
