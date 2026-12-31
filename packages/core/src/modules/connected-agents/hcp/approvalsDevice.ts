/**
 * Which device the person's VTA asks when an app wants access (HCP): the VTA's "Management Client"
 * (`hcp/management-client/{get,set}`).
 *
 * With one administrator the VTA asks that one. With two or more unrestricted administrators and none named, it
 * refuses new HCP requests (VTI-HCP-021), and no device can revoke the access already given. Adding a second device
 * in Tessero Keyring is exactly that, so the phone reads the VTA's answer and offers to name itself. It never names
 * anything without the person asking.
 *
 * What the VTA allows (vta-hcp `management_client.rs`):
 * - `get`: any administrator.
 * - `set` with nothing named yet: any administrator unrestricted in scope.
 * - once named, only a device already on the list changes it. A phone that is not on the list cannot take approvals
 *   over: the device that has them hands them over (`add`, then `primary`), or is removed from the VTA.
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
  /** The VTA could not be asked, or its answer could not be read. */
  | { kind: 'unchecked' }
  /** Several devices could answer and none is named: new requests are refused. */
  | { kind: 'needed' }
  /** Approvals come to this phone. `named`: by the list, so it can be handed to another device. */
  | { kind: 'thisPhone'; named: boolean; listed: string[] }
  /**
   * Another device has them. `canTakeOver`: this phone is on the VTA's list, so it may make itself the one asked.
   * `fixed`: the VTA's configuration names it, so no device can change it.
   */
  | { kind: 'otherDevice'; did: string; canTakeOver: boolean; fixed: boolean }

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
  if (typeof primary !== 'string' || !primary) return { kind: 'unchecked' }
  if (primary === me) return { kind: 'thisPhone', named: view.source === 'store', listed }
  const fixed = view.source === 'config'
  return { kind: 'otherDevice', did: primary, canTakeOver: !fixed && listed.includes(me), fixed }
}

const served = (types: string[], versions: readonly string[]) => versions.find((uri) => types.includes(uri))

/** Where approvals go on the VTA behind `port`. Never throws. */
export async function readApprovalsDevice(port: ApprovalsDevicePort): Promise<ApprovalsDevice> {
  if (!isHcpEnabled() || !port.managerDid) return { kind: 'none' }
  try {
    const types = await port.supportedTypes()
    if (!types) return { kind: 'unchecked' }
    // A VTA without HCP, or from before these tasks: nothing to choose.
    const get = served(types, HCP_MANAGEMENT_CLIENT_GET_VERSIONS)
    if (!get || !served(types, HCP_MANAGEMENT_CLIENT_SET_VERSIONS)) return { kind: 'none' }
    return approvalsDeviceOf(await port.task(get, {}), port.managerDid)
  } catch (error) {
    // A phone that is not an administrator is refused the read, and could not set it either.
    const { name, code } = (error ?? {}) as { name?: unknown; code?: unknown }
    return name === 'VtiRefusal' && code === 'permissionDenied' ? { kind: 'none' } : { kind: 'unchecked' }
  }
}

async function setTask(port: ApprovalsDevicePort): Promise<string> {
  const types = await port.supportedTypes()
  const set = types && served(types, HCP_MANAGEMENT_CLIENT_SET_VERSIONS)
  if (!set) throw Object.assign(new Error('the agent does not list hcp/management-client/set'), { name: 'NotServed' })
  return set
}

/**
 * Make this phone the one asked. `onList`: it is already on the VTA's list, so it becomes the primary and the others
 * stay on it; otherwise it is named as the list (only possible while nothing is named).
 */
export async function takeApprovals(port: ApprovalsDevicePort, onList: boolean): Promise<void> {
  const did = port.managerDid
  if (!did) throw new Error('no administrator key on this phone for that agent')
  await port.task(await setTask(port), onList ? { action: 'primary', did } : { did })
}

/** Hand approvals to `did`, from a device on the list. This one stays on it, and can take them back. */
export async function sendApprovals(port: ApprovalsDevicePort, did: string): Promise<void> {
  const set = await setTask(port)
  // Adding a key already listed changes nothing.
  await port.task(set, { action: 'add', did })
  await port.task(set, { action: 'primary', did })
}

/** The VTA's refusals of a change that have words of their own. */
export type ApprovalsRefusal = 'alreadySet' | 'notEligible' | 'fixedByProvider' | 'tooManyKeys' | 'other'

const SET_CODE = 'hcp/management-client/set:'
const WORDED: readonly string[] = ['alreadySet', 'notEligible', 'fixedByProvider', 'tooManyKeys']

/** The refusal in `error` when it is one of the task's own, else undefined. */
export function approvalsRefusalOf(error: unknown): ApprovalsRefusal | undefined {
  const { name, code } = (error ?? {}) as { name?: unknown; code?: unknown }
  if (name !== 'VtiRefusal' || typeof code !== 'string' || !code.startsWith(SET_CODE)) return undefined
  const own = code.slice(SET_CODE.length)
  return WORDED.includes(own) ? (own as ApprovalsRefusal) : 'other'
}
