/**
 * The control room client against the service's own answers, and the hand-written mock against the same.
 *
 * `fixtures/serviceContract.json` is recorded by the service's test (`test/keyring-contract.test.ts` in the
 * vti-agent-control-room repository) and copied here byte for byte: ids, keys, tokens and times replaced by fixed
 * ones, so no proof in it verifies. Never edit it by hand. When the service's answers change, its test fails there;
 * record it again (`CR_RECORD=1 bun test keyring-contract`), copy the file here and make this suite pass.
 */
import { authenticate, ControlRoomError, getAgents, getRole, refreshSession } from '../client'
import { ControlRoomService, FetchLike, resolveControlRoom } from '../code'
import { setControlRoomEnabled } from '../controlRoomFlag'
import { getInvitation, getPlans, postInvitation } from '../invite/api'
import { agentRequest, getRequest, sendRequest } from '../requests'
import { newThrowawayKey } from '../../trust-tasks/module/oobSignIn'

import { MockInviteRoom } from './fixtures/mockInvites'
import { MockControlRoom, mockPorts, ORIGIN, PERSONA, SERVICE_DID, signAsPersona } from './fixtures/mockService'
import contract from './fixtures/serviceContract.json'

jest.mock('@bifold/credo-tsp-adapter', () => ({}))

type Name = keyof typeof contract
interface Exchange {
  request: { method: string; path: string; body?: any; headers?: Record<string, string> }
  status: number
  body: any
}
const recorded = (name: Name) => contract[name] as Exchange

/** The day the service's clock stood at when it was recorded. */
const RECORDED_AT = Date.parse('2030-01-02T09:00:00Z')
/** The service that was recorded. */
const serviceDid = contract.didDocument.body.id
const origin = contract.didDocument.body.service[1].serviceEndpoint
const service: ControlRoomService = { serviceDid, origin, endpoint: `${origin}/api/v1` }
/** The service the mock is. */
const mockedService: ControlRoomService = { serviceDid: SERVICE_DID, origin: ORIGIN, endpoint: `${ORIGIN}/api/v1` }

const respond = (url: string, status: number, body: unknown) =>
  ({ ok: status < 300, status, url, json: async () => body }) as unknown as Response

/**
 * A `fetch` that gives the recorded answers in turn, each at the address it was recorded at. What an answer repeats of
 * the recorded request (its id, who sent it, the session key) is replaced by what was sent now.
 */
function replay(...names: Name[]) {
  const sent: any[] = []
  const headers: Record<string, string>[] = []
  const fetch: FetchLike = async (url, init) => {
    const name = names.shift() as Name
    const exchange = recorded(name)
    expect(url).toBe(`${origin}${exchange.request.path}`)
    expect(init?.method ?? 'GET').toBe(exchange.request.method)
    const document = init?.body ? JSON.parse(String(init.body)) : undefined
    sent.push(document)
    headers.push((init?.headers ?? {}) as Record<string, string>)
    let text = JSON.stringify(exchange.body)
    const was = exchange.request.body
    for (const [then, now] of [
      [was?.id, document?.id],
      [was?.issuer, document?.issuer],
      [was?.payload?.sessionKey, document?.payload?.sessionKey],
    ])
      if (then && now) text = text.split(then).join(now)
    return respond(url, exchange.status, JSON.parse(text))
  }
  return { deps: { fetch, now: () => RECORDED_AT }, sent, headers }
}

const persona = recorded('authenticate').request.body.issuer as string
const sessionKey = newThrowawayKey()
const sign = async (document: Record<string, unknown>, domain: string) => signAsPersona(document, domain)
/** The persona the mock signs as is not the recorded one: its proof is checked by name alone. */
const signAsRecorded = async (document: Record<string, unknown>, domain: string) => {
  const signed = signAsPersona(document, domain) as any
  return { ...signed, proof: { ...signed.proof, verificationMethod: `${persona}#key-0` } }
}

