/**
 * Tessero Keyring's push path is a push wake-up gateway that holds the token,
 * provisioned by the phone's agent (docs/plans/push-notifications-plan.md §1,
 * step 1.2). The inherited BC Wallet path handed the FCM token to the DIDComm
 * mediator through Credo's push module instead; this fails if any of it comes
 * back into the app's source.
 *
 * Relay-native push (`PUSH_RELAY_NATIVE`, a temporary mode for tester builds)
 * also gives the mediator the FCM token, but through the app's own
 * `setMediatorDeviceInfo`, never through that path. So the guard keeps its
 * words, also refuses Credo's push package, and checks that a build without the
 * flag has no relay-native push.
 */
import fs from 'fs'
import path from 'path'

import { pushMode } from '@/push/pushMode'

const SRC = path.join(__dirname, '..', '..', 'src')
const APP_ROOT_FILES = ['App.tsx', 'container-imp.ts', 'index.js'].map((f) => path.join(__dirname, '..', '..', f))
const FORBIDDEN = [
  'pushNotificationsFcm',
  'PushNotificationsHelper',
  'MEDIATOR_USE_PUSH_NOTIFICATIONS',
  'setDeviceInfo',
  'didcomm-push-notifications',
]

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return sourceFiles(full)
    return /\.(ts|tsx|js)$/.test(entry.name) ? [full] : []
  })
}

describe('the inherited BC Wallet push path', () => {
  it('is gone from the app source', () => {
    const files = [...sourceFiles(SRC), ...APP_ROOT_FILES.filter((f) => fs.existsSync(f))]
    const hits = files.flatMap((file) => {
      const text = fs.readFileSync(file, 'utf8')
      return FORBIDDEN.filter((word) => text.includes(word)).map((word) => `${path.relative(SRC, file)}: ${word}`)
    })
    expect(hits).toEqual([])
  })

  it("keeps Credo's push package out of the app", () => {
    const { dependencies, devDependencies } = JSON.parse(
      fs.readFileSync(path.join(__dirname, '..', '..', 'package.json'), 'utf8')
    )
    expect(
      Object.keys({ ...dependencies, ...devDependencies }).filter((d) => d.includes('push-notifications'))
    ).toEqual([])
  })

  it('gives the mediator no push token unless a build asks for it by name', () => {
    expect(pushMode({})).toBe('off')
    expect(pushMode({ PUSH_RELAY_NATIVE: '' })).toBe('off')
    expect(pushMode({ PUSH_RELAY_NATIVE: 'false' })).toBe('off')
  })
})
