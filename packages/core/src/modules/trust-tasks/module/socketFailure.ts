/**
 * Why the message service's websocket did not open, as far as the phone can tell. Pure: the screens' wording
 * (`plainError`) reads what the transport writes here, without importing the transport.
 *
 * @module trust-tasks/module/socketFailure
 */

/**
 * The HTTP status a refused upgrade was answered with, in the platform's own words: OkHttp 4.9/4.12 (Android,
 * `RealWebSocket.checkUpgradeSuccessful`) and SocketRocket 0.7.1 (iOS, `_HTTPHeadersDidFinish`).
 */
const UPGRADE_STATUS = /Expected HTTP 101 response but was '(\d{3})|bad response code from server: (\d{3})/i

/**
 * The reason a socket failed to open, as it goes into the error's message. A refused upgrade is cut down to its
 * status: the reason phrase ("Forbidden", "Unauthorized") is the words the agent's own refusals are recognised by
 * (`connectFailureRevokes`), and a message service refusing a connection is not the agent removing this phone.
 */
export function socketFailureReason(reason: string | undefined): string | undefined {
  if (!reason) return undefined
  const status = UPGRADE_STATUS.exec(reason)
  return status ? `the service answered HTTP ${status[1] ?? status[2]}` : reason
}

/** The service answered the upgrade and said no. Any other status (404, 502, …) is not claimed as a refusal. */
const REFUSED = /socket failed to open: the service answered HTTP 40[13]\b/i
/** Any failure to get the socket open. */
const NOT_OPEN = /socket (failed to open|closed during handshake|did not open)/i

/** How a caught message reads as a message-service failure: refused, not connected to, or neither. */
export function messageSocketFailure(message: string): 'refused' | 'unreachable' | undefined {
  if (REFUSED.test(message)) return 'refused'
  return NOT_OPEN.test(message) ? 'unreachable' : undefined
}
