/**
 * The developer switch for the Control room screens (docs/plans/agent-control-room-plan.md §3.20). Off by default, in
 * every build. While it is off Tessero Keyring shows no Control room row or screen and sends the service nothing.
 * Turning it off keeps the stored connection.
 *
 * A module-level switch, like `d63Flag`, with listeners so a screen already mounted follows it without a restart.
 *
 * @module control-room/controlRoomFlag
 */

let enabled = false
const listeners = new Set<() => void>()

export function setControlRoomEnabled(value: boolean): void {
  if (enabled === value) return
  enabled = value
  listeners.forEach((listener) => listener())
}

export function isControlRoomEnabled(): boolean {
  return enabled
}

export function subscribeControlRoomEnabled(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
