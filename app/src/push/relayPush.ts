/**
 * Relay-native push (`PUSH_RELAY_NATIVE`, pushMode.ts): give the message relay
 * this phone's Firebase token with RFC 0734 `set-device-info`
 * (mediatorDeviceInfo.ts), and take it back with a null one. The relay sends a
 * notification with fixed text for each message it queues; there is no push
 * gateway and no agent in this path.
 *
 * Temporary, for tester builds, until the gateway path works.
 */
import type { Agent } from '@credo-ts/core'

import type { PushRegistration } from './pushGateway'

/**
 * Kept on the phone from before a token is sent until the relay has been told
 * to forget it: `sent`, the relay may hold a token; `withdraw`, it was asked
 * to forget one and that has not got through yet.
 */
export type RelayMarker = 'sent' | 'withdraw'

export interface RelayMarkerStore {
  get(): Promise<RelayMarker | undefined>
  set(marker: RelayMarker): Promise<void>
  remove(): Promise<void>
}

export interface RelayPushDeps {
  /** This phone's Firebase token, or undefined without permission or a token. Never logged. */
  token(): Promise<string | undefined>
  /** The phone's platform in `set-device-info`'s terms (`apns` is sent as `ios`, `fcm` as `android`). */
  platform(): PushRegistration['platform']
  /** `set-device-info` to this phone's mediator; null withdraws. */
  send(agent: Agent, info: { handle: string; platform: PushRegistration['platform'] } | null): Promise<void>
  marker: RelayMarkerStore
  log(message: string): void
}

export type RelayEnableOutcome = { status: 'wakeable' | 'noToken' | 'withdrawn' }

export interface RelayPush {
  /** Send the token. Call it only for a person who has notifications turned on. */
  enable(agent: Agent): Promise<RelayEnableOutcome>
  /** Tell the relay to forget the token. Throws when it could not be told; the marker then stays. */
  clear(agent: Agent): Promise<void>
}

export function createRelayPush(deps: RelayPushDeps): RelayPush {
  // Raised by every clear, so a token read before it is not sent after it.
  let generation = 0
  // Sends go one at a time, so a withdrawal is never overtaken by an earlier token.
  let queue: Promise<unknown> = Promise.resolve()
  // What this run of the app already sent, so a foreground or refresh does not repeat it.
  let sent: { agent: Agent; token: string } | undefined

  const inOrder = <T>(job: () => Promise<T>): Promise<T> => {
    const run = queue.then(job, job)
    queue = run.catch(() => undefined)
    return run
  }

  return {
    enable: async (agent) => {
      const asked = generation
      const token = await deps.token()
      if (!token) return { status: 'noToken' }
      return inOrder<RelayEnableOutcome>(async () => {
        if (asked !== generation) return { status: 'withdrawn' }
        if (sent?.agent === agent && sent.token === token) return { status: 'wakeable' }
        // Marked first: a send that fails part way may still have reached the relay.
        await deps.marker.set('sent')
        await deps.send(agent, { handle: token, platform: deps.platform() })
        sent = { agent, token }
        deps.log('push relay: the relay was given this phone for notifications')
        return { status: 'wakeable' }
      })
    },
    clear: (agent) => {
      generation++
      return inOrder(async () => {
        sent = undefined
        await deps.marker.set('withdraw')
        await deps.send(agent, null)
        await deps.marker.remove()
        deps.log('push relay: the relay was told to forget this phone')
      })
    },
  }
}

export interface RelayWatchDeps {
  /** Whether the person has the notifications switch on. */
  optedIn(): boolean
  enable(): Promise<RelayEnableOutcome>
  clear(): Promise<void>
  marker: RelayMarkerStore
  onTokenRefresh(listener: () => void): () => void
  log(message: string, data?: Record<string, unknown>): void
}

/** The parts of React Native's `AppState` this uses. */
interface AppStateSource {
  addEventListener(type: 'change', listener: (state: string) => void): { remove(): void }
}

/**
 * Send the token at launch, at each return to the foreground (a no-op once it
 * is sent) and when Firebase replaces it; retry a withdrawal that did not get
 * through. Returns the unsubscribe.
 */
export function watchRelayPush(deps: RelayWatchDeps, appState: AppStateSource): () => void {
  const check = async () => {
    try {
      if (deps.optedIn()) await deps.enable()
      else if ((await deps.marker.get()) === 'withdraw') await deps.clear()
    } catch (e) {
      deps.log('push relay: not updated, will try again', { error: e instanceof Error ? e.message : String(e) })
    }
  }
  const subscription = appState.addEventListener('change', (state) => {
    if (state === 'active') void check()
  })
  const offRefresh = deps.onTokenRefresh(() => void check())
  void check()
  return () => {
    subscription.remove()
    offRefresh()
  }
}

/**
 * A build without relay-native push on a phone that had it: tell the relay to
 * forget the token and delete it. Does nothing, and calls nobody, on a phone
 * that never sent one.
 */
export async function withdrawLeftoverRelayToken(deps: {
  marker: RelayMarkerStore
  clear(): Promise<void>
  stopPlatformPush(): Promise<void>
  log(message: string, data?: Record<string, unknown>): void
}): Promise<void> {
  if (!(await deps.marker.get())) return
  for (const step of [deps.clear, deps.stopPlatformPush]) {
    await step().catch((e) =>
      deps.log('push relay: leftover token not withdrawn', { error: e instanceof Error ? e.message : String(e) })
    )
  }
}
