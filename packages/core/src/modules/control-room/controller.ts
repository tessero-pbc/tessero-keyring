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
  refreshSession,
} from './client'
import { ControlRoomService, FetchLike, resolveControlRoom } from './code'
import { isControlRoomEnabled } from './controlRoomFlag'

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
export type ConnectNotice = 'cancelled' | 'noDeviceLock' | 'notSigned' | 'unreachable'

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
}

interface Renewed {
  session: ControlRoomSession
  /** The person was asked and the VTA signed, rather than a silent refresh. */
  signedIn: boolean
}

const INITIAL: ControlRoomState = { loaded: false, step: 'start', unreachable: false, refreshing: false }

/** Renew an access token this long before it runs out. */
const EARLY_MS = 60 * 1000

const sessionKeyFrom = (secret: string) => newThrowawayKey(TypedArrayEncoder.fromBase58(secret))

export class ControlRoomController {
  private state: ControlRoomState = INITIAL
  private listeners = new Set<() => void>()
  private ports?: ControlRoomPorts
  private stored?: StoredControlRoom
  private session?: ControlRoomSession
  private reading?: Promise<void>
  private connectRun = 0
  /** Moves on when what is in memory is forgotten: work begun before then stores and shows nothing. */
  private epoch = 0
  private writes: Promise<unknown> = Promise.resolve()
  /** A re-sign-in that failed, or whose new session was refused, is not tried again until "Try again". */
  private signInStopped = false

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
    this.connectRun++
    this.epoch++
    this.state = INITIAL
    this.listeners.forEach((listener) => listener())
  }

  /** "Disconnect", and a wipe of the wallet: the Keychain item and everything in memory. Sends nothing. */
  public async disconnect(store: ControlRoomStore | undefined = this.ports?.store): Promise<void> {
    // Stop work in flight first, so that nothing is written back after the Keychain is cleared.
    this.connectRun++
    this.epoch++
    this.reading = undefined
    this.set({ refreshing: false })
    await this.queueWrite(async () => store?.clear())
    this.reset()
    this.set({ loaded: true })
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

  private get deps() {
    return { fetch: this.fetch.bind(this), now: this.ports?.now ?? Date.now }
  }

  /** Read the stored connection. Sends nothing. Other ports are another wallet: what was read is read again. */
  public async load(ports: ControlRoomPorts): Promise<void> {
    if (this.ports && this.ports !== ports) this.reset()
    this.ports = ports
    if (this.state.loaded) return
    const epoch = this.epoch
    const stored = await ports.store.read().catch(() => undefined)
    // A connection whose identity is no longer on this phone (a reset wallet) is not one.
    const mine = stored && (await ports.identities().catch(() => [])).some((i) => i.did === stored.personaDid)
    if (this.state.loaded || epoch !== this.epoch) return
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
    const owner = await ports.confirmOwner(reason)
    if (run !== this.connectRun) return
    if (!owner.ok)
      return this.set({ step: 'confirm', notice: owner.reason === 'unavailable' ? 'noDeviceLock' : 'cancelled' })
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
      }
      this.session = session
      this.signInStopped = false
      const epoch = this.epoch
      await this.persist(this.stored, epoch)
      if (epoch !== this.epoch) return
      this.set({
        step: 'start',
        pending: undefined,
        status: undefined,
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

  /** `GET /agents`, renewing or re-making the session as needed. One read at a time. */
  public refresh(reason: string, asked = false): Promise<void> {
    if (asked) this.signInStopped = false
    if (!this.stored || this.signInStopped || !isControlRoomEnabled()) return Promise.resolve()
    if (!this.reading) {
      this.set({ refreshing: true })
      const reading: Promise<void> = this.read(reason).finally(() => {
        if (this.reading !== reading) return
        this.reading = undefined
        this.set({ refreshing: false })
      })
      this.reading = reading
    }
    return this.reading
  }

  private async read(reason: string): Promise<void> {
    const stored = this.stored as StoredControlRoom
    const now = this.deps.now
    const epoch = this.epoch
    try {
      const ended = (error: unknown) => error instanceof ControlRoomError && error.kind === 'sessionEnded'
      const agents = async ({ session, signedIn }: Renewed): Promise<ControlRoomStatus> => {
        try {
          return await getAgents(this.deps, stored, session.accessToken)
        } catch (error) {
          // Refused straight after a sign-in: signing in again would ask the person on every poll.
          if (signedIn && ended(error) && epoch === this.epoch) this.signInStopped = true
          throw error
        }
      }
      const session = this.session
      const current =
        !session || session.accessExpiresAt - EARLY_MS <= now()
          ? await this.renew(reason, epoch)
          : { session, signedIn: false }
      let status: ControlRoomStatus
      try {
        status = await agents(current)
      } catch (error) {
        if (!ended(error) || current.signedIn) throw error
        status = await agents(await this.renew(reason, epoch))
      }
      if (epoch !== this.epoch) return
      this.set({ status: { ...status, at: now() }, unreachable: false, step: 'start' })
      await this.save({ teamName: status.teamName, agentCount: status.agents.length }, epoch)
    } catch (error) {
      if (epoch !== this.epoch) return
      if (error instanceof ControlRoomError && error.kind === 'notOnRoster')
        return this.set({ step: 'notOnRoster', refusedDid: stored.personaDid, status: undefined, unreachable: false })
      this.set({ unreachable: true })
    }
  }

  /** `auth/refresh` with `K_k`; when the session has ended, sign in again through the VTA. */
  private async renew(reason: string, epoch: number): Promise<Renewed> {
    const ports = this.ports as ControlRoomPorts
    const stored = this.stored as StoredControlRoom
    const key = sessionKeyFrom(stored.sessionSecret)
    const gone = () => epoch !== this.epoch || !isControlRoomEnabled()
    let session: ControlRoomSession
    let signedIn = false
    try {
      session = await refreshSession(this.deps, stored, stored.personaDid, key, stored.refreshToken)
    } catch (error) {
      if (!(error instanceof ControlRoomError) || error.kind !== 'sessionEnded' || gone()) throw error
      this.session = undefined
      try {
        if (!(await ports.confirmOwner(reason)).ok || gone()) throw error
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
    await this.save({ refreshToken: session.refreshToken }, epoch)
    return { session, signedIn }
  }
}

export const controlRoom = new ControlRoomController()
