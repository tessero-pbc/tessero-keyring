/**
 * The switch for agent payments (plan agent-payments-plan.md §3.1): off by default, turned on from Settings →
 * Developer options → "Agent payments (test)", saved by the app, and only ever turned off for everyone by a release,
 * whatever was saved.
 *
 * It is a switch of its own, not `vtcApproverFlag`: turning payments on never turns on the administrators' step-up
 * approver. `gate.ts` and `withIdentityAgent` take the switch of the use that calls them.
 *
 * It fails closed: anything but `true` reads as off.
 *
 * @module trust-tasks/payments/agentPaymentsSwitch
 */

/** A release sets `off` to `true` to turn agent payments off for everyone. Tests that flip it must put it back. */
export const AGENT_PAYMENTS_REMOTE_OFF: { off: boolean } = { off: false }

let developerOn = false

/** Turn agent payments on or off (the Developer options row, and the saved setting at start-up). */
export function setAgentPaymentsEnabled(enabled: boolean): void {
  developerOn = enabled === true
}

/** Whether agent payments are on now: the developer setting, unless a release turned them off. */
export function isAgentPaymentsOn(): boolean {
  return developerOn && AGENT_PAYMENTS_REMOTE_OFF.off === false
}

/** Whether a release has turned agent payments off, whatever the setting says (E1 shows the row greyed). */
export const isAgentPaymentsKilled = (): boolean => AGENT_PAYMENTS_REMOTE_OFF.off !== false
