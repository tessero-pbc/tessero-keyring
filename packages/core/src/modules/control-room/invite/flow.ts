/**
 * Flow E, inviting an agent (plan §3.16, §6.3, step 7.24): the agent's code, the limits, the VDC signed by the person's
 * VTA and posted to the service, then the VTA's consent request for the service's HCP grant: approve it, elect that it is
 * kept, and leave the passkey confirmation to the board. One flow serves one visit of the screen.
 *
 * @module control-room/invite/flow
 */
import type { HcpApprovalSource } from '../../connected-agents/hcp/approvals'
import { callHcp, HcpVtaPort } from '../../connected-agents/hcp/vtaPort'
import { issueVdc, SignedVdc, UnsignedVdc, VDC_MAX_VALIDITY_MS } from '../../connected-agents/vdc'
import type { OwnerConfirmation } from '../../trust-tasks/module/vtaOwner'
import type { ControlRoomService, FetchLike } from '../code'
import { isControlRoomEnabled } from '../controlRoomFlag'

import { getPlans, Grant, InvitePlan, postInvitation } from './api'
import { CodeProblem, Invitation, readInvitationCode } from './code'
import { findInvitationConsent, InvitationConsent, readInvitationConsent } from './consent'
import { invitationVdc, MAX_CLAIMS } from './vdc'

export const HCP_GRANTS_ELECT = 'https://trusttasks.org/spec/hcp/grants/elect/0.1'
/** How long the consent request is waited for (§6.3, "Waiting for approval"). */
export const CONSENT_WAIT_MS = 60 * 1000
/** A VTA that has not signed by now: nothing is posted. */
export const VDC_SIGN_TIMEOUT_MS = 30 * 1000
export const ELECT_TRIES = 4
export const ELECT_RETRY_MS = 2000
/** The service's words for a code or credential past its time. */
const EXPIRED_WORDS = 'This invitation has expired.'

export interface InviteAccess {
  deps: { fetch: FetchLike; now: () => number }
  service: ControlRoomService
  accessToken: string
  personaDid: string
}

export interface InvitePorts {
  access: () => Promise<InviteAccess>
  confirmOwner: (reason: string) => Promise<OwnerConfirmation>
  signVdc: (personaDid: string, unsigned: UnsignedVdc, aborted: () => boolean) => Promise<SignedVdc>
  approvals: HcpApprovalSource
  /** Tasks to the VTA that holds the grant, as the person's Management Client. */
  vtaPort: (vtaDid: string) => HcpVtaPort
}

export interface InviteForm {
  invitation: Invitation
  plans: InvitePlan[]
  planId: string
  /** Ticked step ids. */
  steps: string[]
  merge: boolean
  until: number
}

/** What the approve screen says, and what was signed. */
export interface InviteSummary {
  agent: string
  runner: string
  developer: Invitation['developer']
  planId: string
  planName: string
  /** "7.18–7.20, 7.22" */
  steps: string
  merge: boolean
  until: number
}

export type InviteNotice =
  | 'cancelled'
  | 'notConfirmed'
  | 'noDeviceLock'
  | 'notSigned'
  | 'unreachable'
  | 'noSteps'
  | 'tooMany'

export type InviteState =
  | { step: 'start' }
  | { step: 'reading' }
  | { step: CodeProblem }
  | { step: 'noPlans' }
  | { step: 'form'; form: InviteForm; notice?: InviteNotice }
  | { step: 'signing' }
  | { step: 'waiting' }
  | { step: 'notArrived' }
  | { step: 'approve'; summary: InviteSummary; hcp: boolean; notice?: InviteNotice }
  | { step: 'approving'; summary: InviteSummary }
  /** `kept`: the grant lasts as long as the invitation, or at most `until`, or the invitation has no grant. */
  | { step: 'done'; summary: InviteSummary; kept: 'kept' | 'temporary' | 'withoutHcp'; until: number }
  | { step: 'declined' }
  | { step: 'failed'; why: 'refused' | 'grantEnded' | 'askedTooMuch' | 'notApproved' | 'unreachable'; detail?: string }

