/**
 * The service's code (plan §3.20, "Connect"): a `did:web` DID and nothing else. The address comes from that DID's
 * document, fetched over HTTPS from the host the DID names, never from the code. Plain `http://` is taken only for the
 * lab stack's `localhost`, and only in a development build. A redirected answer is refused.
 *
 * @module control-room/code
 */

export interface ControlRoomService {
  serviceDid: string
  /** The origin the DID document proves: the host the DID names. */
  origin: string
  /** The `TrustTaskHTTPS` endpoint (the API base: tasks go to `<endpoint>/trust-tasks`), on that origin. */
  endpoint: string
}

export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>

const HOST = /^[a-z0-9]([a-z0-9.-]*[a-z0-9])?(:\d{1,5})?$/i

const isLocalhost = (host: string) => /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host)

/** `did:web:<host>[:<path>…]` → where its document is, and the origin that serves it. Anything else → undefined. */
export function parseControlRoomCode(text: string): { serviceDid: string; origin: string; url: string } | undefined {
  const serviceDid = text.trim()
  const match = /^did:web:([^:/?#\s]+)((?::[A-Za-z0-9._-]+)*)$/.exec(serviceDid)
  if (!match) return undefined
  const host = match[1].replace(/%3a/i, ':').toLowerCase()
  if (!HOST.test(host)) return undefined
  const path = match[2].split(':').slice(1)
  if (path.some((segment) => segment === '.' || segment === '..')) return undefined
  const origin = `${__DEV__ && isLocalhost(host) ? 'http' : 'https'}://${host}`
  const url = `${origin}/${path.length ? path.join('/') : '.well-known'}/did.json`
  return { serviceDid, origin, url }
}

/** `scheme://host[:port]`, lower case, default port dropped. Refuses userinfo. */
export function originOf(url: string): string | undefined {
  const match = /^(https?):\/\/([^/?#\\\s]+)/i.exec(url)
  if (!match || !HOST.test(match[2])) return undefined
  const scheme = match[1].toLowerCase()
  const host = match[2].toLowerCase().replace(scheme === 'https' ? /:443$/ : /:80$/, '')
  return `${scheme}://${host}`
}

function endpointsOf(value: unknown): string[] {
  if (typeof value === 'string') return [value]
  if (Array.isArray(value)) return value.flatMap(endpointsOf)
  if (value && typeof value === 'object') return endpointsOf((value as { uri?: unknown }).uri)
  return []
}

export const FETCH_TIMEOUT_MS = 15000

/** `origin` + path, for telling whether an answer came from the address asked. */
const resourceOf = (url: string) => `${originOf(url)}${url.replace(/^[a-z]+:\/\/[^/?#]+/i, '') || '/'}`

/**
 * One request, refused when it was redirected. React Native ignores `redirect: 'error'` and follows, so the answer's
 * own address is checked too, and an answer that does not say where it came from is refused.
 */
export async function fetchWithTimeout(fetch: FetchLike, url: string, init: RequestInit = {}): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
  try {
    const response = await fetch(url, { ...init, redirect: 'error', signal: controller.signal })
    if (!response.url || resourceOf(response.url) !== resourceOf(url)) throw new Error('the request was redirected')
    return response
  } finally {
    clearTimeout(timer)
  }
}

/** The service a code names, or undefined when it cannot be verified. */
export async function resolveControlRoom(text: string, fetch: FetchLike): Promise<ControlRoomService | undefined> {
  const code = parseControlRoomCode(text)
  if (!code) return undefined
  try {
    const response = await fetchWithTimeout(fetch, code.url, { headers: { accept: 'application/json' } })
    if (!response.ok) return undefined
    const document = (await response.json()) as { id?: unknown; service?: unknown }
    if (document?.id !== code.serviceDid || !Array.isArray(document.service)) return undefined
    const endpoint = document.service
      .filter((s) => ([] as unknown[]).concat(s?.type).includes('TrustTaskHTTPS'))
      .flatMap((s) => endpointsOf(s?.serviceEndpoint))
      .find((url) => originOf(url) === originOf(code.origin))
      ?.replace(/\/+$/, '')
    if (!endpoint) return undefined
    return { serviceDid: code.serviceDid, origin: originOf(code.origin) as string, endpoint }
  } catch {
    return undefined
  }
}

/** The origin as a person reads it: `https://` left off; the lab stack's `http://` stays, to be seen. */
export const displayOrigin = (origin: string) => origin.replace(/^https:\/\//, '')
