/**
 * The Control room's state: connecting, the stored connection, the session and the last status. One controller serves
 * every Control room screen and the AI agents row. It sends nothing while the Developer switch is off.
 *
 * @module control-room/controller
 */
import { TypedArrayEncoder } from '@credo-ts/core'
import { ed25519 } from '@noble/curves/ed25519.js'

import { newThrowawayKey } from '../trust-tasks/module/oobSignIn'
import type { OwnerConfirmation } from '../trust-tasks/module/vtaOwner'

import {
  authenticate,
  ControlRoomError,
  ControlRoomSession,
  ControlRoomStatus,
  DocumentSigner,
  getAgents,
  getRole,
  refreshSession,
  revokeSession,
} from './client'
import { ControlRoomService, FetchLike, resolveControlRoom } from './code'
import { CONTROL_ROOM_TYPE_AUTHORITY } from './constants'
import { isControlRoomEnabled } from './controlRoomFlag'
import {
  AgentAction,
  agentRequest,
  getRequest,
  requestLife,
  RequestOutcome,
  RunnerResult,
  RUNNING,
  sendRequest,
  signRequest,
} from './requests'

export interface ControlRoomIdentity {
  did: string
  label?: string
}

/** What the phone keeps (secure storage): enough to read again without a scan. */
export interface StoredControlRoom extends ControlRoomService {
  personaDid: string
  /** `K_k`'s secret, base58. */
  sessionSecret: string
  refreshToken: string
  sessionId?: string
  teamName?: string
  agentCount?: number
}

export interface ControlRoomStore {
  read(): Promise<StoredControlRoom | undefined>
  write(value: StoredControlRoom): Promise<void>
  clear(): Promise<void>
}

export interface ControlRoomPorts {
  fetch: FetchLike
  now: () => number
  store: ControlRoomStore
  identities: () => Promise<ControlRoomIdentity[]>
  signer: (personaDid: string) => DocumentSigner
  confirmOwner: (reason: string) => Promise<OwnerConfirmation>
}

export type ConnectStep = 'start' | 'checking' | 'confirm' | 'connecting' | 'cantVerify' | 'notOnRoster' | 'noIdentity'
/** Why a request came to nothing, or why nothing more can be said of it. */
export type RequestNotice =
  | { kind: 'cancelled' | 'notConfirmed' | 'noDeviceLock' | 'notSigned' | 'expired' }
  /** The service says the request ran out with no answer from the runner. */
  | { kind: 'ranOut' }
  /** `maybeSent`: the request left the phone and no reply was had. */
  | { kind: 'unreachable'; maybeSent?: boolean }
  /** The runner did not take it up. */
  | { kind: 'noEffect' }
  /** A resume issued before the pause it would undo: this phone's clock is behind. */
  | { kind: 'clockWrong' }
  /** The agent was started by hand: it cannot be paused or resumed from here. */
  | { kind: 'handStarted' }
  /** The request's time ran out: with no answer from the runner, or with one the board does not show. */
  | { kind: 'noAnswer' | 'notShown' }
  /** `code` chooses the app's own words: the service's are not shown. */
  | { kind: 'refused'; code: string; message?: string }
  | { kind: 'already'; by?: string; at?: string }

/** A Pause or Resume from this phone, by agent id. */
export interface AgentRequest {
  action: AgentAction
  /** `received` stands until the status shows the result, or the request runs out. */
  stage: 'asking' | 'sending' | 'received' | 'failed'
  id?: string
  /** When the request was made, by the service's clock as far as it is known. */
  issuedAt?: number
  /** When the service took it. */
  sentAt?: number
  until?: number
  result?: RunnerResult
  notice?: RequestNotice
}

export type ConnectNotice = 'cancelled' | 'notConfirmed' | 'noDeviceLock' | 'notSigned' | 'unreachable'

export interface ControlRoomState {
  loaded: boolean
  connection?: { origin: string; teamName?: string; agentCount?: number }
  step: ConnectStep
  pending?: { service: ControlRoomService; identities: ControlRoomIdentity[]; chosen: string }
  notice?: ConnectNotice
  /** The identity the service turned down, for the person to give a maintainer. */
  refusedDid?: string
  status?: ControlRoomStatus & { at: number }
  /** The last read failed: the status above is old. */
  unreachable: boolean
  refreshing: boolean
  /** The viewer's roster role, once read. Unknown is treated as no maintainer. */
  role?: string
  /**
   * The role last read, kept while it is read again. Only for what is counted as waiting and listed first: never for
   * what is offered.
   */
  lastRole?: string
  /** An invitation the person declined (§6.3, Approve). */
  listNotice?: 'declined'
  /** By agent id. Absent until the first one. */
  requests?: Record<string, AgentRequest>
}

