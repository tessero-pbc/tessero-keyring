/**
 * The wire shapes follow the service built at step 7.2 (the vti-agent-control-room repository, `src/auth/trust-tasks.ts`).
 *
 * A mocked control room service, the person's VTA and the phone's ports. The service is a `fetch`: the DID document,
 * the `TrustTaskHTTPS` endpoint (it verifies every proof it is sent) and `GET /api/v1/agents`.
 */
import { TypedArrayEncoder } from '@credo-ts/core'
import { jcsCanonicalize } from '@bifold/trust-tasks'
import { ed25519 } from '@noble/curves/ed25519.js'
import { sha256 } from '@noble/hashes/sha2.js'

import type { ControlRoomPorts, ControlRoomStore, StoredControlRoom } from '../../controller'

export const SERVICE_DID = 'did:web:control.example.org'
export const ORIGIN = 'https://control.example.org'
export const PERSONA = 'did:webvh:QmTest:vta.example.org:persona'
const personaSecret = new Uint8Array(32).fill(7)

/** agent-9 is paused on an automatic runner, which a resume can restart: the service marks it `resumable`. */
export const AGENTS = [
  agent('agent-3', 'Ana', 'machine 1', '7.6', 'Room port', 'waiting-person', 'Waiting for you', 25),
  agent('agent-5', 'Ana', 'machine 1', '7.8', 'Dispatcher', 'applying-fixes', 'Working', 12),
  { ...agent('agent-9', 'Ana', 'machine 2', '7.18', 'People room', 'paused', 'Paused', 40), resumable: true },
  agent('agent-7', 'Ben', 'machine 1', '7.3', 'Sign-in', 'writing-code', 'Working', 12),
]

function agent(
  id: string,
  developer: string,
  machine: string,
  stepId: string,
  stepTitle: string,
  phase: string,
  word: string,
  minutesAgo: number
) {
  const lastPush = new Date(Date.now() - minutesAgo * 60000).toISOString()
  return { id, developer, machine, stepId, stepTitle, phase, word, lastPush }
}

function signingInput(config: unknown, unsigned: unknown): Uint8Array {
  const hash = (v: unknown) => sha256(new TextEncoder().encode(jcsCanonicalize(v)))
  return new Uint8Array([...hash(config), ...hash(unsigned)])
}

function verifies(document: any, publicKey: Uint8Array): boolean {
  const { proof, ...unsigned } = document
  if (!proof) return false
  const { proofValue, ...config } = proof
  return ed25519.verify(TypedArrayEncoder.fromBase58(proofValue.slice(1)), signingInput(config, unsigned), publicKey)
}

/** What `keys/sign-document/0.1` does with `proofPurpose` `authentication` and a `domain`. */
export function signAsPersona(document: Record<string, unknown>, domain: string): Record<string, unknown> {
  const proof = {
    type: 'DataIntegrityProof',
    cryptosuite: 'eddsa-jcs-2022',
    proofPurpose: 'authentication',
    verificationMethod: `${PERSONA}#key-0`,
    domain,
  }
  const signature = ed25519.sign(signingInput(proof, document), personaSecret)
  return { ...document, proof: { ...proof, proofValue: `z${TypedArrayEncoder.toBase58(signature)}` } }
}

/** What `keys/sign-document/0.1` does with a credential: the persona's `assertionMethod` proof. */
export function signCredential<T extends object>(credential: T): T & { proof: unknown } {
  const proof = {
    type: 'DataIntegrityProof',
    cryptosuite: 'eddsa-jcs-2022',
    proofPurpose: 'assertionMethod',
    verificationMethod: `${PERSONA}#key-0`,
  }
  const signature = ed25519.sign(signingInput(proof, credential), personaSecret)
  return { ...credential, proof: { ...proof, proofValue: `z${TypedArrayEncoder.toBase58(signature)}` } }
}

export const personaSigned = (document: unknown) => verifies(document, ed25519.getPublicKey(personaSecret))

/** The Ed25519 key a `did:key` names (after its two multicodec bytes). */
const didKeyBytes = (did: string) => TypedArrayEncoder.fromBase58(did.slice('did:key:z'.length)).slice(2)

const json = (url: string, body: unknown, status = 200) =>
  ({ ok: status < 300, status, url, json: async () => body }) as unknown as Response

