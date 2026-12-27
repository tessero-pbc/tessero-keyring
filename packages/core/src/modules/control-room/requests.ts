/**
 * The signed requests of step 7.23: `agent-runs/pause` and `agent-runs/resume` for one run, signed by the person's VTA
 * and sent to `POST /requests`, and what `GET /requests/:id` says became of them. Revoke and every acceptance are
 * high-risk (plan §3.5) and are done on the board with a passkey: nothing here sends them.
 *
 * @module control-room/requests
 */
import { jcsCanonicalize, wireTimestamp } from '@bifold/trust-tasks'
import { v4 as uuid } from 'uuid'

import { checkSignedDocument, ControlRoomError, DocumentSigner, SIGN_TIMEOUT_MS, withinSignTime } from './client'
import { ControlRoomService, FetchLike, fetchWithTimeout } from './code'
import { AGENT_PAUSE_TYPE, AGENT_RESUME_TYPE } from './constants'

export type AgentAction = 'pause' | 'resume'

/** How long a request is good for (the service takes at most 10 minutes). */
export const REQUEST_LIFE_MS = 5 * 60 * 1000
/** A pause is good for as long as the service takes: nothing should stand in its way. */
export const PAUSE_LIFE_MS = 10 * 60 * 1000
export const requestLife = (action: AgentAction) => (action === 'pause' ? PAUSE_LIFE_MS : REQUEST_LIFE_MS)
/** A VTA that has not signed by now: the request counts as expired and is not sent. */
export { SIGN_TIMEOUT_MS }

/** The runner's own answer for the run: the only thing that says what became of the agent. */
export interface RunnerResult {
  state: string
  changed: boolean
  /** When the run was paused, where the runner says: a resume issued before it is not taken up. */
  pausedAt?: string
}

/** The states of a run that goes on. A restarted agent is `starting` first. */
export const RUNNING: readonly string[] = ['starting', 'working', 'waitingForPerson']

export type RequestOutcome =
  /** Accepted by the service. Without a `result` the runner has not been heard from. */
  | { kind: 'received'; result?: RunnerResult }
  | { kind: 'refused'; code: string; message: string }
  | { kind: 'expired' }
  /** A hand-started agent: it cannot be paused or resumed from here, whatever is answered for it. */
  | { kind: 'handStarted' }
  /** A resume the service says it did not pass on, of an agent that is not running. */
  | { kind: 'noEffect'; pausedAt?: string }
  /** The service says the request ran out with no answer from the runner: it is not delivered again. */
  | { kind: 'ranOut' }
  /** Nothing changed: somebody had done it. */
  | { kind: 'already'; by?: string; at?: string }

/** The document to be signed: one run, named by the id the person was shown. */
export function agentRequest(
  action: AgentAction,
  runId: string,
  personaDid: string,
  service: ControlRoomService,
  now: number
): Record<string, unknown> {
  return {
    id: `urn:uuid:${uuid()}`,
    type: action === 'pause' ? AGENT_PAUSE_TYPE : AGENT_RESUME_TYPE,
    issuer: personaDid,
    recipient: service.serviceDid,
    issuedAt: wireTimestamp(new Date(now)),
    expiresAt: wireTimestamp(new Date(now + requestLife(action))),
    payload: { target: { runIds: [runId] } },
  }
}

/**
 * The VTA's signature over exactly `document`. Gives `expired` when the VTA takes more than 30 s, and tells the signer
 * to stop. A task that has already left the phone may still be signed by the VTA; that signature is never sent.
 */
export async function signRequest(
  document: Record<string, unknown>,
  service: ControlRoomService,
  sign: DocumentSigner,
  aborted: () => boolean
): Promise<Record<string, unknown> | 'expired'> {
  try {
    return await withinSignTime((late) =>
      sign(document, service.origin, () => late() || aborted()).then((signed) =>
        checkSignedDocument(document, signed, service.origin)
      )
    )
  } catch {
    throw new ControlRoomError('notSigned')
  }
}