interface Renewed {
  session: ControlRoomSession
  /** The person was asked and the VTA signed, rather than a silent refresh. */
  signedIn: boolean
}

const INITIAL: ControlRoomState = { loaded: false, step: 'start', unreachable: false, refreshing: false }

/** Renew an access token this long before it runs out. */
const EARLY_MS = 60 * 1000

/** A Pause may be sent again when the runner has said nothing for this long. */
export const PAUSE_AGAIN_MS = 30 * 1000
export const canPauseAgain = (request: AgentRequest, now: number) =>
  request.stage === 'received' && !request.result && now - (request.sentAt ?? now) >= PAUSE_AGAIN_MS

/** A wallet that could not list its identities is asked again after this long. */
export const LOAD_RETRY_MS = 2000
/** The service's clock is followed only this far: beyond it the phone's own stands, and the service says why. */
const MAX_CLOCK_OFFSET_MS = 15 * 60 * 1000
/** The `Date` header counts whole seconds: less than this apart is the same time. */
const CLOCK_SLACK_MS = 2000

/** A resume issued before the run was paused: the runner or the service does not take it up. */
const before = (issuedAt: number | undefined, pausedAt: string | undefined) =>
  issuedAt !== undefined && pausedAt !== undefined && issuedAt <= Date.parse(pausedAt)

const sessionKeyFrom = (secret: string) => newThrowawayKey(TypedArrayEncoder.fromBase58(secret))

const notConfirmed = (owner: OwnerConfirmation) =>
  owner.reason === 'unavailable' ? 'noDeviceLock' : owner.reason === 'failed' ? 'notConfirmed' : 'cancelled'

/**
 * The runner's answer says the agent was not touched and is not where the request would have put it. A resume delivered
 * twice changes nothing the second time, and the agent runs all the same.
 */
const notTakenUp = (action: AgentAction, result: RunnerResult) =>
  !result.changed && !(action === 'pause' ? ['pausing', 'paused'] : RUNNING).includes(result.state)

/** What is said of an outcome that is not "received". */
function noticeOf(outcome: Exclude<RequestOutcome, { kind: 'received' }>, issuedAt?: number): RequestNotice {
  if (outcome.kind === 'noEffect') return { kind: before(issuedAt, outcome.pausedAt) ? 'clockWrong' : 'noEffect' }
  return outcome.kind === 'refused' && outcome.code === 'staleRequest' ? { kind: 'clockWrong' } : outcome
}

/** What is said until the status shows the effect after all: a late answer, or somebody else's request. */
const UNTIL_SHOWN: readonly RequestNotice['kind'][] = ['ranOut', 'noAnswer', 'notShown', 'noEffect']

export class ControlRoomController {
  private state: ControlRoomState = INITIAL
  private listeners = new Set<() => void>()
  private ports?: ControlRoomPorts
  private stored?: StoredControlRoom
  private session?: ControlRoomSession
  private reading?: Promise<void>
  /** The read in flight is the timed poll's, which the service does not count as use. */
  private readingWatched = false
  /** The screen about to be shown was left for by the app, not by the person: its first read is not use. */
  private unasked = false
  private connectRun = 0
  /** Moves on when what is in memory is forgotten: work begun before then stores and shows nothing. */
  private epoch = 0
  private writes: Promise<unknown> = Promise.resolve()
  /** The service's time less this phone's, from the `Date` of its last answer. */
  private offset = 0
  private loadRetry?: ReturnType<typeof setTimeout>
  /** A re-sign-in that failed, or whose new session was refused, is not tried again until "Try again". */
  private signInStopped = false
  /** A sign-in prompt the person did not ask for has been shown since the visit began, or since "Try again". */
  private prompted = false
  /** One `confirmOwner` prompt at a time. */
  private prompts: Promise<unknown> = Promise.resolve()

  public getState = (): ControlRoomState => this.state

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private set(patch: Partial<ControlRoomState>) {
    this.state = { ...this.state, ...patch }
    this.listeners.forEach((listener) => listener())
  }