/** Ticked steps as ranges of neighbours in the plan: "7.18–7.20, 7.22". */
export function stepRanges(plan: InvitePlan, ticked: string[]): string {
  const runs: string[][] = []
  let open = false
  for (const step of plan.order) {
    const on = ticked.includes(step)
    if (on && open) runs[runs.length - 1].push(step)
    else if (on) runs.push([step])
    open = on
  }
  return runs.map((run) => (run.length > 2 ? `${run[0]}–${run[run.length - 1]}` : run.join(', '))).join(', ')
}

/** The ends offered: the last second of each of the next days, the seventh capped at 7 days from now. */
export function untilChoices(now: number): number[] {
  const last = now + VDC_MAX_VALIDITY_MS
  const days = Array.from({ length: 8 }, (_, i) => {
    // By the calendar, not by 24 hours: a day the clocks change is not 24 hours long.
    const end = new Date(now)
    end.setDate(end.getDate() + i)
    return Math.min(end.setHours(23, 59, 59, 0), last)
  })
  // Today's end is offered only while it is more than an hour away.
  return [...new Set(days)].filter((at) => at - now > 60 * 60 * 1000)
}

/** The plan's deadline when it is within reach, else the longest (§6.3). */
export function defaultUntil(plan: InvitePlan, now: number): number {
  const choices = untilChoices(now)
  const deadline = plan.deadline ? Date.parse(`${plan.deadline}T23:59:59`) : NaN
  return choices.find((at) => at >= deadline) ?? choices[choices.length - 1]
}

const notConfirmed = (owner: OwnerConfirmation): InviteNotice =>
  owner.reason === 'unavailable' ? 'noDeviceLock' : owner.reason === 'failed' ? 'notConfirmed' : 'cancelled'

export class InviteFlow {
  private state: InviteState = { step: 'start' }
  private listeners = new Set<() => void>()
  /** Moves on when the person cancels or leaves: work begun before then changes nothing. */
  private run = 0
  private code = ''
  private sent?: { vdc: SignedVdc; summary: InviteSummary; access: InviteAccess }
  private grant?: Grant
  private consent?: InvitationConsent
  private stopWaiting?: () => void

  public constructor(
    private readonly ports: InvitePorts,
    private readonly now: () => number = Date.now
  ) {}

  public getState = (): InviteState => this.state

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private set(state: InviteState) {
    this.state = state
    this.listeners.forEach((listener) => listener())
  }

  private stale = (run: number) => () => run !== this.run || !isControlRoomEnabled()

  /** "Scan again": back to the start, with nothing kept. */
  public restart() {
    this.run++
    this.stop()
    this.sent = this.grant = this.consent = undefined
    this.code = ''
    this.set({ step: 'start' })
  }

  /** Leaving the screen. A request left on the approve screen is declined, never left to be approved unread. */
  public dispose() {
    if (this.state.step === 'approve') void this.deny()
    this.run++
    this.stop()
  }

  private stop() {
    this.stopWaiting?.()
    this.stopWaiting = undefined
  }

  // E1: the code and the limits

  public async readCode(text: string): Promise<void> {
    if (!isControlRoomEnabled()) return
    const run = ++this.run
    const gone = this.stale(run)
    this.set({ step: 'reading' })
    const read = readInvitationCode(text, this.now())
    if ('problem' in read) return this.set({ step: read.problem })
    try {
      const { deps, service, accessToken } = await this.ports.access()
      const plans = await getPlans(deps, service, accessToken)
      if (gone()) return
      if (!plans.length) return this.set({ step: 'noPlans' })
      this.code = text.trim()
      const [plan] = plans
      this.set({
        step: 'form',
        form: {
          invitation: read,
          plans,
          planId: plan.id,
          steps: [],
          merge: false,
          until: defaultUntil(plan, this.now()),
        },
      })
    } catch {
      if (!gone()) this.set({ step: 'failed', why: 'unreachable' })
    }
  }

  private edit(patch: (form: InviteForm) => Partial<InviteForm>) {
    if (this.state.step === 'form') this.set({ step: 'form', form: { ...this.state.form, ...patch(this.state.form) } })
  }

  public choosePlan(planId: string) {
    this.edit((form) => {
      const plan = form.plans.find((p) => p.id === planId)
      if (!plan || planId === form.planId) return {}
      return { planId, steps: [], merge: false, until: defaultUntil(plan, this.now()) }
    })
  }

