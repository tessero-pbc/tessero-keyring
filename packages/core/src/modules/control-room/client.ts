/**
 * The control room service, as the wallet speaks to it at step 7.22 (plan §3.20, §3.22): `auth/challenge` 0.1 and
 * `auth/authenticate` 0.5 signed by the person's VTA, `auth/refresh` 0.2 signed by the session key `K_k`, and
 * `GET /agents` with the access token.
 *
 * @module control-room/client
 */
import { jcsCanonicalize, wireTimestamp } from '@bifold/trust-tasks'
import { v4 as uuid } from 'uuid'

import type { ThrowawayKey } from '../trust-tasks/module/oobSignIn'

import { ControlRoomService, FetchLike, fetchWithTimeout } from './code'
import { AUTH_AUTHENTICATE_TYPE, AUTH_CHALLENGE_TYPE, AUTH_REFRESH_TYPE, AUTH_REVOKE_SESSION_TYPE } from './constants'

export type ControlRoomErrorKind =
  /** No answer, or one that is not the service's protocol: keep the last status and say the room cannot be reached. */
  | 'unreachable'
  /** The DID is on no roster entry. */
  | 'notOnRoster'
  /** The session cannot be renewed: sign in again. */
  | 'sessionEnded'
  /** The person's VTA did not sign the document asked for. */
  | 'notSigned'
  /** The person cancelled, disconnected or switched the control room off: stop here. */
  | 'cancelled'

export class ControlRoomError extends Error {
  public constructor(
    public readonly kind: ControlRoomErrorKind,
    message: string = kind
  ) {
    super(message)
    this.name = 'ControlRoomError'
  }
}

/**
 * The person's VTA signing `document` as `personaDid` (`keys/sign-document/0.1`, `authentication`), with `domain` in the
 * proof.
 */
export type DocumentSigner = (
  document: Record<string, unknown>,
  domain: string,
  aborted?: () => boolean
) => Promise<Record<string, unknown>>

export interface ControlRoomSession {
  accessToken: string
  refreshToken: string
  accessExpiresAt: number
  /** The service's name for the session: what "Disconnect" ends. */
  sessionId?: string
}

/** A VTA that has not signed by now is not waited for. */
export const SIGN_TIMEOUT_MS = 30 * 1000
/** The service's access lifetime, taken when an answer states none: a 401 renews sooner in any case. */
const ACCESS_LIFE_S = 3600

/** What `sign` gives, or `expired` once the VTA has taken too long. `late` tells the signer to stop. */
export async function withinSignTime<T>(sign: (late: () => boolean) => Promise<T>): Promise<T | 'expired'> {
  let late = false
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<'expired'>((resolve) => {
    timer = setTimeout(() => {
      late = true
      resolve('expired')
    }, SIGN_TIMEOUT_MS)
  })
  try {
    return await Promise.race([sign(() => late), timeout])
  } finally {
    clearTimeout(timer)
  }
}

export type AgentWord = 'Working' | 'Waiting for you' | 'Paused'

export interface ControlRoomAgent {
  id: string
  developer: string
  machine: string
  stepId: string
  stepTitle: string
  phase: string
  word: AgentWord
  lastPush?: string
  /** The agent's `did:key`, when the service gives it: an invited agent is looked up by it. */
  agentDid?: string
  /** The service says a resume can start this agent again. Absent means it cannot. */
  resumable?: boolean
  /** The `ref` of an open question of its step, on the board's "Now". Absent means the board has none. */
  question?: string
}

/** A step that waits for an answer, also after its run has ended. The question itself is read on the board. */
export interface ControlRoomQuestion {
  id: string
  /** Names its card on the board; absent when the service's is not one. */
  ref?: string
  /** The plan's title, or its id while nobody has signed it. */
  planName: string
  stepId: string
  stepTitle: string
  developer: string
  maintainerOnly: boolean
  /** False for a notice with nothing to accept, such as a person's stop: the board says what it needs. */
  acceptable: boolean
  since?: string
}

export interface ControlRoomStatus {
  teamName?: string
  /** The viewer's own roster name: rows whose `developer` equals it are "Yours". */
  viewer: string
  agents: ControlRoomAgent[]
  questions: ControlRoomQuestion[]
}

interface Deps {
  fetch: FetchLike
  now: () => number
}

/**
 * Marks a request nobody asked for (the timed poll), which the service does not count as use: without it a phone left
 * on the agents list never reaches the 12 idle hours. Never sent on anything the person did.
 */
