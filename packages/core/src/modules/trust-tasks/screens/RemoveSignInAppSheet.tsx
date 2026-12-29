/**
 * "Remove <app>?": the confirm for Remove on Sign-in apps. It says what removing does (the next sign-in code asks
 * again) and what it does not do: end a session, tell the app, or delete the identity. Keep it closes the sheet and
 * changes nothing.
 *
 * @module trust-tasks/screens/RemoveSignInAppSheet
 */
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import Button, { ButtonType } from '../../../components/buttons/Button'
import SafeAreaModal from '../../../components/modals/SafeAreaModal'
import { ThemedText } from '../../../components/texts/ThemedText'
import { useTheme } from '../../../contexts/theme'
import { testIdWithKey } from '../../../utils/testable'

export const RemoveSignInAppSheetIds = {
  sheet: 'RemoveSignInAppSheet',
  remove: 'RemoveSignInAppSheetRemove',
  keep: 'RemoveSignInAppSheetKeep',
  backdrop: 'RemoveSignInAppSheetBackdrop',
} as const

interface Props {
  visible: boolean
  /** The app's address, as the screen shows it. */
  app: string
  onRemove: () => void
  onKeep: () => void
}

const RemoveSignInAppSheet: React.FC<Props> = ({ visible, app, onRemove, onKeep }) => {
  const { t } = useTranslation()
  const { ColorPalette } = useTheme()
  if (!visible) return null
  const words = { app, interpolation: { escapeValue: false } }
  const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    backdrop: { flex: 1 },
    safeAreaView: {
      backgroundColor: ColorPalette.brand.modalPrimaryBackground,
      borderTopRightRadius: 20,
      borderTopLeftRadius: 20,
      // Large text scrolls inside the sheet; it never pushes the buttons off the screen.
      maxHeight: '90%',
    },
    container: { paddingHorizontal: 24, paddingBottom: 24, paddingTop: 20, gap: 12 },
    muted: { color: ColorPalette.grayscale.mediumGrey },
  })
  return (
    <SafeAreaModal
      visible
      transparent
      animationType="slide"
      onRequestClose={onKeep}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={styles.overlay}>
        {/* A tap above the sheet keeps the app, for sighted use only; a screen reader starts at the title. */}
        <Pressable
          style={styles.backdrop}
          onPress={onKeep}
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          testID={testIdWithKey(RemoveSignInAppSheetIds.backdrop)}
        />
        <SafeAreaView style={styles.safeAreaView} edges={['bottom']} accessibilityViewIsModal>
          <ScrollView contentContainerStyle={styles.container} testID={testIdWithKey(RemoveSignInAppSheetIds.sheet)}>
            <ThemedText variant="headingFour" accessibilityRole="header">
              {t('SignInApps.RemoveTitle', words)}
            </ThemedText>
            <ThemedText>{t('SignInApps.RemoveBody')}</ThemedText>
            <ThemedText style={styles.muted}>{t('SignInApps.RemoveSession')}</ThemedText>
            <ThemedText style={styles.muted}>{t('SignInApps.RemoveNotTold')}</ThemedText>
            <ThemedText style={styles.muted}>{t('SignInApps.RemoveIdentity')}</ThemedText>
            <Button
              title={t('Devices.Remove')}
              buttonType={ButtonType.Critical}
              onPress={onRemove}
              testID={testIdWithKey(RemoveSignInAppSheetIds.remove)}
            />
            <Button
              title={t('SignInApps.Keep')}
              buttonType={ButtonType.Secondary}
              onPress={onKeep}
              testID={testIdWithKey(RemoveSignInAppSheetIds.keep)}
            />
          </ScrollView>
        </SafeAreaView>
      </View>
    </SafeAreaModal>
  )
}

export default RemoveSignInAppSheet
