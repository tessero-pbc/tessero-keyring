/**
 * The invitation code an agent's machine shows (plan §3.16 step 1, the service's `src/invite/code.ts`): the agent's key,
 * the runner's key and who the commits will be by. The runner key signs the whole of it and the agent key signs the
 * runner and the time, both `eddsa-jcs-2022`. It grants nothing and lasts 24 hours from its signed creation time.
 *
 * @module control-room/invite/code
 */
import { jcsCanonicalize } from '@bifold/trust-tasks'
import { TypedArrayEncoder } from '@credo-ts/core'
import { ed25519 } from '@noble/curves/ed25519.js'
import { sha256 } from '@noble/hashes/sha2.js'
import { utf8ToBytes } from '@noble/hashes/utils.js'

export const CODE_PREFIX = 'crctl-invite:'
export const CODE_LIFETIME_MS = 24 * 60 * 60 * 1000
const SKEW_MS = 60 * 1000
const TYPE = 'control-room-invitation/1'
const AGENT_TYPE = 'control-room-invitation-agent/1'

export interface Developer {
  name: string
  email: string
  githubLogin: string
  commitKey: string
}

export interface Invitation {
  agent: string
  runner: string
  developer: Developer
  createdAt: string
}

export type CodeProblem = 'badCode' | 'expired'

/** The service's own limits on each member: what is shown on the approve screen holds no control or format character. */
const MEMBERS: Record<keyof Developer, RegExp> = {
  name: /^[^\p{Cc}\p{Cf}<>]{1,100}$/u,
  email: /^[^\s\p{Cc}\p{Cf}<>@]{1,64}@[^\s\p{Cc}\p{Cf}<>@]{1,190}$/u,
  githubLogin: /^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/,
  commitKey: /^ssh-ed25519 [A-Za-z0-9+/]{60,120}={0,2}$/,
}

const DID_KEY = /^did:key:z6Mk[1-9A-HJ-NP-Za-km-z]{44}$/

/** The Ed25519 key of a `did:key`, after its two multicodec bytes. */
function publicKeyOf(did: string): Uint8Array {
  const bytes = TypedArrayEncoder.fromBase58(did.slice('did:key:z'.length))
  if (bytes.length !== 34 || bytes[0] !== 0xed || bytes[1] !== 0x01) throw new Error('not an Ed25519 key')
  return bytes.slice(2)
}

/** Whether `document`'s `assertionMethod` proof is by the key that `did` is. */
export function didKeyProofHolds(document: Record<string, unknown>, did: string): boolean {
  try {
    const { proof, ...unsigned } = document
    const { proofValue, ...options } = proof as Record<string, unknown>
    if (
      options.type !== 'DataIntegrityProof' ||
      options.cryptosuite !== 'eddsa-jcs-2022' ||
      options.proofPurpose !== 'assertionMethod' ||
      options.verificationMethod !== `${did}#${did.slice('did:key:'.length)}` ||
      typeof proofValue !== 'string' ||
      !proofValue.startsWith('z')
    )
      return false
    const hash = (value: unknown) => sha256(utf8ToBytes(jcsCanonicalize(value)))
    const input = new Uint8Array([...hash(options), ...hash(unsigned)])
    return ed25519.verify(TypedArrayEncoder.fromBase58(proofValue.slice(1)), input, publicKeyOf(did))
  } catch {
    return false
  }
}

export function readInvitationCode(text: string, now: number): Invitation | { problem: CodeProblem } {
  const bad = { problem: 'badCode' as const }
  const code = text.trim()
  if (code.length > 4096 || !code.startsWith(CODE_PREFIX)) return bad
  try {
    // base64url without padding, as the service writes it: `fromBase64` needs the padding
    const encoded = code.slice(CODE_PREFIX.length)
    const document = JSON.parse(TypedArrayEncoder.toUtf8String(TypedArrayEncoder.fromBase64Url(encoded)))
    const { type, issuer, createdAt, agent, agentProof, developer, proof, ...rest } = document
    const isKey = (did: unknown): did is string => typeof did === 'string' && DID_KEY.test(did)
    if (Object.keys(rest).length || type !== TYPE || !isKey(issuer) || !isKey(agent) || !agentProof || !proof)
      return bad
    const names = Object.keys(MEMBERS) as (keyof Developer)[]
    if (
      !developer ||
      Object.keys(developer).length !== names.length ||
      !names.every((k) => typeof developer[k] === 'string' && MEMBERS[k].test(developer[k]))
    )
      return bad
    if (!didKeyProofHolds(document, issuer)) return bad
    const statement = { type: AGENT_TYPE, issuer: agent, runner: issuer, createdAt, proof: agentProof }
    if (!didKeyProofHolds(statement, agent)) return bad
    const at = typeof createdAt === 'string' ? Date.parse(createdAt) : NaN
    if (!(at <= now + SKEW_MS)) return bad
    if (!(now - at < CODE_LIFETIME_MS)) return { problem: 'expired' }
    return { agent, runner: issuer, developer, createdAt }
  } catch {
    return bad
  }
}