export const WATCH_HEADER = 'x-cr-watch'
const watchHeader = (watching: boolean): Record<string, string> => (watching ? { [WATCH_HEADER]: '1' } : {})

/** How long a signed auth document is good for. */
const DOCUMENT_LIFE_MS = 5 * 60 * 1000

function envelope(
  type: string,
  payload: Record<string, unknown>,
  issuer: string,
  service: ControlRoomService,
  now: number
): Record<string, unknown> {
  return {
    id: `urn:uuid:${uuid()}`,
    type,
    issuer,
    recipient: service.serviceDid,
    issuedAt: wireTimestamp(new Date(now)),
    expiresAt: wireTimestamp(new Date(now + DOCUMENT_LIFE_MS)),
    payload,
  }
}

const SESSION_ENDED = /^auth\/refresh:|proofInvalid|permissionDenied/

async function post(
  deps: Deps,
  service: ControlRoomService,
  document: Record<string, unknown>,
  watching = false
): Promise<Record<string, any>> {
  let answer: any
  try {
    const response = await fetchWithTimeout(deps.fetch, `${service.endpoint}/trust-tasks`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...watchHeader(watching) },
      body: JSON.stringify(document),
    })
    answer = await response.json()
  } catch {
    throw new ControlRoomError('unreachable')
  }
  if (typeof answer?.type === 'string' && answer.type.includes('/trust-task-error/')) {
    const code = String(answer.payload?.code ?? '')
    if (document.type === AUTH_REFRESH_TYPE && SESSION_ENDED.test(code))
      throw new ControlRoomError('sessionEnded', code)
    if (code === 'permissionDenied') throw new ControlRoomError('notOnRoster', code)
    throw new ControlRoomError('unreachable', code)
  }
  if (
    answer?.type !== `${document.type}#response` ||
    answer.threadId !== document.id ||
    answer.issuer !== service.serviceDid ||
    !answer.payload
  )
    throw new ControlRoomError('unreachable', 'not an answer to what was sent')
  return answer.payload
}

function sessionFrom(answer: any, now: number): ControlRoomSession {
  const tokens = answer.tokens
  if (typeof tokens?.accessToken !== 'string' || typeof tokens.refreshToken !== 'string')
    throw new ControlRoomError('unreachable', 'no tokens')
  return {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    accessExpiresAt: now + (Number(tokens.expiresIn) > 0 ? Number(tokens.expiresIn) : ACCESS_LIFE_S) * 1000,
    ...(typeof answer.session?.id === 'string' && { sessionId: answer.session.id as string }),
  }
}

/** What the VTA must give back: the document asked for, unchanged, with its persona's `authentication` proof. */
export function checkSignedDocument(
  asked: Record<string, unknown>,
  signed: unknown,
  domain: string
): Record<string, unknown> {
  const { proof, ...rest } = (signed ?? {}) as Record<string, any>
  if (
    !proof ||
    proof.proofPurpose !== 'authentication' ||
    proof.domain !== domain ||
    !String(proof.verificationMethod).startsWith(`${asked.issuer}#`) ||
    jcsCanonicalize(rest) !== jcsCanonicalize(asked)
  )
    throw new ControlRoomError('notSigned')
  return signed as Record<string, unknown>
}

/** Challenge, the VTA's signature, and a session bound to `K_k`. */
export async function authenticate(
  deps: Deps,
  service: ControlRoomService,
  personaDid: string,
  sessionKey: ThrowawayKey,
  sign: DocumentSigner,
  aborted: () => boolean
): Promise<ControlRoomSession> {
  const goOn = () => {
    if (aborted()) throw new ControlRoomError('cancelled')
  }
  const challenge = await post(
    deps,
    service,
    envelope(AUTH_CHALLENGE_TYPE, { subject: personaDid, purpose: 'login' }, personaDid, service, deps.now())
  )
  if (typeof challenge.challenge !== 'string' || typeof challenge.sessionId !== 'string')
    throw new ControlRoomError('unreachable', 'no challenge')
  const document = envelope(
    AUTH_AUTHENTICATE_TYPE,
    { challenge: challenge.challenge, sessionId: challenge.sessionId, sessionKey: sessionKey.did },
    personaDid,
    service,
    deps.now()
  )
  let signed: Record<string, unknown>
  goOn()
  try {
    // The signed proof names the service twice: `recipient`, and the origin its DID document proves as `proof.domain`.
    const answer = await withinSignTime((late) => sign(document, service.origin, () => late() || aborted()))
    if (answer === 'expired') throw new Error('the VTA did not sign in time')
    signed = checkSignedDocument(document, answer, service.origin)
  } catch {
    throw new ControlRoomError('notSigned')
  }
  goOn()
  const answer = await post(deps, service, signed)
  // A session that did not bind `K_k` could be refreshed by whoever holds the token alone.
  if (answer.session?.subject !== personaDid || answer.session?.sessionKey !== sessionKey.did)
    throw new ControlRoomError('unreachable', 'the session is not the one asked for')
  return sessionFrom(answer, deps.now())
}

