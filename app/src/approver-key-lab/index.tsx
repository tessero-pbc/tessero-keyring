/**
 * The approver key lab, as a TEST BUILD sees it. The one door the app uses: App.tsx and the Developer screen import
 * from './approver-key-lab' and from nowhere else (scripts/ci/check-approver-lab-gating.mjs holds that).
 *
 * `metro.config.js` resolves this import to app/metro/approverKeyLabStub.tsx unless the build is made with
 * KEYRING_APPROVER_TEST=1, so a default build (debug or release, store or CI) carries neither this file nor the
 * screen. The Gradle side of the same switch is `-PkeyringApproverTest` (own application ID, installs beside the real
 * app); scripts/approver-key-test/build-android.sh sets both.
 *
 * @module approver-key-lab
 */
import { testIdWithKey } from '@bifold/core'
import React, { useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import SplashScreen from 'react-native-splash-screen'

import ApproverKeyTest from './ApproverKeyTest'

/**
 * True in a test build. The stub says false; nothing else decides it. The string is the marker
 * scripts/ci/check-no-approver-lab.sh (and the build script) look for in a bundle.
 */
export const approverKeyLabBuild = true
export const APPROVER_KEY_LAB_MARKER = 'APPROVER_KEY_LAB_BUILD'

/** The Developer screen's row that opens the lab in a modal. */
export { default as ApproverKeyLabDeveloperSection } from './DeveloperSection'

/**
 * At every launch of a test build: ask whether to open the lab before the app, so the lab is reachable with no
 * onboarding, mediator or network.
 */
export const ApproverKeyLabGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [choice, setChoice] = useState<'ask' | 'test' | 'app'>('ask')
  useEffect(() => {
    if (choice !== 'app') SplashScreen.hide()
  }, [choice])
  if (choice === 'app') return <>{children}</>
  if (choice === 'test') return <ApproverKeyTest onClose={() => setChoice('ask')} />
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#FFFFFF' }}>
      <Text style={{ color: '#B00020', fontWeight: 'bold', fontSize: 18, marginBottom: 16 }}>
        TEST BUILD: not shipped. Approver key lab build.
      </Text>
      <Pressable
        style={{ backgroundColor: '#0867F5', padding: 14, borderRadius: 6, marginBottom: 12 }}
        onPress={() => setChoice('test')}
        accessibilityRole="button"
        testID={testIdWithKey('ApproverKeyTestGateOpen')}
      >
        <Text style={{ color: '#FFFFFF', textAlign: 'center', fontWeight: 'bold' }}>Open the approver key test</Text>
      </Pressable>
      <Pressable
        style={{ backgroundColor: '#555555', padding: 14, borderRadius: 6 }}
        onPress={() => setChoice('app')}
        accessibilityRole="button"
        testID={testIdWithKey('ApproverKeyTestGateApp')}
      >
        <Text style={{ color: '#FFFFFF', textAlign: 'center', fontWeight: 'bold' }}>Continue to the app</Text>
      </Pressable>
    </View>
  )
}