  public toggleStep(step: string) {
    this.edit((form) => ({
      steps: form.steps.includes(step) ? form.steps.filter((s) => s !== step) : [...form.steps, step],
    }))
  }

  public setMerge(merge: boolean) {
    this.edit(() => ({ merge }))
  }

  public setUntil(until: number) {
    this.edit(() => ({ until }))
  }

  // E1 → E2: sign the limits, post them, wait for the consent request

  /** "Continue": the app's step-up, the VTA's signature over the VDC, then the invitation. */
  public async submit(reason: string): Promise<void> {
    if (this.state.step !== 'form' || !isControlRoomEnabled()) return
    const { form } = this.state
    const back = (notice: InviteNotice) => this.set({ step: 'form', form, notice })
    const plan = form.plans.find((p) => p.id === form.planId) as InvitePlan
    const nodes = plan.steps.filter((s) => form.steps.includes(s.step)).flatMap((s) => s.nodes)
    if (!nodes.length) return back('noSteps')
    if (nodes.length > MAX_CLAIMS) return back('tooMany')
    const run = ++this.run
    const gone = this.stale(run)
    this.set({ step: 'signing' })
    const owner = await this.ports.confirmOwner(reason)
    if (gone()) return
    if (!owner.ok) return back(notConfirmed(owner))
    let access: InviteAccess
    try {
      access = await this.ports.access()
    } catch {
      return gone() ? undefined : back('unreachable')
    }
    let vdc: SignedVdc
    try {
      const unsigned = invitationVdc({
        personaDid: access.personaDid,
        agent: form.invitation.agent,
        plan: plan.id,
        nodes,
        merge: form.merge,
        until: form.until,
        now: this.now(),
        serviceDid: access.service.serviceDid,
      })
      vdc = await this.sign(access.personaDid, unsigned, gone)
    } catch {
      return gone() ? undefined : back('notSigned')
    }
    if (gone()) return
    const { agent, runner, developer } = form.invitation
    this.sent = {
      vdc,
      access,
      summary: {
        agent,
        runner,
        developer,
        planId: plan.id,
        planName: plan.name,
        steps: stepRanges(plan, form.steps),
        merge: form.merge,
        until: Date.parse(vdc.validUntil),
      },
    }
    await this.post(run)
  }