export async function refreshSession(
  deps: Deps,
  service: ControlRoomService,
  personaDid: string,
  sessionKey: ThrowawayKey,
  refreshToken: string,
  watching = false
): Promise<ControlRoomSession> {
  const document = envelope(AUTH_REFRESH_TYPE, { refreshToken }, personaDid, service, deps.now())
  const answer = await post(deps, service, sessionKey.sign(document, 'authentication'), watching)
  return sessionFrom(answer, deps.now())
}

/** Ends this phone's session at the service, signed by `K_k`: the person's VTA is not asked. */
export async function revokeSession(
  deps: Deps,
  service: ControlRoomService,
  personaDid: string,
  sessionKey: ThrowawayKey,
  sessionId: string
): Promise<void> {
  // version-pinned: the control room service serves 0.4 only
  const document = envelope(AUTH_REVOKE_SESSION_TYPE, { sessionId }, personaDid, service, deps.now())
  await post(deps, service, sessionKey.sign(document, 'authentication'))
}

const WORDS: readonly string[] = ['Working', 'Waiting for you', 'Paused']
const text = (value: unknown) => (typeof value === 'string' ? value : '')
/** It goes into a URL's path: nothing but a `did:key`. */
const AGENT_DID = /^did:key:z[1-9A-HJ-NP-Za-km-z]{1,64}$/
/** It goes into the board's URL: nothing but the service's short hash. */
const ALERT_REF = /^[A-Za-z0-9_-]{1,32}$/
const alertRef = (value: unknown) => (ALERT_REF.test(text(value)) ? (value as string) : undefined)

/** The viewer's role on the roster (`GET /me`). Only what is shown depends on it: the service decides. */
export async function getRole(
  deps: Deps,
  service: ControlRoomService,
  accessToken: string,
  watching = false
): Promise<string | undefined> {
  const response = await fetchWithTimeout(deps.fetch, `${service.endpoint}/me`, {
    headers: { accept: 'application/json', authorization: `Bearer ${accessToken}`, ...watchHeader(watching) },
  })
  return response.ok ? text(((await response.json()) as { role?: unknown })?.role) || undefined : undefined
}

export async function getAgents(
  deps: Deps,
  service: ControlRoomService,
  accessToken: string,
  watching = false
): Promise<ControlRoomStatus> {
  let response: Response
  let body: any
  try {
    response = await fetchWithTimeout(deps.fetch, `${service.endpoint}/agents`, {
      headers: { accept: 'application/json', authorization: `Bearer ${accessToken}`, ...watchHeader(watching) },
    })
    body = response.ok ? await response.json() : undefined
  } catch {
    throw new ControlRoomError('unreachable')
  }
  if (response.status === 401) throw new ControlRoomError('sessionEnded')
  if (response.status === 403) throw new ControlRoomError('notOnRoster')
  if (!response.ok || !Array.isArray(body?.agents)) throw new ControlRoomError('unreachable', `${response.status}`)
  return {
    teamName: text(body.name) || undefined,
    viewer: text(body.viewer),
    agents: body.agents.map((a: any) => ({
      id: text(a?.id),
      developer: text(a?.developer),
      machine: text(a?.machine),
      stepId: text(a?.stepId),
      stepTitle: text(a?.stepTitle),
      phase: text(a?.phase),
      word: (WORDS.includes(a?.word) ? a.word : 'Working') as AgentWord,
      lastPush: text(a?.lastPush) || undefined,
      resumable: a?.resumable === true,
      agentDid: AGENT_DID.test(text(a?.agent)) ? a.agent : undefined,
      question: alertRef(a?.question),
    })),
    questions: (Array.isArray(body.questions) ? body.questions : []).map((q: any) => ({
      id: text(q?.id),
      ref: alertRef(q?.ref),
      planName: text(q?.planName),
      stepId: text(q?.stepId),
      stepTitle: text(q?.stepTitle),
      developer: text(q?.developer),
      maintainerOnly: q?.maintainerOnly !== false,
      acceptable: q?.acceptable === true,
      since: text(q?.since) || undefined,
    })),
  }
}