  /** Forget what is in memory (not what is stored). For tests and a wallet change. */
  public reset() {
    this.stored = undefined
    this.session = undefined
    this.reading = undefined
    this.signInStopped = false
    this.prompted = false
    this.unasked = false
    this.offset = 0
    clearTimeout(this.loadRetry)
    this.connectRun++
    this.epoch++
    this.state = INITIAL
    this.listeners.forEach((listener) => listener())
  }

  /**
   * The service, a session and the persona, for a screen that makes its own calls. The session is renewed by the same
   * single read as the status, so two renewals never rotate one token.
   */
  public async access(reason: string) {
    await this.refresh(reason)
    const stored = this.stored
    const session = this.session
    if (!stored || !session || !isControlRoomEnabled() || session.accessExpiresAt <= this.deps.now())
      throw new ControlRoomError('unreachable')
    return { deps: this.deps, service: stored, accessToken: session.accessToken, personaDid: stored.personaDid }
  }

  /** The app's owner check for such a screen, never over another prompt of the control room's. */
  public ownerCheck(reason: string): Promise<OwnerConfirmation> {
    return this.ports ? this.confirmOwner(reason) : Promise.resolve({ ok: false, reason: 'unavailable' })
  }

  /** A line for the agents list, kept until dismissed. */
  public say(listNotice: ControlRoomState['listNotice']) {
    this.set({ listNotice })
  }

  /**
   * "Disconnect", and a wipe of the wallet: the Keychain item and everything in memory. The service is told to end the
   * session, signed by `K_k`; nothing waits for its answer.
   */
  public async disconnect(store: ControlRoomStore | undefined = this.ports?.store): Promise<void> {
    // Stop work in flight first, so that nothing is written back after the Keychain is cleared.
    this.connectRun++
    this.epoch++
    this.reading = undefined
    this.set({ refreshing: false })
    let stored = this.stored
    await this.queueWrite(async () => {
      // A wipe may come before anything was read.
      stored ??= await store?.read().catch(() => undefined)
      await store?.clear()
    })
    if (stored) this.endSession(stored)
    this.reset()
    this.set({ loaded: true })
  }

  /** Best effort: with no answer the session still lapses after 12 idle hours. */
  private endSession(stored: StoredControlRoom) {
    if (!stored.sessionId || !isControlRoomEnabled()) return
    const send = this.ports?.fetch ?? ((url: string, init?: RequestInit) => fetch(url, init))
    void revokeSession(
      { fetch: send, now: this.deps.now },
      stored,
      stored.personaDid,
      sessionKeyFrom(stored.sessionSecret),
      stored.sessionId
    ).catch(() => undefined)
  }

  /** The person has left the control room. */
  public endVisit() {
    this.prompted = false
    this.unasked = false
  }

  /** A screen closed by itself (its agent stopped): the person did not open the one under it. */
  public leftByItself() {
    this.unasked = true
  }

  /** A Control room screen has come to the front: opened by the person, unless it was `leftByItself`. */
  public shown(reason: string): Promise<void> {
    const watching = this.unasked
    this.unasked = false
    return this.refresh(reason, false, watching)
  }

  /** The timed read. Nobody asked for it, so it is not use. */
  public poll(reason: string): Promise<void> {
    return this.refresh(reason, false, true)
  }

  /** The app's owner check, after any other prompt has been answered. */
  private confirmOwner(reason: string): Promise<OwnerConfirmation> {
    const ports = this.ports as ControlRoomPorts
    const answer = this.prompts.then(() => ports.confirmOwner(reason))
    this.prompts = answer.catch(() => undefined)
    return answer
  }

  /** Store writes one at a time, in the order asked. */
  private queueWrite(write: () => Promise<unknown>): Promise<unknown> {
    const done = this.writes.then(write)
    this.writes = done.catch(() => undefined)
    return done
  }

  private async persist(value: StoredControlRoom, epoch: number) {
    const store = this.ports?.store
    await this.queueWrite(async () => {
      if (epoch === this.epoch) await store?.write(value)
    })
  }

  private async fetch(url: string, init?: RequestInit): Promise<Response> {
    if (!isControlRoomEnabled() || !this.ports) throw new Error('the control room is switched off')
    return this.ports.fetch(url, init)
  }

