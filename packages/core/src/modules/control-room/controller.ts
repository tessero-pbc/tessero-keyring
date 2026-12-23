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
  /** A re-sign-in the person turned down is not asked again by the 15 s poll. */
  private signInDeclined = false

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
    this.signInDeclined = false
    this.connectRun++
    this.state = INITIAL
    this.listeners.forEach((listener) => listener())
  }

  private async fetch(url: string, init?: RequestInit): Promise<Response> {
    if (!isControlRoomEnabled() || !this.ports) throw new Error('the control room is switched off')
    return this.ports.fetch(url, init)
  }

  private get deps() {
    return { fetch: this.fetch.bind(this), now: this.ports?.now ?? Date.now }
  }

  /** Read the stored connection. Sends nothing. */
  public async load(ports: ControlRoomPorts): Promise<void> {
    this.ports = ports
    if (this.state.loaded) return
    const stored = await ports.store.read().catch(() => undefined)
    // A connection whose identity is no longer on this phone (a reset wallet) is not one.
    const mine = stored && (await ports.identities().catch(() => [])).some((i) => i.did === stored.personaDid)
    if (this.state.loaded) return
    this.stored = mine ? stored : undefined
    this.set({ loaded: true, connection: this.connectionOf(this.stored) })
  }

  private connectionOf(stored?: StoredControlRoom): ControlRoomState['connection'] {
    return stored && { origin: stored.origin, teamName: stored.teamName, agentCount: stored.agentCount }
  }

  private async save(patch: Partial<StoredControlRoom>) {
    if (!this.stored) return
    this.stored = { ...this.stored, ...patch }
    this.set({ connection: this.connectionOf(this.stored) })
    await this.ports?.store.write(this.stored)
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
        ports.signer(pending.chosen)
      )
      if (run !== this.connectRun) return
      this.stored = {
        ...pending.service,
        personaDid: pending.chosen,
        sessionSecret: TypedArrayEncoder.toBase58(secret),
        refreshToken: session.refreshToken,
      }
      this.session = session
      this.signInDeclined = false
      await ports.store.write(this.stored)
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
    if (asked) this.signInDeclined = false
    if (!this.stored || !isControlRoomEnabled()) return Promise.resolve()
    if (!this.reading) {
      this.set({ refreshing: true })
      this.reading = this.read(reason).finally(() => {
        this.reading = undefined
        this.set({ refreshing: false })
      })
    }
    return this.reading
  }

  private async read(reason: string): Promise<void> {
    const stored = this.stored as StoredControlRoom
    const now = this.deps.now
    try {
      let session = this.session
      if (!session || session.accessExpiresAt - EARLY_MS <= now()) session = await this.renew(reason)
      let status: ControlRoomStatus
      try {
        status = await getAgents(this.deps, stored, session.accessToken)
      } catch (error) {
        if (!(error instanceof ControlRoomError) || error.kind !== 'sessionEnded') throw error
        session = await this.renew(reason)
        status = await getAgents(this.deps, stored, session.accessToken)
      }
      this.set({ status: { ...status, at: now() }, unreachable: false, step: 'start' })
      await this.save({ teamName: status.teamName, agentCount: status.agents.length })
    } catch (error) {
      if (error instanceof ControlRoomError && error.kind === 'notOnRoster')
        return this.set({ step: 'notOnRoster', refusedDid: stored.personaDid, status: undefined, unreachable: false })
      this.set({ unreachable: true })
    }
  }

  /** `auth/refresh` with `K_k`; when the session has ended, sign in again through the VTA. */
  private async renew(reason: string): Promise<ControlRoomSession> {
    const ports = this.ports as ControlRoomPorts
    const stored = this.stored as StoredControlRoom
    const key = sessionKeyFrom(stored.sessionSecret)
    let session: ControlRoomSession
    try {
      session = await refreshSession(this.deps, stored, stored.personaDid, key, stored.refreshToken)
    } catch (error) {
      if (!(error instanceof ControlRoomError) || error.kind !== 'sessionEnded') throw error
      this.session = undefined
      if (this.signInDeclined) throw error
      const owner = await ports.confirmOwner(reason)
      if (!owner.ok) {
        this.signInDeclined = true
        throw error
      }
      session = await authenticate(this.deps, stored, stored.personaDid, key, ports.signer(stored.personaDid))
    }
    this.session = session
    // The token rotates: keep the new one before anything else can fail.
    await this.save({ refreshToken: session.refreshToken })
    return session
  }
}

export const controlRoom = new ControlRoomController()