beforeEach(() => setControlRoomEnabled(true))
afterEach(() => setControlRoomEnabled(false))

describe('the client reads what the service says', () => {
  it('takes the code from the service’s DID document', async () => {
    const { deps } = replay('didDocument')
    await expect(resolveControlRoom(serviceDid, deps.fetch)).resolves.toEqual(service)
  })

  it('signs in, for an hour, and renews', async () => {
    const { deps } = replay('challenge', 'authenticate', 'refresh', 'refreshSpent')
    const session = await authenticate(deps, service, persona, sessionKey, signAsRecorded, () => false)
    expect(session).toMatchObject({ accessExpiresAt: RECORDED_AT + 3600_000 })
    const again = await refreshSession(deps, service, persona, sessionKey, session.refreshToken)
    expect(again.refreshToken).not.toBe(session.refreshToken)
    await expect(refreshSession(deps, service, persona, sessionKey, session.refreshToken)).rejects.toMatchObject({
      kind: 'sessionEnded',
    })
  })

  it('reads a renewal after 12 idle hours as the session having ended', async () => {
    const { deps } = replay('refreshIdle')
    await expect(refreshSession(deps, service, persona, sessionKey, 'refresh-token', true)).rejects.toMatchObject({
      kind: 'sessionEnded',
    })
  })

  it('reads a DID on no roster as that', async () => {
    const { deps } = replay('challengeStranger', 'notOnRoster')
    const stranger = recorded('notOnRoster').request.body.issuer as string
    const signing = async (document: Record<string, unknown>, domain: string) => {
      const signed = signAsPersona(document, domain) as any
      return { ...signed, proof: { ...signed.proof, verificationMethod: `${stranger}#key-0` } }
    }
    await expect(authenticate(deps, service, stranger, sessionKey, signing, () => false)).rejects.toMatchObject({
      kind: 'notOnRoster',
    })
  })

  it('lists the agents, their words and which can be resumed', async () => {
    const { deps } = replay('agents', 'agentsPaused', 'me', 'agentsSignedOut')
    const status = await getAgents(deps, service, 'token')
    expect(status).toMatchObject({ teamName: 'Example team', viewer: 'Ana' })
    expect(status.agents.map((a) => [a.id, a.word])).toEqual([
      ['run-1', 'Working'],
      ['run-2', 'Waiting for you'],
      ['run-3', 'Working'],
    ])
    expect(status.agents.every((a) => a.agentDid && a.lastPush && a.phase)).toBe(true)
    // the question of the waiting agent's step, with none of its words
    const [question] = status.questions
    expect(question).toMatchObject({ planName: 't', stepId: '7.2', developer: 'Ana', maintainerOnly: true })
    expect(status.agents.map((a) => a.question)).toEqual([undefined, question.ref, undefined])
    const paused = await getAgents(deps, service, 'token')
    expect(paused.agents[0]).toMatchObject({ word: 'Paused', phase: 'paused', resumable: true })
    await expect(getRole(deps, service, 'token')).resolves.toBe('maintainer')
    await expect(getAgents(deps, service, 'token')).rejects.toBeInstanceOf(ControlRoomError)
  })

  it.each([
    ['pauseReceived', { kind: 'received' }],
    ['refusedNoSuchRun', { kind: 'received' }],
    ['refusedUsed', { kind: 'refused', code: 'idConflict', message: 'this request has been used' }],
    [
      'refusedNotAllowed',
      { kind: 'refused', code: 'permissionDenied', message: 'Not allowed: a developer may resume only own agents.' },
    ],
    ['refusedExpired', { kind: 'expired' }],
  ] as const)('reads the answer to a request: %s', async (name, outcome) => {
    const { deps } = replay(name)
    // the recorded answer names the recorded request
    const signed = { id: recorded(name).request.body.id }
    await expect(sendRequest(deps, service, signed)).resolves.toEqual(outcome)
  })

  it.each([
    ['pauseQueued', 'pause', { kind: 'received', result: undefined }],
    [
      'pausePausing',
      'pause',
      { kind: 'received', result: { state: 'pausing', changed: true, pausedAt: '2030-01-02T09:00:00.000Z' } },
    ],
    ['resumeQueued', 'resume', { kind: 'received', result: undefined }],
    ['resumeDone', 'resume', { kind: 'received', result: { state: 'working', changed: true } }],
    ['noSuchRun', 'pause', { kind: 'refused', code: 'malformedRequest', message: 'there is no such run' }],
    ['handStarted', 'pause', { kind: 'handStarted' }],
    ['ranOut', 'pause', { kind: 'ranOut' }],
    ['requestUnknown', 'pause', undefined],
  ] as const)('reads what became of a request: %s', async (name, action, outcome) => {
    const { deps } = replay(name)
    const { path } = recorded(name).request
    const id = decodeURIComponent(path.slice(path.lastIndexOf('/') + 1))
    const run = recorded(name).body.runs?.[0].runId ?? 'run-1'
    await expect(getRequest(deps, service, 'token', id, run, action)).resolves.toEqual(outcome)
  })

  it('offers the plan’s steps and its deadline', async () => {
    const { deps } = replay('plans')
    const [plan] = await getPlans(deps, service, 'token')
    expect(plan).toMatchObject({ id: 't', name: 'Example plan', deadline: '2030-04-03' })
    expect(plan.steps.map((s) => [s.step, s.nodes])).toEqual([
      ['7.1', ['t:7.1']],
      ['7.2', ['t:7.2']],
      ['7.3', ['t:7.3']],
    ])
  })

  it('reads an invitation taken, refused, and kept', async () => {
    const { deps } = replay('invitationWithoutHcp', 'invitationWithHcp', 'invitationExpired')
    await expect(postInvitation(deps, service, 'code', {}, 'token')).resolves.toMatchObject({ hcp: undefined })
    await expect(postInvitation(deps, service, 'code', {}, 'token')).resolves.toMatchObject({ hcp: { state: 'asked' } })
    await expect(postInvitation(deps, service, 'code', {}, 'token')).resolves.toEqual({
      refusal: 'This invitation has expired.',
      code: 'expired',
    })
  })

  it.each([
    ['invitationAccepted', { withHcp: false }],
    ['invitationSigner', { withHcp: true, hcp: { state: 'asked' } }],
    ['invitationOtherMaintainer', { withHcp: true, hcp: undefined }],
  ] as const)('reads what became of one: %s', async (name, expected) => {
    const { deps } = replay(name)
    const agent = recorded(name).body.agent as string
    await expect(getInvitation(deps, service, 'token', agent)).resolves.toMatchObject({
      agent,
      plan: 't',
      nodes: ['t:7.1', 't:7.2'],
      merge: false,
      ...expected,
    })
  })

  it('reads no invitation where the service has none or says it is not theirs to read', async () => {
    const { deps } = replay('invitationUnknown', 'invitationForDeveloper')
    for (const name of ['invitationUnknown', 'invitationForDeveloper'] as const) {
      const agent = recorded(name).request.path.split('/').pop() as string
      await expect(getInvitation(deps, service, 'token', agent)).resolves.toBeUndefined()
    }
  })
})