  /** The time by the service's clock, as far as it is known: what documents are stamped and judged by. */
  public now = (): number => (this.ports?.now ?? Date.now)() + this.offset

  private hear(response: Response) {
    const said = Date.parse(response.headers?.get('date') ?? '')
    if (Number.isNaN(said)) return
    const offset = said + 500 - (this.ports?.now ?? Date.now)()
    this.offset = Math.abs(offset) < CLOCK_SLACK_MS || Math.abs(offset) > MAX_CLOCK_OFFSET_MS ? 0 : offset
  }

  private get deps() {
    const fetch = async (url: string, init?: RequestInit) => {
      const response = await this.fetch(url, init)
      this.hear(response)
      return response
    }
    return { fetch, now: this.now }
  }

  /** Read the stored connection. Sends nothing. Other ports are another wallet: what was read is read again. */
  public async load(ports: ControlRoomPorts): Promise<void> {
    if (this.ports && this.ports !== ports) this.reset()
    this.ports = ports
    if (this.state.loaded) return
    const epoch = this.epoch
    const stored = await ports.store.read().catch(() => undefined)
    const identities = stored ? await ports.identities().catch(() => undefined) : []
    if (this.state.loaded || epoch !== this.epoch) return
    if (!identities) {
      // Not "not connected": the wallet has not said yet.
      clearTimeout(this.loadRetry)
      this.loadRetry = setTimeout(() => {
        if (this.ports === ports && epoch === this.epoch) void this.load(ports)
      }, LOAD_RETRY_MS)
      return
    }
    // A connection whose identity is not on this phone (a reset wallet: iOS keeps the Keychain over a reinstall) is
    // not one, and is cleared.
    const mine = stored && identities.some((i) => i.did === stored.personaDid)
    if (stored && !mine)
      void this.queueWrite(async () => epoch === this.epoch && ports.store.clear()).catch(() => undefined)
    this.stored = mine ? stored : undefined
    this.set({ loaded: true, connection: this.connectionOf(this.stored) })
  }

  private connectionOf(stored?: StoredControlRoom): ControlRoomState['connection'] {
    return stored && { origin: stored.origin, teamName: stored.teamName, agentCount: stored.agentCount }
  }

  private async save(patch: Partial<StoredControlRoom>, epoch: number) {
    if (!this.stored || epoch !== this.epoch) return
    this.stored = { ...this.stored, ...patch }
    this.set({ connection: this.connectionOf(this.stored) })
    await this.persist(this.stored, epoch)
  }

  // Connect (F0 → F0c → F1)

  /** A scanned or pasted code. */
  public async readCode(text: string): Promise<void> {
    if (!isControlRoomEnabled() || !this.ports) return
    const run = ++this.connectRun
    this.set({ step: 'checking', notice: undefined, pending: undefined })
    const service = await resolveControlRoom(text, this.deps.fetch)
    const identities = service ? await this.ports.identities().catch(() => []) : []
    if (run !== this.connectRun) return
    if (!service) return this.set({ step: 'cantVerify' })
    if (!identities.length) return this.set({ step: 'noIdentity' })
    this.set({ step: 'confirm', pending: { service, identities, chosen: identities[0].did } })
  }

  public chooseIdentity(did: string) {
    const { pending } = this.state
    if (pending?.identities.some((i) => i.did === did)) this.set({ pending: { ...pending, chosen: did } })
  }

  public cancelConnect() {
    this.connectRun++
    this.set({ step: 'start', pending: undefined, notice: undefined })
  }

  public dismissNotice() {
    this.set({ notice: undefined })
  }

