/**
 * Which device the person's VTA asks when an app wants access to what it holds about them (HCP): the VTA's
 * "Management Client" (`hcp/management-client/{get,set}`).
 *
 * With one administrator the VTA asks that one. With two or more unrestricted administrators and none named, it
 * refuses new HCP requests (VTI-HCP-021). Adding a second device in Tessero Keyring makes exactly that, so:
 * - a phone that is the only administrator records itself ({@link recordSoleApprover}), without asking: it already is
 *   the one asked, and this only makes that stay when a second device is added;
 * - "Add a device" can put the new device on the list ({@link addApprover}), under the same owner check.
 *
 * What the VTA allows (vta-hcp `management_client.rs`):
 * - `get`: any administrator.
 * - `set` with nothing named yet: any administrator unrestricted in scope.
 * - once named, only a device already on the list changes it.
 * - a configuration on the VTA that names one wins: no device can change it (`fixedByProvider`).
 *
 * Both tasks need TSP or DIDComm, which is all this phone speaks to its VTA.
 *
 * Nothing here logs a payload or a response.
 *
 * @module connected-agents/hcp/approvalsDevice
 */
import { isHcpEnabled } from './hcpFlag'

const SPEC = 'https://trusttasks.org/spec/hcp/management-client/'

/**
 * The versions this phone can send, newest first. 0.2 only raises the length a DID may have (trust-tasks-tf #1543).
 *
 * @versionLadder hcp/management-client/get
 */
export const HCP_MANAGEMENT_CLIENT_GET_VERSIONS: readonly string[] = [`${SPEC}get/0.2`, `${SPEC}get/0.1`]
/** @versionLadder hcp/management-client/set */
export const HCP_MANAGEMENT_CLIENT_SET_VERSIONS: readonly string[] = [`${SPEC}set/0.2`, `${SPEC}set/0.1`]

/** What these calls need from the VTA client. */
export interface ApprovalsDevicePort {
  managerDid?: string
  supportedTypes(): Promise<string[] | undefined>
  task(type: string, payload: Record<string, unknown>): Promise<unknown>
}

export type ApprovalsDevice =
  /** Nothing to say: HCP off or not served by this VTA, or nothing this phone could do about it. */
  | { kind: 'none' }
  /** The VTA could not be asked, or its answer could not be read. `served`: it is known to serve these tasks. */
  | { kind: 'unchecked'; served?: boolean }
  /** Several devices could answer and none is named: new requests are refused. */
  | { kind: 'needed' }
  /**
   * Approvals come to this phone. `named`: by the list. `fixed`: the VTA's configuration names it, so no device can
   * change it.
   */
  | { kind: 'thisPhone'; named: boolean; fixed: boolean; listed: string[] }
  /** Another device has them. `canTakeOver`: this phone is on the VTA's list, so it may change the list. */
  | { kind: 'otherDevice'; did: string; canTakeOver: boolean; fixed: boolean; listed: string[] }

/** Read `hcp/management-client/get`'s answer as this phone (`me`) sees it. */
export function approvalsDeviceOf(answer: unknown, me: string): ApprovalsDevice {
  const view = (answer ?? {}) as {
    managementClient?: unknown
    keys?: unknown
    source?: unknown
    hcpServed?: unknown
    readiness?: { reason?: unknown }
  }
  if (view.hcpServed === false) return { kind: 'none' }
  const listed = (Array.isArray(view.keys) ? view.keys : [])
    .map((k) => (k as { did?: unknown })?.did)
    .filter((did): did is string => typeof did === 'string')
  if (view.source === 'none') {
    // `noCandidate`: no administrator could be named, this phone included.
    return view.readiness?.reason === 'ambiguous' ? { kind: 'needed' } : { kind: 'none' }
  }
  const primary = view.managementClient
  if (typeof primary !== 'string' || !primary) return { kind: 'unchecked', served: true }
  const fixed = view.source === 'config'
  if (primary === me) return { kind: 'thisPhone', named: view.source === 'store', fixed, listed }
  return { kind: 'otherDevice', did: primary, canTakeOver: !fixed && listed.includes(me), fixed, listed }
}

