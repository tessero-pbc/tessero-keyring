/**
 * TEST BUILD ONLY. A lab screen for the approver key (docs/plans/approver-key-android-plan.md §8.3). It is bundled only
 * when the build is made with KEYRING_APPROVER_TEST=1 (see index.tsx and app/metro.config.js): a default build
 * resolves ./approver-key-lab to app/metro/approverKeyLabStub.tsx and carries none of this file.
 *
 * It drives the real approver key code (vtcApprover/approverKey.ts, availability.ts and the native store) with a fake
 * community and identity and a throwaway record store in AsyncStorage. Nothing here needs a mediator, an agent or a
 * network.
 *
 * @module approver-key-lab/ApproverKeyTest
 */
import {
  acceptTicket,
  ApproverKeyError,
  ApproverKeys,
  androidFailure,
  approverKeysAvailable,
  noteAccepted,
  refreshHolds,
  testIdWithKey,
} from '@bifold/core'
import type { ApproverRecord, ApproverRecordStore } from '@bifold/core'
import { approverKeyCapability, deleteApproverKey, openApproverKey } from '@bifold/react-native-attestation'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { TypedArrayEncoder } from '@credo-ts/core'
import { ed25519 } from '@noble/curves/ed25519.js'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { getSupportedBiometryType } from 'react-native-keychain'

const PLACE = {
  communityDid: 'did:example:approver-key-test-community',
  identityDid: 'did:example:approver-key-test-identity',
  vtaDid: 'did:example:approver-key-test-vta',
}
const STORAGE_KEY = 'approverKeyTest.records'

/** A throwaway store, kept across app restarts so a test can leave for Settings and come back. */
class TestRecordStore implements ApproverRecordStore {
  private async read(): Promise<ApproverRecord[]> {
    const raw = await AsyncStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as ApproverRecord[]) : []
  }
  private write = (records: ApproverRecord[]) => AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(records))
  list = () => this.read()
  dids = async () => (await this.read()).map((r) => r.did)
  put = async (record: ApproverRecord) =>
    this.write([...(await this.read()).filter((r) => r.did !== record.did), record])
  remove = async (did: string) => this.write((await this.read()).filter((r) => r.did !== did))
}

/** The same alias approverKey.ts gives the native store. */
const aliasOf = (did: string) => `keyring.vtc-approver.${did.slice('did:key:'.length)}`

function publicKeyOf(did: string): Uint8Array {
  const decoded = TypedArrayEncoder.fromBase58(did.slice('did:key:z'.length))
  if (decoded[0] !== 0xed || decoded[1] !== 0x01 || decoded.length !== 34) throw new Error('not an Ed25519 did:key')
  return decoded.slice(2)
}

function describe(error: unknown): string {
  if (error instanceof ApproverKeyError) return `ApproverKeyFailure: ${error.reason}`
  const code = typeof error === 'object' && error !== null ? (error as { code?: unknown }).code : undefined
  const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error)
  return `error${typeof code === 'string' ? ` (code ${code})` : ''}: ${message}`
}