export class MockControlRoom {
  public down = false
  /** The DIDs a maintainer has signed onto the roster: the only ones given a session, never a pending one (7.2). */
  public roster = new Set([PERSONA])
  public teamName: string | undefined = 'Example team'
  public agents = AGENTS
  public didDocument: any = {
    id: SERVICE_DID,
    service: [{ id: '#tt', type: 'TrustTaskHTTPS', serviceEndpoint: `${ORIGIN}/api/v1` }],
  }
  /** The viewer's role, as `GET /me` answers it. */
  public role = 'developer'
  /** Signed requests taken: the bytes as posted. */
  public signed: string[] = []
  /** What `POST /requests` refuses with, and what `GET /requests/:id` then says. */
  public refusal?: { code: string; message: string }
  public outcome?: { state: 'done' | 'refused'; payload: unknown }
  /**
   * What the runner said of each run, as `GET /requests/:id` would carry it. The service at 7.21 does not send this
   * (`undefined`, the default); `null` is "not answered yet".
   */
  public runnerResult?: { state: string; changed: boolean } | null
  /** The runs are of a hand-started agent: the queueing answer and `runs` as the service sends them. */
  public handStarted = false
  /** The request ran out: `runs[].expired`, as the service says of a run whose runner never answered. */
  public ranOut = false
  /** `POST /requests` takes the request and the reply is lost. */
  public loseReply = false
  /** Every request: the URL, and the document posted. */
  public requests: { url: string; document?: any }[] = []
  private challenges = new Map<string, string>()
  private accessTokens = new Set<string>()
  /** refresh token → K_k's DID */
  private refreshTokens = new Map<string, string>()
  private counter = 0

  /** Idle for 12 hours, or past the 7 days: the service knows neither token any more. */
  public endSessions() {
    this.accessTokens.clear()
    this.refreshTokens.clear()
  }

  public expireAccessTokens() {
    this.accessTokens.clear()
  }

  public posted(slug: string) {
    return this.requests.filter((r) => r.document?.type.includes(`/auth/${slug}/`)).map((r) => r.document)
  }

  public fetch = async (url: string, init?: RequestInit): Promise<Response> => {
    const document = init?.body ? JSON.parse(String(init.body)) : undefined
    this.requests.push({ url, document })
    if (this.down) throw new TypeError('Network request failed')
    if (url === `${ORIGIN}/.well-known/did.json`) return json(url, this.didDocument)
    if (url === `${ORIGIN}/api/v1/agents`) {
      const token = (init?.headers as Record<string, string>).authorization?.replace('Bearer ', '')
      if (!this.accessTokens.has(token)) return json(url, {}, 401)
      return json(url, { name: this.teamName, viewer: 'Ana', agents: this.agents })
    }
    if (url === `${ORIGIN}/api/v1/trust-tasks`) return this.task(url, document)
    if (url === `${ORIGIN}/api/v1/requests`) return this.take(url, String(init?.body))
    const bearer = (init?.headers as Record<string, string> | undefined)?.authorization?.replace('Bearer ', '') ?? ''
    if (url === `${ORIGIN}/api/v1/me`)
      return this.accessTokens.has(bearer) ? json(url, { id: 'ana', name: 'Ana', role: this.role }) : json(url, {}, 401)
    if (url.startsWith(`${ORIGIN}/api/v1/requests/`)) {
      if (!this.accessTokens.has(bearer)) return json(url, {}, 401)
      const id = decodeURIComponent(url.slice(url.lastIndexOf('/') + 1))
      const taken = this.signed.map((text) => JSON.parse(text)).find((d) => d.id === id)
      if (!this.outcome && !taken) return json(url, {}, 404)
      const state = this.outcome?.state ?? 'done'
      const runIds: string[] = taken?.payload.target.runIds ?? []
      // 7.21: the queueing answer says `changed: true` of each run before any runner has acted.
      const queued = { runs: runIds.map((runId) => ({ runId, state: 'working', changed: !this.handStarted })) }
      return json(url, {
        id,
        state,
        response: { payload: this.outcome?.payload ?? queued },
        ...(this.runnerResult !== undefined || this.handStarted || this.ranOut
          ? {
              runs: runIds.map((runId) => ({
                runId,
                ignored: this.handStarted ? 'hand-started' : null,
                expired: this.ranOut && !this.runnerResult,
                result: this.runnerResult ?? null,
              })),
            }
          : {}),
      })
    }
    return json(url, {}, 404)
  }

