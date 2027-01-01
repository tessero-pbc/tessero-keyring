/**
 * The devices this phone was told may approve memory access (the switch on "Add a device"), until the VTA's list is
 * known to hold each one's lasting key.
 *
 * Why it is kept: a new phone is granted under the temporary key it shows, and moves to a lasting key as soon as it
 * connects (`acl/swap-key`). Released VTAs do not move the list with it: the temporary key drops off and the new one is
 * not on it. So the key is put on the list at once (which is all a device that never moves needs, and all a VTA that
 * does move the list needs), and this record lets the phone add the lasting key afterwards. It also lets an add that
 * failed be made again, after a restart too.
 *
 * The lasting key is found by what a swap keeps (vta-service `swap_acl`): the access entry's `createdAt`, `createdBy`
 * and label move to the new subject unchanged.
 *
 * @module connected-agents/hcp/pendingApprovers
 */
import type { Agent } from '@credo-ts/core'

import { deleteKeyed, listKeyed, putKeyed } from '../../trust-tasks/module/keyedRecords'

const RECORD_TYPE = 'keyring/hcp-approver'
const KIND = 'pending'

/** How long a record is kept: long enough for the new device to connect. */
export const PENDING_APPROVER_MS = 7 * 24 * 60 * 60 * 1000

export interface PendingApprover {
  vtaDid: string
  /** The key the device was granted under. */
  did: string
  label?: string
  /** The access entry's `createdAt` and `createdBy`, which a key swap keeps. */
  createdAt?: string
  createdBy?: string
  /** When the person asked (RFC 3339). */
  since: string
  /** The key this record was last seen on the approver list under: one taken off after that stays off. */
  listedAs?: string
}

export interface PendingApproverStore {
  list(vtaDid: string): Promise<PendingApprover[]>
  put(record: PendingApprover): Promise<void>
  remove(record: PendingApprover): Promise<void>
}

const keyOf = (record: PendingApprover) => `${record.vtaDid}|${record.did}`

export class GenericRecordsPendingApprovers implements PendingApproverStore {
  public constructor(private readonly agent: Agent) {}

  public async list(vtaDid: string): Promise<PendingApprover[]> {
    const all = await listKeyed<PendingApprover>(this.agent, RECORD_TYPE, KIND)
    return all.filter((record) => record.vtaDid === vtaDid)
  }

  public put(record: PendingApprover): Promise<void> {
    return putKeyed(this.agent, RECORD_TYPE, KIND, keyOf(record), { ...record })
  }

  public remove(record: PendingApprover): Promise<void> {
    return deleteKeyed(this.agent, RECORD_TYPE, KIND, keyOf(record))
  }
}

/** An access entry, as far as this reads one. */
export interface ApproverEntry {
  subject: string
  role: string
  createdAt?: string
  createdBy?: string
}

export type PendingStep =
  /** Put this key on the list. */
  | { kind: 'add'; did: string }
  /** On the list under the key it was granted with: it may still move. */
  | { kind: 'wait' }
  /** Nothing left to do: its lasting key is listed, the device is gone or was taken off, or the record is old. */
  | { kind: 'done' }

/**
 * What to do about one record, given the access list (`partial`: not all of it was read) and the keys on the VTA's
 * approver list.
 */
export function pendingApproverStep(
  record: PendingApprover,
  { entries, partial }: { entries: ApproverEntry[]; partial: boolean },
  listed: string[],
  now: number
): PendingStep {
  if (now - Date.parse(record.since) > PENDING_APPROVER_MS) return { kind: 'done' }
  if (entries.some((e) => e.subject === record.did)) {
    if (listed.includes(record.did)) return { kind: 'wait' }
    return record.listedAs === record.did ? { kind: 'done' } : { kind: 'add', did: record.did }
  }
  const moved = entries.filter(
    (e) =>
      e.role === 'admin' &&
      !!record.createdAt &&
      !!record.createdBy &&
      e.createdAt === record.createdAt &&
      e.createdBy === record.createdBy
  )
  // Two the same cannot be told apart: neither is made an approver.
  if (moved.length === 1) {
    return listed.includes(moved[0].subject) ? { kind: 'done' } : { kind: 'add', did: moved[0].subject }
  }
  return moved.length === 0 && partial ? { kind: 'wait' } : { kind: 'done' }
}