/** The members of a value and their types, a list's entries taken together. */
function shape(value: unknown): unknown {
  if (value === null) return 'null'
  if (Array.isArray(value)) {
    const items = value.map(shape)
    if (items.every((i) => typeof i !== 'object')) return [...new Set(items)]
    return [Object.assign({}, ...(items as object[]))]
  }
  if (typeof value === 'object')
    return Object.fromEntries(Object.entries(value as object).map(([k, v]) => [k, shape(v)]))
  return typeof value
}

/** Every member `mock` sends, the service sends too, as the same kind of thing. */
function expectWithin(mock: unknown, real: unknown, at = 'answer') {
  // a member that may be empty
  if (mock === 'null' || real === 'null') return
  if (Array.isArray(mock)) {
    expect([at, Array.isArray(real)]).toEqual([at, true])
    if (typeof mock[0] === 'object') expectWithin(mock[0], (real as unknown[])[0], `${at}[]`)
  } else if (typeof mock === 'object') {
    for (const [key, value] of Object.entries(mock as object)) {
      expect([`${at}.${key}`, key in (real as object)]).toEqual([`${at}.${key}`, true])
      expectWithin(value, (real as Record<string, unknown>)[key], `${at}.${key}`)
    }
  } else expect([at, mock]).toEqual([at, real])
}

