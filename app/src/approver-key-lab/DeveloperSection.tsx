/**
 * Developer screen, test builds only: a row that opens the approver key lab in a modal. App.tsx's chooser is the other
 * way in (it needs no onboarding). Imported through ./index.tsx, so a default build never has this file.
 *
 * @module approver-key-lab/DeveloperSection
 */
import { SafeAreaModal, testIdWithKey, useTheme } from '@bifold/core'
import React, { useState } from 'react'
import { Pressable, Text } from 'react-native'

import ApproverKeyTest from './ApproverKeyTest'

const ApproverKeyLabDeveloperSection: React.FC = () => {
  const { TextTheme } = useTheme()
  const [visible, setVisible] = useState(false)
  return (
    <>
      <SafeAreaModal
        visible={visible}
        transparent={false}
        animationType={'slide'}
        onRequestClose={() => setVisible(false)}
      >
        <ApproverKeyTest onClose={() => setVisible(false)} />
      </SafeAreaModal>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Approver key test"
        onPress={() => setVisible(true)}
        testID={testIdWithKey('DeveloperApproverKeyTest')}
        style={{ padding: 16 }}
      >
        <Text style={{ ...TextTheme.normal, fontWeight: 'bold' }}>Approver key test (TEST BUILD: not shipped)</Text>
      </Pressable>
    </>
  )
}

export default ApproverKeyLabDeveloperSection