  /**
   * `POST /api/v1/requests` with the checks the built verifier makes of a VTA-signed pause or resume (service repository,
   * `src/requests/verify.ts` and `schema/verify.ts` at step 7.21).
   */
  private take(url: string, text: string): Response {
    const error = (code: string, message: string, status = 403) =>
      json(url, { type: 'https://trusttasks.org/spec/trust-task-error/0.6', payload: { code, message } }, status)
    if (this.refusal) return error(this.refusal.code, this.refusal.message)
    const document = JSON.parse(text)
    const { id, type, issuer, recipient, issuedAt, expiresAt, payload, proof, ...more } = document
    const issued = Date.parse(issuedAt)
    const expires = Date.parse(expiresAt)
    const wellFormed =
      text === jcsCanonicalize(document) &&
      new TextEncoder().encode(text).length <= 6 * 1024 &&
      Object.keys(more).length === 0 &&
      /^urn:uuid:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) &&
      /^https:\/\/types\.example\.org\/spec\/agent-runs\/(pause|resume)\/0\.1$/.test(type) &&
      Object.keys(payload).join() === 'target' &&
      Object.keys(payload.target).join() === 'runIds' &&
      expires > issued &&
      expires - issued <= 10 * 60000
    if (!wellFormed) return error('malformedRequest', 'badPayload')
    if (recipient !== SERVICE_DID) return error('wrongRecipient', 'wrongRecipient')
    if (expires <= Date.now()) return error('expired', 'expired')
    if (
      !this.roster.has(issuer) ||
      proof?.proofPurpose !== 'authentication' ||
      !verifies(document, ed25519.getPublicKey(personaSecret))
    )
      return error('proofInvalid', 'badProof')
    this.signed.push(text)
    if (this.loseReply) throw new TypeError('Network request failed')
    return json(url, { state: 'received', id }, 202)
  }

  private task(url: string, document: any): Response {
    const answer = (payload: unknown) =>
      json(url, {
        id: `urn:uuid:answer-${++this.counter}`,
        type: `${document.type}#response`,
        threadId: document.id,
        issuer: SERVICE_DID,
        recipient: document.issuer,
        payload,
      })
    const refuse = (code: string) =>
      json(
        url,
        { type: 'https://trusttasks.org/spec/trust-task-error/0.6', threadId: document.id, payload: { code } },
        code === 'permissionDenied' ? 403 : 400
      )
    if (document.recipient !== SERVICE_DID) return refuse('wrongRecipient')

    if (document.type.includes('/auth/challenge/')) {
      const sessionId = `session-${++this.counter}`
      this.challenges.set(sessionId, `challenge-${this.counter}`)
      return answer({ challenge: `challenge-${this.counter}`, sessionId })
    }
    const tokens = (sessionKey: string) => {
      const n = ++this.counter
      this.accessTokens.add(`at-${n}`)
      this.refreshTokens.set(`rt-${n}`, sessionKey)
      return { accessToken: `at-${n}`, refreshToken: `rt-${n}`, tokenType: 'Bearer', expiresIn: 900 }
    }
    if (document.type.includes('/auth/authenticate/')) {
      const { challenge, sessionId, sessionKey } = document.payload
      if (this.challenges.get(sessionId) !== challenge) return refuse('auth/authenticate:challengeNotFound')
      this.challenges.delete(sessionId)
      if (document.proof?.domain !== ORIGIN) return refuse('proofInvalid')
      if (!this.roster.has(document.issuer)) return refuse('permissionDenied')
      if (!verifies(document, ed25519.getPublicKey(personaSecret))) return refuse('proofInvalid')
      return answer({ session: { id: sessionId, subject: document.issuer, sessionKey }, tokens: tokens(sessionKey) })
    }
    if (document.type.includes('/auth/refresh/')) {
      const sessionKey = this.refreshTokens.get(document.payload.refreshToken)
      if (!sessionKey) return refuse('auth/refresh:tokenNotFound')
      if (!verifies(document, didKeyBytes(sessionKey))) return refuse('auth/refresh:sessionKeyProofRequired')
      this.refreshTokens.delete(document.payload.refreshToken)
      return answer({ tokens: tokens(sessionKey) })
    }
    return refuse('unsupportedType')
  }
}

export function memoryStore(): ControlRoomStore & { value?: StoredControlRoom } {
  const store: ControlRoomStore & { value?: StoredControlRoom } = {
    read: async () => store.value,
    write: async (value) => {
      store.value = value
    },
    clear: async () => {
      store.value = undefined
    },
  }
  return store
}

/** The phone: the store, one persona whose VTA signs, and a step-up that passes. */
export function mockPorts(service: MockControlRoom, store = memoryStore()) {
  const sign = jest.fn(async (document: Record<string, unknown>, domain: string) => signAsPersona(document, domain))
  const ports = {
    fetch: jest.fn(service.fetch),
    now: () => Date.now(),
    store,
    identities: jest.fn(async () => [{ did: PERSONA }]),
    signer: jest.fn(() => sign),
    confirmOwner: jest.fn<ReturnType<ControlRoomPorts['confirmOwner']>, [string]>(async () => ({ ok: true })),
  }
  return { ...ports, sign }
}