  /** "Connect": the app's step-up, the VTA's signature, a session. Nothing is stored unless all of it succeeds. */
  public async connect(reason: string): Promise<void> {
    const { pending, step } = this.state
    const ports = this.ports
    if (!ports || !pending || step !== 'confirm' || !isControlRoomEnabled()) return
    const run = ++this.connectRun
    this.set({ step: 'connecting', notice: undefined })
    const owner = await this.confirmOwner(reason)
    if (run !== this.connectRun) return
    if (!owner.ok) return this.set({ step: 'confirm', notice: notConfirmed(owner) })
    const secret = ed25519.utils.randomSecretKey()
    try {
      const session = await authenticate(
        this.deps,
        pending.service,
        pending.chosen,
        newThrowawayKey(secret),
        ports.signer(pending.chosen),
        () => run !== this.connectRun || !isControlRoomEnabled()
      )
      if (run !== this.connectRun) return
      this.stored = {
        ...pending.service,
        personaDid: pending.chosen,
        sessionSecret: TypedArrayEncoder.toBase58(secret),
        refreshToken: session.refreshToken,
        sessionId: session.sessionId,
      }
      this.session = session
      this.signInStopped = false
      this.prompted = false
      const epoch = this.epoch
      await this.persist(this.stored, epoch)
      if (epoch !== this.epoch) return
      this.set({
        step: 'start',
        pending: undefined,
        status: undefined,
        role: undefined,
        lastRole: undefined,
        requests: undefined,
        unreachable: false,
        connection: this.connectionOf(this.stored),
      })
    } catch (error) {
      if (run !== this.connectRun) return
      const kind = error instanceof ControlRoomError ? error.kind : 'unreachable'
      if (kind === 'notOnRoster') return this.set({ step: 'notOnRoster', refusedDid: pending.chosen })
      this.set({ step: 'confirm', notice: kind === 'notSigned' ? 'notSigned' : 'unreachable' })
    }
  }

  // Reading (F1)

  /**
   * `GET /agents`, renewing or re-making the session as needed. One read at a time, and none under a step-up. A
   * `watching` read is one nobody asked for. One that was asked for does not settle for such a read already in flight,
   * which the service would not count: it reads again after it.
   */
  public refresh(reason: string, asked = false, watching = false): Promise<void> {
    if (Object.values(this.state.requests ?? {}).some((r) => r.stage === 'asking')) return Promise.resolve()
    if (asked) {
      this.prompted = false
      this.signInStopped = false
      // The role may have changed: read it again.
      this.set({ role: undefined })
    }
    // With the sign-in stopped nothing is read, and a request still runs out.
    if (this.signInStopped) this.expireRequests()
    if (!this.stored || this.signInStopped || !isControlRoomEnabled()) return Promise.resolve()
    if (!this.reading || (this.readingWatched && !watching)) {
      this.set({ refreshing: true })
      const epoch = this.epoch
      const before = this.reading
      const next = before
        ? before.then(() =>
            epoch === this.epoch && !this.signInStopped && isControlRoomEnabled()
              ? this.read(reason, watching)
              : undefined
          )
        : this.read(reason, watching)
      this.readingWatched = watching
      const reading: Promise<void> = next.finally(() => {
        if (this.reading !== reading) return
        this.reading = undefined
        this.set({ refreshing: false })
      })
      this.reading = reading
    }
    return this.reading
  }

  private async read(reason: string, watching: boolean): Promise<void> {
    const stored = this.stored as StoredControlRoom
    const now = this.deps.now
    const epoch = this.epoch
    try {
      const ended = (error: unknown) => error instanceof ControlRoomError && error.kind === 'sessionEnded'
      const agents = async ({ session, signedIn }: Renewed): Promise<ControlRoomStatus> => {
        try {
          return await getAgents(this.deps, stored, session.accessToken, watching)
        } catch (error) {
          // Refused straight after a sign-in: signing in again would ask the person on every poll.
          if (signedIn && ended(error) && epoch === this.epoch) this.signInStopped = true
          throw error
        }
      }
      const session = this.session
      const current =
        !session || session.accessExpiresAt - EARLY_MS <= now()
          ? await this.renew(reason, epoch, watching)
          : { session, signedIn: false }
      let status: ControlRoomStatus
      try {
        status = await agents(current)
      } catch (error) {
        if (!ended(error) || current.signedIn) throw error
        status = await agents(await this.renew(reason, epoch, watching))
      }
      if (epoch !== this.epoch) return
      this.set({ status: { ...status, at: now() }, unreachable: false, step: 'start' })
      await this.readRole(epoch, watching)
      await this.settleRequests(status, epoch)
      await this.save({ teamName: status.teamName, agentCount: status.agents.length }, epoch)
    } catch (error) {
      if (epoch !== this.epoch) return
      if (error instanceof ControlRoomError && error.kind === 'notOnRoster')
        return this.set({ step: 'notOnRoster', refusedDid: stored.personaDid, status: undefined, unreachable: false })
      this.set({ unreachable: true })
      // A request runs out whether or not the room can be reached.
      this.expireRequests()
    }
  }