interface Deps {
  fetch: FetchLike
}

const shortText = (value: unknown) => (typeof value === 'string' ? value.slice(0, 300) : '')

function refusalOf(payload: any): RequestOutcome {
  const code = shortText(payload?.code)
  return code === 'expired' ? { kind: 'expired' } : { kind: 'refused', code, message: shortText(payload?.message) }
}

const isError = (document: any) => typeof document?.type === 'string' && document.type.includes('/trust-task-error/')

/** `POST /requests` with the signed bytes as the service checks them: canonical JSON. */
export async function sendRequest(
  deps: Deps,
  service: ControlRoomService,
  signed: Record<string, unknown>
): Promise<RequestOutcome> {
  let status: number
  let body: any
  try {
    const response = await fetchWithTimeout(deps.fetch, `${service.endpoint}/requests`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: jcsCanonicalize(signed),
    })
    status = response.status
    body = await response.json()
  } catch {
    throw new ControlRoomError('unreachable')
  }
  if (isError(body)) return refusalOf(body.payload)
  if (status === 202 && body?.state === 'received' && body.id === signed.id) return { kind: 'received' }
  throw new ControlRoomError('unreachable', `${status}`)
}

function resultOf(runs: unknown, runId: string): RunnerResult | undefined {
  const result = Array.isArray(runs) ? runs.find((r: any) => r?.runId === runId)?.result : undefined
  return typeof result?.state === 'string' && typeof result.changed === 'boolean'
    ? {
        state: result.state,
        changed: result.changed,
        ...(typeof result.pausedAt === 'string' && { pausedAt: result.pausedAt }),
      }
    : undefined
}

/**
 * What became of a request for one run, or undefined when the service does not tell (it does not know the request).
 *
 * The runner's answer is read from `runs: [{runId, ignored, expired, result}]` beside `response`. A service that does
 * not send it leaves a request `received` with no `result`. `ignored: 'hand-started'` settles it at once, and so does
 * `expired: true` with no `result`. `response.payload.runs[]`
 * is written when the request is queued, before any runner has acted: it is never read as an effect, only as none
 * (`changed: false`).
 */
export async function getRequest(
  deps: Deps,
  service: ControlRoomService,
  accessToken: string,
  id: string,
  runId: string,
  action?: AgentAction
): Promise<RequestOutcome | undefined> {
  const response = await fetchWithTimeout(deps.fetch, `${service.endpoint}/requests/${encodeURIComponent(id)}`, {
    headers: { accept: 'application/json', authorization: `Bearer ${accessToken}` },
  })
  // Not "unknown": the session has ended and is to be renewed before the next asking.
  if (response.status === 401) throw new ControlRoomError('sessionEnded')
  const body: any = response.ok ? await response.json() : undefined
  if (body?.id !== id) return undefined
  const payload = body.response?.payload
  if (body.state === 'refused') return refusalOf(payload)
  const ofRun = (list: unknown) => (Array.isArray(list) ? list.find((r: any) => r?.runId === runId) : undefined)
  if (ofRun(body.runs)?.ignored === 'hand-started') return { kind: 'handStarted' }
  const queued = ofRun(payload?.runs)
  // Never "already done" of an agent that is not running.
  if (action === 'resume' && queued?.changed === false && !RUNNING.includes(queued.state))
    return { kind: 'noEffect', ...(typeof queued.pausedAt === 'string' && { pausedAt: queued.pausedAt }) }
  const runs: any[] | undefined = Array.isArray(payload?.runs) ? payload.runs : undefined
  const unchanged = payload?.changed === false || (!!runs?.length && runs.every((r) => r?.changed === false))
  if (unchanged)
    return { kind: 'already', by: shortText(payload.by) || undefined, at: shortText(payload.at) || undefined }
  const result = resultOf(body.runs, runId)
  // An answer that was had stands, whatever is said of the request's time.
  if (!result && ofRun(body.runs)?.expired === true) return { kind: 'ranOut' }
  return { kind: 'received', result }
}