const served = (types: string[], versions: readonly string[]) => versions.find((uri) => types.includes(uri))

/** Where approvals go on the VTA behind `port`. Never throws. */
export async function readApprovalsDevice(port: ApprovalsDevicePort): Promise<ApprovalsDevice> {
  if (!isHcpEnabled() || !port.managerDid) return { kind: 'none' }
  let known = false
  try {
    const types = await port.supportedTypes()
    if (!types) return { kind: 'unchecked' }
    // A VTA without HCP, or from before these tasks: nothing to choose.
    const get = served(types, HCP_MANAGEMENT_CLIENT_GET_VERSIONS)
    if (!get || !served(types, HCP_MANAGEMENT_CLIENT_SET_VERSIONS)) return { kind: 'none' }
    known = true
    return approvalsDeviceOf(await port.task(get, {}), port.managerDid)
  } catch (error) {
    // A phone that is not an administrator is refused the read, and could not set it either.
    const { name, code } = (error ?? {}) as { name?: unknown; code?: unknown }
    return name === 'VtiRefusal' && code === 'permissionDenied'
      ? { kind: 'none' }
      : { kind: 'unchecked', served: known }
  }
}

async function set(port: ApprovalsDevicePort, payload: Record<string, unknown>): Promise<void> {
  const types = await port.supportedTypes()
  const uri = types && served(types, HCP_MANAGEMENT_CLIENT_SET_VERSIONS)
  if (!uri) throw Object.assign(new Error('the agent does not list hcp/management-client/set'), { name: 'NotServed' })
  await port.task(uri, payload)
}

/**
 * Where this phone is the one asked only because it is the only administrator, record it, so that stays true when a
 * second device is added. Answers the state after. Throws when it should have recorded and could not.
 */
export async function recordSoleApprover(port: ApprovalsDevicePort): Promise<ApprovalsDevice> {
  const state = await readApprovalsDevice(port)
  const did = port.managerDid
  if (state.kind !== 'thisPhone' || state.named || state.fixed || !did) return state
  await set(port, { did })
  return { ...state, named: true, listed: [did] }
}

/** Put `did` on the list, from a device on it. It does not become the one asked first. */
export async function addApprover(port: ApprovalsDevicePort, did: string): Promise<void> {
  await set(port, { action: 'add', did })
}

/** Whether "Add a device" can offer to let the new one approve, and if not, what to say. */
export type ApproverOffer = 'offer' | 'fixed' | 'elsewhere' | 'hidden'

export function approverOfferOf(state: ApprovalsDevice | undefined): ApproverOffer {
  if (state?.kind === 'thisPhone') return state.fixed ? 'fixed' : 'offer'
  if (state?.kind === 'otherDevice') return state.fixed ? 'fixed' : state.canTakeOver ? 'offer' : 'elsewhere'
  return 'hidden'
}

/** The VTA's refusals of a change that have words of their own. */
export type ApprovalsRefusal = 'alreadySet' | 'fixedByProvider' | 'tooManyKeys'

const SET_CODE = 'hcp/management-client/set:'
const WORDED: readonly string[] = ['alreadySet', 'fixedByProvider', 'tooManyKeys']

/** The refusal in `error` when it is one with words of its own, else undefined. */
export function approvalsRefusalOf(error: unknown): ApprovalsRefusal | undefined {
  const { name, code } = (error ?? {}) as { name?: unknown; code?: unknown }
  if (name !== 'VtiRefusal' || typeof code !== 'string' || !code.startsWith(SET_CODE)) return undefined
  const own = code.slice(SET_CODE.length)
  return WORDED.includes(own) ? (own as ApprovalsRefusal) : undefined
}
