/**
 * Which push path a build carries. Both are off unless the build says so.
 *
 * - `gateway`: the build names a push gateway (`PUSH_GATEWAY_URL`), the design
 *   of docs/plans/push-notifications-plan.md. It wins when both are set.
 * - `relay`: relay-native push (`PUSH_RELAY_NATIVE=true`), a temporary measure
 *   for tester builds: the message relay is given this phone's Firebase token
 *   and sends the notification itself (relayPush.ts). The relay then sees both
 *   messages and devices, which the gateway design keeps apart
 *   (docs/plans/push-notifications-plan/2026-12-08-bam.md).
 * - `off`: no prompt, no Settings switch, nothing registered.
 */
export type PushMode = 'gateway' | 'relay' | 'off'

export function pushMode(config: { PUSH_GATEWAY_URL?: string; PUSH_RELAY_NATIVE?: string }): PushMode {
  if (config.PUSH_GATEWAY_URL?.trim()) return 'gateway'
  return config.PUSH_RELAY_NATIVE?.trim() === 'true' ? 'relay' : 'off'
}
