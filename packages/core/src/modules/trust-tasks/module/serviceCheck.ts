/**
 * serviceCheck — the checks a sign-in service this phone has not met must pass before the person is shown it (§3.7,
 * VTI-LNK-102, -118, -119, -060): the DID document is the one asked for, lists a sign-in portal and a Trust Task
 * endpoint over `https`, and every host involved meets the host rules. Pure: it reads a resolved document and sends
 * nothing.
 *
 * @module trust-tasks/module/serviceCheck
 */
import { SIGN_IN_PORTAL, TRUST_TASK_HTTPS, type SignInDidDocument } from './oobSignIn'
import { readHost, serviceEndpointOfType } from './triggerLink'

/** What the person is shown of a service that passed: the portal's host and path, and where its identifier is hosted. */
export type CheckedService = {
  /** The portal's host: the app the person signs in to. */
  portalHost: string
  /** The portal URL's path, `''` when none. */
  portalPath: string
  /** The DID's domain and path (VTI-LNK-119: the host that served its document), as `host[/path]`. */
  identifierHostPath: string
}

/** An `https` endpoint's host and path, read off the string. Undefined: not `https`, userinfo, a port, or a bad host. */
export function endpointHostAndPath(url: string): { host: string; path: string } | undefined {
  const m = /^https:\/\/([^/?#]*)([^?#]*)/i.exec(url)
  if (!m) return undefined
  const authority = m[1]
  // The host rules allow no port and no userinfo (VTI-LNK-060); an IP literal is refused by readHost.
  if (!authority || authority.includes('@') || authority.includes(':') || authority.startsWith('[')) return undefined
  const host = readHost(authority)
  return host ? { host, path: m[2] === '/' ? '' : m[2] } : undefined
}

/**
 * The host a `did:web`, `did:webvh` or `did:webs` names (the domain segment, percent-decoded) and its path, as
 * `{ host, path }`; undefined when it names none or its host fails the host rules, so `did:web:localhost` and
 * `did:web:example.com%3A8443` both fail (VTI-LNK-060).
 */
export function didHostAndPath(did: string): { host: string; path: string } | undefined {
  const parts = did.split(':')
  const rest =
    parts[1] === 'webvh'
      ? parts.slice(3)
      : parts[1] === 'web'
        ? parts.slice(2)
        : parts[1] === 'webs'
          ? parts.slice(2, -1)
          : []
  if (!rest[0]) return undefined
  let decoded: string[]
  try {
    decoded = rest.map((part) => decodeURIComponent(part))
  } catch {
    return undefined
  }
  const host = readHost(decoded[0])
  return host ? { host, path: decoded.slice(1).join('/') } : undefined
}

/** Why a service's hosts fail the host rules, or undefined when they meet them. `did` is the document's subject. */
export function serviceHostProblem(did: string, document: SignInDidDocument): string | undefined {
  if (!didHostAndPath(did)) return "the identifier's host does not meet the host rules"
  const base = serviceEndpointOfType(document, TRUST_TASK_HTTPS)
  const portal = serviceEndpointOfType(document, SIGN_IN_PORTAL)
  if (!base || !portal) return 'the document lists no sign-in portal or Trust Task endpoint'
  if (!endpointHostAndPath(base))
    return 'the Trust Task endpoint is not an https URL on a host that meets the host rules'
  if (!endpointHostAndPath(portal)) return 'the sign-in portal is not an https URL on a host that meets the host rules'
  return undefined
}

/** What the person is shown of a service whose document passed {@link serviceHostProblem}. */
export function checkedServiceOf(did: string, document: SignInDidDocument): CheckedService | undefined {
  const portal = serviceEndpointOfType(document, SIGN_IN_PORTAL)
  const parsed = portal ? endpointHostAndPath(portal) : undefined
  const identifier = didHostAndPath(did)
  if (!parsed || !identifier) return undefined
  return {
    portalHost: parsed.host,
    portalPath: parsed.path,
    identifierHostPath: identifier.path ? `${identifier.host}/${identifier.path}` : identifier.host,
  }
}
