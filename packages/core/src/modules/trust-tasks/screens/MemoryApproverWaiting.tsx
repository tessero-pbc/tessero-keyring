/**
 * My devices: a device the person said may approve memory access, that the agent's list does not hold yet. Said in a
 * card with Try again, so an add that failed is never silent. The person already confirmed it when they added the
 * device, so trying again asks nothing.
 *
 * @module trust-tasks/screens/MemoryApproverWaiting
 */
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ActivityIndicator, StyleSheet, View } from 'react-native'

import Button, { ButtonType } from '../../../components/buttons/Button'
import { ThemedText } from '../../../components/texts/ThemedText'
import { useTheme } from '../../../contexts/theme'
import { testIdWithKey } from '../../../utils/testable'
import type { MemoryApprovals } from '../module/vtaAgent'

export const MemoryApproverIds = { card: 'MemoryApproverWaiting', retry: 'MemoryApproverTryAgain' } as const

export const MemoryApproverWaiting: React.FC<{
  waiting: MemoryApprovals['waiting'] | undefined
  onRetry: () => Promise<void>
}> = ({ waiting, onRetry }) => {
  const { t } = useTranslation()
  const { ColorPalette } = useTheme()
  const [busy, setBusy] = useState(false)
  const styles = StyleSheet.create({
    card: { backgroundColor: ColorPalette.brand.secondaryBackground, borderRadius: 8, padding: 16, gap: 8 },
    muted: { color: ColorPalette.grayscale.mediumGrey },
  })
  if (!waiting?.length) return null

  return (
    <View style={styles.card} testID={testIdWithKey(MemoryApproverIds.card)} accessibilityRole="alert">
      {waiting.map((device) => (
        <View key={device.did}>
          <ThemedText>
            {t('Approvals.Waiting', {
              device: device.label ?? t('Devices.Unnamed'),
              interpolation: { escapeValue: false },
            })}
          </ThemedText>
          {device.refusal ? (
            <ThemedText style={styles.muted}>{t(`Approvals.Refused.${device.refusal}`)}</ThemedText>
          ) : null}
        </View>
      ))}
      <Button
        title={t('VtaLink.TryAgain')}
        buttonType={ButtonType.Secondary}
        disabled={busy}
        onPress={() => {
          setBusy(true)
          void onRetry().finally(() => setBusy(false))
        }}
        testID={testIdWithKey(MemoryApproverIds.retry)}
      >
        {busy ? <ActivityIndicator color={ColorPalette.brand.primary} /> : null}
      </Button>
    </View>
  )
}
