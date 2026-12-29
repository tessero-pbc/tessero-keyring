/**
 * signInApps — the apps the person added from their sign-in codes (§3.7, VTI-LNK-101): listing them, and removing one.
 *
 * An app is added by making it an identity in the person's agent and a sign-in vault entry there, labelled
 * `Keyring sign-in service · <app DID>` (signInSteps `addService`). That entry is the record of the app. The list is
 * read by the same rule a sign-in follows (`signInIdentitiesFrom`), so what is listed is what signs in without asking.
 * Removing deletes the entries (`vault/delete`), on every linked agent, so the next code asks again.
 *
 * @module trust-tasks/module/signInApps
 */
import type { Agent } from '@credo-ts/core'

import { didDomainPath } from '../screens/communityName'

import { isAppEntry, isDidSelfIssued, readVaultEntries, signInIdentitiesFrom } from './signInSteps'
import type { VtaClient, VtaVaultEntry } from './VtaClient'
import { vtaAgent } from './vtaAgent'
import { GenericRecordsIdentityStore, type VtiPersona } from './VtiIdentityStore'
import { deviceRefusalOf } from './vtaOwner'

/** One identity this phone or a linked agent holds for an app. */
export type SignInAppIdentity = {
  vtaDid: string
  agentName: string
  /** The persona's DID. */
  did: string
  entryId?: string
  /** When the app's entry was made (RFC 3339), when the agent says. */
  addedAt?: string
  /** Its agent did not answer: known from this phone's record only. */
  agentSilent: boolean
}

export type SignInApp = { did: string; identities: SignInAppIdentity[] }

export type SignInAppList = {
  apps: SignInApp[]
  /** The names of the agents that did not answer, so the list may be incomplete. */
  silentAgents: string[]
  agentCount: number
}

/** `partial`: these agents may still keep the app, so the person might not be asked again. */
export type SignInAppRemoval = { kind: 'removed' } | { kind: 'partial'; agents: string[] }

const live = (e: VtaVaultEntry) => isDidSelfIssued(e.secretKind) && (e.status === undefined || e.status === 'active')

const targetsOf = (e: VtaVaultEntry): string[] =>
  (e.targets ?? []).flatMap((t) => (t.kind === 'did' && typeof t.did === 'string' ? [t.did] : []))

const dated = (value: unknown): string | undefined =>
  typeof value === 'string' && Number.isFinite(Date.parse(value)) ? value : undefined

/**
 * The apps the person has added: from each linked agent's app entries, and from this phone's own app identities.
 * Throws only when no linked agent answered and this phone knows of none.
 */
export async function listSignInApps(agent: Agent): Promise<SignInAppList> {
  const agents = await vtaAgent.linkedAgents(agent)
  if (!agents.length) return { apps: [], silentAgents: [], agentCount: 0 }
  const personas = await new GenericRecordsIdentityStore(agent).listPersonas()
  const entries = await readVaultEntries(agent, agents)

  const appDids = new Set<string>()
  for (const { vtaDid } of agents) {
    for (const e of entries[vtaDid] ?? []) {
      if (live(e) && isAppEntry(e)) targetsOf(e).forEach((did) => appDids.add(did))
    }
    personas.filter((p) => p.forApp && p.vtaDid === vtaDid).forEach((p) => appDids.add(p.communityDid))
  }

  const apps: SignInApp[] = []
  for (const appDid of appDids) {
    const identities = signInIdentitiesFrom(appDid, agents, personas, entries).map((i) => {
      const entry = (entries[i.vtaDid] ?? []).find((e) => e.id === i.entryId)
      const addedAt = dated(entry?.createdAt)
      return {
        vtaDid: i.vtaDid,
        agentName: i.agentName,
        did: i.did,
        ...(i.entryId ? { entryId: i.entryId } : {}),
        ...(addedAt ? { addedAt } : {}),
        agentSilent: !entries[i.vtaDid],
      }
    })
    if (identities.length) apps.push({ did: appDid, identities })
  }
  const address = (app: SignInApp) => didDomainPath(app.did) ?? app.did
  apps.sort((a, b) => address(a).localeCompare(address(b)))

  const silentAgents = agents.filter((a) => !entries[a.vtaDid]).map((a) => a.name)
  if (silentAgents.length === agents.length && !apps.length) throw new Error('no linked agent answered')
  return { apps, silentAgents, agentCount: agents.length }
}