describe('the hand-written service answers as the recorded one does', () => {
  /** The mock, connected, and every answer it gave by the address asked. */
  async function mocked(mock: MockControlRoom = new MockInviteRoom()) {
    const answers: { url: string; status: number; body: any }[] = []
    const base = mock.fetch
    mock.fetch = async (url, init) => {
      const response = await base(url, init)
      answers.push({ url, status: response.status, body: await response.json() })
      return response
    }
    const ports = mockPorts(mock)
    const deps = { fetch: mock.fetch, now: () => Date.now() }
    const key = newThrowawayKey()
    const session = await authenticate(deps, mockedService, PERSONA, key, sign, () => false)
    const last = () => answers[answers.length - 1]
    return { mock, ports, deps, key, session, answers, last }
  }

  const same = (answer: { status: number; body: unknown }, name: Name) => {
    expect(answer.status).toBe(recorded(name).status)
    expect(shape(answer.body)).toEqual(shape(recorded(name).body))
  }

  it('to the sign-in, the renewal and their refusals', async () => {
    const { mock, deps, key, session, answers, last } = await mocked()
    same(answers[0], 'challenge')
    same(answers[1], 'authenticate')
    expect(answers[1].body.payload.tokens.expiresIn).toBe(recorded('authenticate').body.payload.tokens.expiresIn)
    await refreshSession(deps, mockedService, PERSONA, key, session.refreshToken)
    same(last(), 'refresh')
    await refreshSession(deps, mockedService, PERSONA, key, session.refreshToken).catch(() => undefined)
    same(last(), 'refreshSpent')
    mock.roster.clear()
    await authenticate(deps, mockedService, PERSONA, key, sign, () => false).catch(() => undefined)
    same(last(), 'notOnRoster')
  })

  it('to what is read', async () => {
    const { deps, session, last } = await mocked()
    await getAgents(deps, mockedService, session.accessToken)
    // the mock has a paused agent from the start
    same(last(), 'agentsPaused')
    await getRole(deps, mockedService, session.accessToken)
    same(last(), 'me')
    await getAgents(deps, mockedService, 'nonsense').catch(() => undefined)
    same(last(), 'agentsSignedOut')
  })

  it('to a request, at each step of it', async () => {
    const { mock, deps, session, last } = await mocked()
    const send = async () => {
      const document = agentRequest('pause', 'agent-5', PERSONA, mockedService, Date.now())
      await sendRequest(deps, mockedService, signAsPersona(document, ORIGIN))
      return document.id as string
    }
    const ask = (id: string) => getRequest(deps, mockedService, session.accessToken, id, 'agent-5', 'pause')
    const id = await send()
    same(last(), 'pauseReceived')
    await ask(id)
    same(last(), 'pauseQueued')
    mock.runnerResult = { state: 'pausing', changed: true, pausedAt: new Date().toISOString() }
    await ask(id)
    // the service passes on when the pause was made
    same(last(), 'pausePausing')
    await ask('urn:uuid:none')
    same(last(), 'requestUnknown')
    mock.refusal = { code: 'permissionDenied', message: 'Not allowed.' }
    await send()
    same(last(), 'refusedNotAllowed')
  })

  it('to the invite flow', async () => {
    const mock = new MockInviteRoom()
    const { deps, session, last } = await mocked(mock)
    await getPlans(deps, mockedService, session.accessToken)
    // the mock sends only what the phone reads
    expectWithin(shape(last().body), shape(recorded('plans').body))
    const code = async () => {
      // any credential: what is compared is the answer to one the mock takes
      await postInvitation(deps, mockedService, 'not the code', {}, session.accessToken)
      return last()
    }
    mock.inviteRefusal = 'This invitation has expired.'
    mock.inviteRefusalCode = 'expired'
    same(await code(), 'invitationExpired')
  })

  it('to an invitation taken, with and without HCP', () => {
    const { grant } = new MockInviteRoom()
    expect(shape({ digest: 'd', agent: 'a', hcp: grant })).toEqual(shape(recorded('invitationWithHcp').body))
    expect(shape({ digest: 'd', agent: 'a' })).toEqual(shape(recorded('invitationWithoutHcp').body))
  })
})