  private async readRole(epoch: number, watching: boolean) {
    if (this.state.role || !this.stored || !this.session) return
    const role = await getRole(this.deps, this.stored, this.session.accessToken, watching).catch(() => undefined)
    if (role && epoch === this.epoch) this.set({ role, lastRole: role })
  }

  // Pause and resume (J1, J2)

  private setRequest(agentId: string, request: AgentRequest | undefined) {
    const requests: Record<string, AgentRequest> = { ...this.state.requests }
    if (request) requests[agentId] = request
    else delete requests[agentId]
    this.set({ requests })
  }

  public dismissRequest(agentId: string) {
    if (this.state.requests?.[agentId]?.stage === 'failed') this.setRequest(agentId, undefined)
  }

  /**
   * "Pause" (no step-up) or "Resume" (after the app's step-up) for the agent on the screen: the VTA signs, the service
   * takes it. Nothing is sent when the step-up is cancelled or the VTA does not sign in time. `signInReason` is what a
   * sign-in says, should the read after a received request find the session ended.
   */
  public async request(action: AgentAction, agentId: string, reason: string, signInReason = reason): Promise<void> {
    const ports = this.ports
    const stored = this.stored
    const busy = this.state.requests?.[agentId]
    // A pause nobody has answered may be sent again.
    const again = action === 'pause' && !!busy && canPauseAgain(busy, this.now())
    if (!ports || !stored || !isControlRoomEnabled() || (busy && busy.stage !== 'failed' && !again)) return
    if (!CONTROL_ROOM_TYPE_AUTHORITY) return
    if (!this.state.status?.agents.some((a) => a.id === agentId)) return
    const epoch = this.epoch
    const gone = () => epoch !== this.epoch || !isControlRoomEnabled()
    const fail = (notice: RequestNotice) => {
      if (epoch === this.epoch) this.setRequest(agentId, { action, stage: 'failed', notice })
    }
    this.setRequest(agentId, { action, stage: 'asking' })
    try {
      if (action === 'resume') {
        const owner = await this.confirmOwner(reason)
        if (gone()) return this.abandon(agentId, epoch)
        if (!owner.ok) return fail({ kind: notConfirmed(owner) })
      }
      this.setRequest(agentId, { action, stage: 'sending' })
      // A resume dated ahead of this phone's clock could be held back and undo a later pause: the service's clock may
      // only move it back. A pause can only halt, so it follows that clock both ways.
      const at = action === 'resume' ? Math.min(this.now(), (ports.now ?? Date.now)()) : this.now()
      const document = agentRequest(action, agentId, stored.personaDid, stored, at)
      const signed = await signRequest(document, stored, ports.signer(stored.personaDid), gone)
      if (gone()) return this.abandon(agentId, epoch)
      if (signed === 'expired') return fail({ kind: 'expired' })
      const id = document.id as string
      const issuedAt = Date.parse(document.issuedAt as string)
      let outcome: RequestOutcome
      try {
        outcome = await sendRequest(this.deps, stored, signed)
      } catch {
        // The reply was lost, and the request may not have been: ask once.
        const known = await this.askAbout(id, agentId, action)
        if (!known) return fail({ kind: 'unreachable', maybeSent: true })
        outcome = known.kind === 'received' ? { kind: 'received' } : known
      }
      if (epoch !== this.epoch) return
      if (outcome.kind !== 'received') return fail(noticeOf(outcome, issuedAt))
      const sentAt = this.now()
      const until = sentAt + requestLife(action)
      this.setRequest(agentId, { action, stage: 'received', id, issuedAt, sentAt, until })
      await this.followRequest(agentId, epoch)
      // The service counts neither a signed request nor asking after one as use: this read is what says a person is here.
      await this.refresh(signInReason)
    } catch (error) {
      const kind = error instanceof ControlRoomError && error.kind === 'notSigned' ? 'notSigned' : 'unreachable'
      fail({ kind })
    }
  }

  /** Switched off before anything was sent. */
  private abandon(agentId: string, epoch: number) {
    if (epoch === this.epoch) this.setRequest(agentId, undefined)
  }

  private async askAbout(id: string, agentId: string, action: AgentAction): Promise<RequestOutcome | undefined> {
    if (!this.stored || !this.session) return undefined
    return getRequest(this.deps, this.stored, this.session.accessToken, id, agentId, action).catch((error: unknown) => {
      // The next read renews it, and asks again.
      if (error instanceof ControlRoomError && error.kind === 'sessionEnded' && this.session)
        this.session = { ...this.session, accessExpiresAt: 0 }
      return undefined
    })
  }