const now = () => {
  const d = new Date()
  const pad = (n: number, w = 2) => String(n).padStart(w, '0')
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)}`
}

type Props = { onClose: () => void }

const ApproverKeyTest: React.FC<Props> = ({ onClose }) => {
  const keys = useMemo(() => new ApproverKeys(new TestRecordStore()), [])
  const [log, setLog] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [records, setRecords] = useState<ApproverRecord[]>([])
  const [didInput, setDidInput] = useState('')

  const say = useCallback((line: string) => setLog((lines) => [`${now()}  ${line}`, ...lines]), [])
  const refresh = useCallback(async () => setRecords(await new TestRecordStore().list()), [])
  useEffect(() => {
    void refresh()
  }, [refresh])
  // The lab has no agent session. Holds fail closed until the links were read and the agent let this phone in, so the
  // lab says both, once, or every signature is refused as `held`.
  useEffect(() => {
    void refreshHolds(async () => [{ vtaDid: PLACE.vtaDid }], keys)
    noteAccepted(acceptTicket(PLACE.vtaDid))
  }, [keys])

  const run = (name: string, action: () => Promise<string>) => async () => {
    if (busy) return
    setBusy(true)
    say(`${name}: started`)
    try {
      say(`${name}: ${await action()}`)
    } catch (error) {
      say(`${name}: ${describe(error)}`)
    } finally {
      setBusy(false)
      await refresh().catch(() => undefined)
    }
  }

  /** The key to use: the DID typed in, else the enrolled one. */
  const currentDid = async (): Promise<string> => {
    const typed = didInput.trim()
    if (typed) return typed
    const did = await keys.enrolledAt(PLACE)
    if (!did) throw new Error('no enrolled test key: tap "Enrol a key" first')
    return did
  }

  const signOnce = async (did: string, message: Uint8Array): Promise<string> => {
    const started = Date.now()
    const signature = await (await keys.signer(PLACE, did, 'stepUp', 'Approver key test: sign')).sign(message)
    const verifies = ed25519.verify(signature, message, publicKeyOf(did))
    return `signed in ${Date.now() - started} ms; signature ${
      verifies ? 'VERIFIES' : 'DOES NOT VERIFY'
    } against the did:key`
  }

  const capability = run('Capability', async () => {
    const available = await approverKeysAvailable()
    let native: string
    if (Platform.OS === 'android') {
      native = `approverKeyCapability() = ${await approverKeyCapability().catch((e) => `threw ${describe(e)}`)}`
    } else {
      native = `getSupportedBiometryType() = ${String(await getSupportedBiometryType().catch(() => null))}`
    }
    return `approverKeysAvailable() = ${available}; ${native}; ${Platform.OS} API ${String(Platform.Version)}`
  })

  const enrol = run('Enrol a key', async () => {
    const did = await keys.toEnrol(PLACE, 'Approver key test: keep a new key')
    await keys.markSent(did)
    await keys.markEnrolled(did)
    return `enrolled ${did} (Android: that was the seal prompt; the next signature is the second)`
  })

  const sign = run('Sign a test message', async () => {
    const did = await currentDid()
    return `${did}: ${await signOnce(did, new TextEncoder().encode(`approver key test ${Date.now()}`))}`
  })

  const signTwice = run('Sign twice quickly', async () => {
    const did = await currentDid()
    const first = await signOnce(did, new TextEncoder().encode(`approver key test A ${Date.now()}`))
    const between = Date.now()
    say(`Sign twice quickly: first ${first}`)
    const second = await signOnce(did, new TextEncoder().encode(`approver key test B ${Date.now()}`))
    return `second ${second}; second prompt began ${Date.now() - between} ms or less after the first signature`
  })

  const stillUsable = run('Is the key still usable?', async () => {
    const did = await currentDid()
    if (Platform.OS !== 'android') return `${did}: ${await signOnce(did, new TextEncoder().encode('usable?'))}`
    // Opens the sealed secret without signing (one prompt), as approverKey.ts reads it, and zeroes it at once.
    let secret: Uint8Array | undefined
    try {
      secret = await openApproverKey(aliasOf(did), 'Approver key test: is the key usable?')
      const matches = secret.length === 32 && ed25519.getPublicKey(secret).every((b, i) => b === publicKeyOf(did)[i])
      return `${did}: usable (opened; ${matches ? 'matches its did:key' : 'DOES NOT match its did:key'})`
    } catch (error) {
      const code = typeof error === 'object' && error !== null ? (error as { code?: unknown }).code : undefined
      return `${did}: ApproverKeyFailure: ${androidFailure(error)} (native code ${String(code)})`
    } finally {
      secret?.fill(0)
    }
  })

  const remove = run('Delete the key', async () => {
    const typed = didInput.trim()
    if (typed && Platform.OS === 'android')
      return `native delete of ${typed}: ${await deleteApproverKey(aliasOf(typed))}`
    const before = await new TestRecordStore().dids()
    await keys.removeAll()
    return before.length ? `deleted ${before.join(', ')}` : 'nothing to delete'
  })

  const buttons: [string, string, () => Promise<void>][] = [
    ['Capability', 'Capability', capability],
    ['Enrol a key', 'Enrol', enrol],
    ['Sign a test message', 'Sign', sign],
    ['Sign twice quickly', 'SignTwice', signTwice],
    ['Is the key still usable?', 'StillUsable', stillUsable],
    ['Delete the key', 'Delete', remove],
  ]

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.banner}>TEST BUILD: not shipped. Approver key lab screen.</Text>
      <Text style={styles.small} selectable testID={testIdWithKey('ApproverKeyTestRecords')}>
        Fake community {PLACE.communityDid}; identity {PLACE.identityDid}. Records:{' '}
        {records.length ? records.map((r) => `${r.did} [${r.state}]`).join(', ') : 'none'}
      </Text>
      <TextInput
        style={styles.input}
        value={didInput}
        onChangeText={setDidInput}
        placeholder="Optional: a did:key to check or delete (blank = the enrolled one)"
        autoCapitalize="none"
        autoCorrect={false}
        testID={testIdWithKey('ApproverKeyTestDid')}
      />
      {buttons.map(([label, id, onPress]) => (
        <Pressable
          key={id}
          style={[styles.button, busy && styles.disabled]}
          onPress={onPress}
          disabled={busy}
          accessibilityRole="button"
          testID={testIdWithKey(`ApproverKeyTest${id}`)}
        >
          <Text style={styles.buttonText}>{label}</Text>
        </Pressable>
      ))}
      <View style={styles.row}>
        <Pressable
          style={[styles.button, styles.secondary]}
          onPress={() => setLog([])}
          testID={testIdWithKey('ApproverKeyTestClearLog')}
        >
          <Text style={styles.buttonText}>Clear log</Text>
        </Pressable>
        <Pressable
          style={[styles.button, styles.secondary]}
          onPress={onClose}
          testID={testIdWithKey('ApproverKeyTestClose')}
        >
          <Text style={styles.buttonText}>Close</Text>
        </Pressable>
      </View>
      <Text style={styles.log} selectable testID={testIdWithKey('ApproverKeyTestLog')}>
        {log.length ? log.join('\n') : 'Results appear here, newest first.'}
      </Text>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  content: { padding: 16, paddingTop: 48 },
  banner: { color: '#B00020', fontWeight: 'bold', fontSize: 16, marginBottom: 8 },
  small: { color: '#333333', fontSize: 12, marginBottom: 8 },
  input: { borderWidth: 1, borderColor: '#999999', color: '#000000', padding: 8, marginBottom: 8, fontSize: 12 },
  row: { flexDirection: 'row', gap: 8 },
  button: { backgroundColor: '#0867F5', padding: 12, borderRadius: 6, marginBottom: 8, flexGrow: 1 },
  secondary: { backgroundColor: '#555555' },
  disabled: { opacity: 0.5 },
  buttonText: { color: '#FFFFFF', textAlign: 'center', fontWeight: 'bold' },
  log: { fontFamily: Platform.OS === 'android' ? 'monospace' : 'Courier', fontSize: 11, color: '#000000' },
})

export default ApproverKeyTest