  private async sign(personaDid: string, unsigned: UnsignedVdc, gone: () => boolean): Promise<SignedVdc> {
    let late = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        late = true
        reject(new Error('the VTA did not sign in time'))
      }, VDC_SIGN_TIMEOUT_MS)
    })
    try {
      const signer = { sign: (document: UnsignedVdc) => this.ports.signVdc(personaDid, document, () => late || gone()) }
      return await Promise.race([issueVdc(unsigned, signer), timeout])
    } finally {
      clearTimeout(timer)
    }
  }

  /** "Try again": the same code and credential once more. */
  public async retry(): Promise<void> {
    if (this.state.step !== 'notArrived' || !isControlRoomEnabled()) return
    const run = ++this.run
    // The wait may have outlasted the access token: take the session as it is now.
    const access = await this.ports.access().catch(() => undefined)
    if (run !== this.run) return
    if (access && this.sent && access.personaDid === this.sent.access.personaDid) this.sent = { ...this.sent, access }
    await this.post(run)
  }

  private async post(run: number) {
    const gone = this.stale(run)
    const { vdc, access, summary } = this.sent as NonNullable<InviteFlow['sent']>
    this.stop()
    this.set({ step: 'waiting' })
    const read = readInvitationCode(this.code, this.now())
    if ('problem' in read) return this.set({ step: read.problem })
    let proposed
    try {
      proposed = await postInvitation(access.deps, access.service, this.code, vdc, access.accessToken)
    } catch {
      return gone() ? undefined : this.set({ step: 'failed', why: 'unreachable' })
    }
    if (gone()) return
    if ('refusal' in proposed)
      return this.set(
        proposed.code === 'expired' || proposed.refusal === EXPIRED_WORDS
          ? { step: 'expired' }
          : { step: 'failed', why: 'refused', detail: proposed.code }
      )
    const grant = proposed.hcp
    this.grant = grant
    if (!grant) return this.set({ step: 'approve', summary, hcp: false })
    if (grant.state === 'ended') return this.set({ step: 'failed', why: 'grantEnded', detail: grant.reason })
    if (grant.state === 'granted')
      return this.set({
        step: 'done',
        summary,
        kept: grant.persistent ? 'kept' : 'temporary',
        until: Math.min(summary.until, Date.parse(grant.until ?? '') || summary.until),
      })
    this.waitForConsent(grant, summary, run)
  }

  /** The consent request may be here already, or come within a minute. */
  private waitForConsent(grant: Grant, summary: InviteSummary, run: number) {
    const gone = this.stale(run)
    const look = () => {
      if (gone() || this.state.step !== 'waiting') return
      const approval = findInvitationConsent(this.ports.approvals.list(), grant, this.now())
      if (!approval) return
      this.stop()
      this.consent = readInvitationConsent(approval, grant, this.now())
      if (this.consent) return this.set({ step: 'approve', summary, hcp: true })
      void this.ports.approvals
        .decide(approval.id, 'deny', 'not an invitation request', { skipHook: true })
        .catch(() => undefined)
      this.set({ step: 'failed', why: 'askedTooMuch' })
    }
    const unsubscribe = this.ports.approvals.subscribe(look)
    const timer = setTimeout(() => {
      this.stop()
      if (!gone() && this.state.step === 'waiting') this.set({ step: 'notArrived' })
    }, CONSENT_WAIT_MS)
    this.stopWaiting = () => {
      unsubscribe()
      clearTimeout(timer)
    }
    look()
  }

  // E2: approve or decline

  private async deny() {
    if (!this.consent) return
    await this.ports.approvals.decide(this.consent.id, 'deny', 'declined', { skipHook: true }).catch(() => undefined)
  }

  public async decline(): Promise<void> {
    if (this.state.step !== 'approve') return
    this.run++
    const denied = this.deny()
    this.set({ step: 'declined' })
    await denied
  }

  /** "Approve": the grant, then the election that keeps it. The phone's owner check runs inside `decide`. */
  public async approve(): Promise<void> {
    if (this.state.step !== 'approve' || !isControlRoomEnabled()) return
    const { summary, hcp } = this.state
    if (!hcp) return this.set({ step: 'done', summary, kept: 'withoutHcp', until: summary.until })
    const consent = this.consent as InvitationConsent
    const grant = this.grant as Grant
    const run = ++this.run
    const gone = this.stale(run)
    this.set({ step: 'approving', summary })
    const status = () => this.ports.approvals.list().find((a) => a.id === consent.id)?.status
    try {
      if (status() === 'pending')
        await this.ports.approvals.decide(consent.id, 'approve', undefined, { skipHook: true })
    } catch {
      if (gone()) return
      // Still waiting: the owner check did not pass and nothing was sent. Otherwise it was sent and not taken in time.
      if (status() === 'pending') this.set({ step: 'approve', summary, hcp, notice: 'notConfirmed' })
      else this.set({ step: 'failed', why: 'notApproved' })
      return
    }
    if (status() !== 'approved') return gone() ? undefined : this.set({ step: 'failed', why: 'notApproved' })
    // Approved: the election follows even if the person has left, or the grant would end in a day.
    const kept = consent.persistenceOffered && (await this.elect(grant))
    if (gone()) return
    const until = kept ? summary.until : Math.min(summary.until, Date.parse(consent.temporaryUntil))
    this.set({ step: 'done', summary, kept: kept ? 'kept' : 'temporary', until })
  }

  private async elect(grant: Grant): Promise<boolean> {
    for (let attempt = 1; ; attempt++) {
      let outcome
      try {
        outcome = await callHcp(this.ports.vtaPort(grant.vta), HCP_GRANTS_ELECT, {
          requestThreadId: grant.thread,
          grantType: 'persistent',
        })
      } catch {
        return false
      }
      if (outcome.ok) return true
      // The VTA may still be taking the approval in; anything else it refuses stays refused.
      const again = 'unreachable' in outcome || ('refused' in outcome && outcome.refused.endsWith(':notAwaiting'))
      if (!again || attempt >= ELECT_TRIES) return false
      await new Promise((resolve) => setTimeout(resolve, ELECT_RETRY_MS))
    }
  }
}