  /** A request can be refused after it is received (no such run), and only the runner knows what became of it. */
  private async followRequest(agentId: string, epoch: number) {
    const sent = this.state.requests?.[agentId]
    // The runner's first answer stands: there is nothing more to ask for.
    if (sent?.stage !== 'received' || !sent.id || sent.result) return
    const outcome = await this.askAbout(sent.id, agentId, sent.action)
    if (epoch !== this.epoch || this.state.requests?.[agentId]?.id !== sent.id || !outcome) return
    const { action } = sent
    if (outcome.kind !== 'received')
      return this.setRequest(agentId, { action, stage: 'failed', notice: noticeOf(outcome, sent.issuedAt) })
    const { result } = outcome
    if (!result) return
    if (notTakenUp(action, result)) {
      const notice = noticeOf({ kind: 'noEffect', pausedAt: result.pausedAt }, sent.issuedAt)
      return this.setRequest(agentId, { action, stage: 'failed', notice })
    }
    this.setRequest(agentId, { ...sent, result })
  }

  /**
   * A received request is done with when the status shows its result or the agent has gone. So is one that ran out: the
   * runner may have acted and its answer been lost or late, and "may still be running" must not stand beside "Paused".
   */
  private async settleRequests(status: ControlRoomStatus, epoch: number) {
    for (const [agentId, sent] of Object.entries(this.state.requests ?? {})) {
      if (epoch !== this.epoch) return
      // Changed while another was being asked about, such as sent again: left to the next read.
      if (this.state.requests?.[agentId] !== sent) continue
      const untilShown = !!sent.notice && UNTIL_SHOWN.includes(sent.notice.kind)
      if (sent.stage !== 'received' && !untilShown) continue
      const agent = status.agents.find((a) => a.id === agentId)
      const done = !!agent && (agent.word === 'Paused') === (sent.action === 'pause')
      if (!agent || done) this.setRequest(agentId, undefined)
      else await this.followRequest(agentId, epoch)
    }
    if (epoch === this.epoch) this.expireRequests()
  }

  /** Past its time a request is said to be so, never dropped. A pause the runner is carrying out is kept. */
  private expireRequests() {
    for (const [agentId, sent] of Object.entries(this.state.requests ?? {})) {
      const { action, stage, result, until } = sent
      if (stage !== 'received' || (until as number) > this.deps.now()) continue
      if (action === 'pause' && result?.state === 'pausing') continue
      this.setRequest(agentId, { action, stage: 'failed', notice: { kind: result ? 'notShown' : 'noAnswer' } })
    }
  }

  /** `auth/refresh` with `K_k`; when the session has ended, sign in again through the VTA. */
  private async renew(reason: string, epoch: number, watching: boolean): Promise<Renewed> {
    const ports = this.ports as ControlRoomPorts
    const stored = this.stored as StoredControlRoom
    const key = sessionKeyFrom(stored.sessionSecret)
    const gone = () => epoch !== this.epoch || !isControlRoomEnabled()
    let session: ControlRoomSession
    let signedIn = false
    try {
      session = await refreshSession(this.deps, stored, stored.personaDid, key, stored.refreshToken, watching)
    } catch (error) {
      if (!(error instanceof ControlRoomError) || error.kind !== 'sessionEnded' || gone()) throw error
      this.session = undefined
      try {
        // A service can end each session it gives: one unasked-for prompt, then "Try again".
        if (this.prompted) throw error
        this.prompted = true
        if (!(await this.confirmOwner(reason)).ok || gone()) throw error
        session = await authenticate(this.deps, stored, stored.personaDid, key, ports.signer(stored.personaDid), gone)
        signedIn = true
      } catch (failure) {
        if (epoch === this.epoch) this.signInStopped = true
        throw failure
      }
    }
    if (epoch !== this.epoch) throw new ControlRoomError('cancelled')
    this.session = session
    // The token rotates: keep the new one before anything else can fail.
    await this.save({ refreshToken: session.refreshToken, sessionId: session.sessionId ?? stored.sessionId }, epoch)
    return { session, signedIn }
  }
}

export const controlRoom = new ControlRoomController()