type AgentRemoval = {
  /** Something of the app's was deleted on this agent. */
  deleted: boolean
  /** It may still keep the app. */
  kept: boolean
  refusal?: unknown
}

/** An agent's answer refusing, as against no answer at all. */
const isRefusal = (error: unknown) => !['noAnswer', 'unreachable', 'failed'].includes(deviceRefusalOf(error).reason)

/** Delete the app's entries on one agent, then decide from what the agent holds afterwards. */
async function removeOnAgent(
  client: VtaClient,
  appDid: string,
  held: { vtaDid: string; name: string; current: boolean },
  personas: VtiPersona[]
): Promise<AgentRemoval> {
  const identitiesIn = (listed: VtaVaultEntry[]) =>
    signInIdentitiesFrom(appDid, [held], personas, { [held.vtaDid]: listed })
  const list = () => client.vaultList({ targetDid: appDid })

  const before = await list()
  const principals = new Set(identitiesIn(before).map((i) => i.did))
  const mine = before.filter(
    (e) => live(e) && targetsOf(e).includes(appDid) && principals.has(e.principalDid as string)
  )
  // An entry that also signs in somewhere else is not this app's to delete.
  const doomed = mine.filter((e) => targetsOf(e).every((did) => did === appDid))

  let refusal: unknown
  let failed = false
  for (const e of doomed) {
    try {
      await client.vaultDelete({
        id: e.id,
        ...(typeof e.version === 'number' ? { expectedVersion: e.version } : {}),
      })
    } catch (error) {
      failed = true
      if (isRefusal(error)) refusal = error
    }
  }

  // Read again: this covers a lost answer, "not found" and "already deleted" without reading codes.
  try {
    const after = await list()
    const left = new Set(after.filter(live).map((e) => e.id))
    const kept = identitiesIn(after).length > 0
    return { deleted: doomed.some((e) => !left.has(e.id)), kept, ...(kept && refusal ? { refusal } : {}) }
  } catch {
    const kept = failed || doomed.length < mine.length
    return { deleted: !failed && doomed.length > 0, kept, ...(kept && refusal ? { refusal } : {}) }
  }
}

/**
 * Remove the app from every linked agent, so its next sign-in code asks again. Throws the agent's refusal when an agent
 * refused and nothing was removed anywhere.
 */
export async function removeSignInApp(agent: Agent, appDid: string): Promise<SignInAppRemoval> {
  const agents = await vtaAgent.linkedAgents(agent)
  const store = new GenericRecordsIdentityStore(agent)
  // First, so a delete that then fails leaves at worst a person asked again, never one signed in without being asked.
  const appRemovedAt = new Date().toISOString()
  for (const p of await store.listPersonas()) {
    if (p.forApp && p.communityDid === appDid) await store.setPersona({ ...p, appRemovedAt })
  }
  const personas = await store.listPersonas()

  let deleted = false
  let refusal: unknown
  const kept: string[] = []
  // One agent at a time: each delete may wait on an approval.
  for (const held of agents) {
    let result: AgentRemoval
    try {
      result = await vtaAgent.withAgentSession(agent, held.vtaDid, (client) =>
        removeOnAgent(client, appDid, held, personas)
      )
    } catch (error) {
      result = { deleted: false, kept: true, ...(isRefusal(error) ? { refusal: error } : {}) }
    }
    deleted ||= result.deleted
    refusal ??= result.refusal
    if (result.kept) kept.push(held.name)
  }
  if (refusal && !deleted) throw refusal
  return kept.length ? { kind: 'partial', agents: kept } : { kind: 'removed' }
}