describe('the client sends what the service was asked', () => {
  it('marks a poll, and its renewal, with the header the service reads, and nothing else', async () => {
    const mark = recorded('agentsWatching').request.headers as Record<string, string>
    expect(Object.keys(mark)).toHaveLength(1)
    expect(recorded('refreshWatching').request.headers).toEqual(mark)
    const [name] = Object.keys(mark)

    const polled = replay('refreshWatching', 'agentsWatching')
    await refreshSession(polled.deps, service, persona, sessionKey, 'refresh-token', true)
    await getAgents(polled.deps, service, 'token', true)
    for (const headers of polled.headers) expect(headers).toMatchObject(mark)

    const asked = replay('challenge', 'authenticate', 'refresh', 'agents', 'me')
    const session = await authenticate(asked.deps, service, persona, sessionKey, signAsRecorded, () => false)
    await refreshSession(asked.deps, service, persona, sessionKey, session.refreshToken)
    await getAgents(asked.deps, service, 'token')
    await getRole(asked.deps, service, 'token')
    expect(asked.headers).toHaveLength(5)
    for (const headers of asked.headers) expect(headers).not.toHaveProperty(name)
  })

  const members = (document: Record<string, unknown>) => {
    const { proof: _, ...rest } = document
    return shape(rest)
  }

  it('in its sign-in and its requests', async () => {
    const { deps, sent } = replay('challenge', 'authenticate', 'refresh')
    const session = await authenticate(deps, service, persona, sessionKey, signAsRecorded, () => false)
    await refreshSession(deps, service, persona, sessionKey, session.refreshToken)
    for (const [i, name] of (['challenge', 'authenticate', 'refresh'] as const).entries()) {
      expect(sent[i].type).toBe(recorded(name).request.body.type)
      expect(members(sent[i])).toEqual(members(recorded(name).request.body))
    }
    for (const [action, name] of [
      ['pause', 'pauseReceived'],
      ['resume', 'resumeReceived'],
    ] as const) {
      const document = agentRequest(action, 'run-1', persona, service, RECORDED_AT)
      expect(members(document)).toEqual(members(recorded(name).request.body))
      // the authority is the brand's, the task is the service's
      const task = (type: string) => type.replace(/^https:\/\/[^/]+/, '')
      expect(task(document.type as string)).toBe(task(recorded(name).request.body.type))
    }
  })

  it('in an invitation', async () => {
    const fetch = jest.fn(async (url: string, _init?: RequestInit) => respond(url, 500, {}))
    await postInvitation({ fetch }, service, 'code', {}, 'token').catch(() => undefined)
    const sent = JSON.parse(String(fetch.mock.calls[0][1]?.body))
    expect(Object.keys(sent)).toEqual(Object.keys(recorded('invitationWithoutHcp').request.body))
  })
})
