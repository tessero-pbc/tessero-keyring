/**
 * Which device the agent asks when an app wants access (approvalsDevice.ts), said in plain words, with the one thing
 * this phone may do about it. Nothing is changed without the person pressing, and confirming it is them.
 *
 * My devices shows every state. Elsewhere ({@link ApprovalsNeededNotice}) only the one that stops requests arriving:
 * several devices, none named.
 *
 * @module trust-tasks/screens/ApprovalsDevice
 */
import { useAgent } from '@bifold/react-hooks'
import { useFocusEffect } from '@react-navigation/native'
import React, { useCallback, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ActivityIndicator, StyleSheet, View } from 'react-native'

import Button, { ButtonType } from '../../../components/buttons/Button'
import { ThemedText } from '../../../components/texts/ThemedText'
import { useTheme } from '../../../contexts/theme'
import { testIdWithKey } from '../../../utils/testable'
import { approvalsRefusalOf, type ApprovalsDevice } from '../../connected-agents/hcp/approvalsDevice'
import { vtaAgent } from '../module/vtaAgent'
import type { AgentDevice } from '../module/vtaDevices'

import { deviceErrorWords } from './deviceErrorWords'

export const ApprovalsDeviceIds = {
  needed: 'ApprovalsNeeded',
  thisPhone: 'ApprovalsThisPhone',
  otherDevice: 'ApprovalsOtherDevice',
  unchecked: 'ApprovalsUnchecked',
  use: 'ApprovalsUseThisPhone',
  retry: 'ApprovalsTryAgain',
  error: 'ApprovalsError',
} as const

/** Whether approvals may be handed from this phone to `device`: another of the person's phones, in full use. */
export const canSendApprovalsTo = (state: ApprovalsDevice | undefined, device: AgentDevice): boolean =>
  state?.kind === 'thisPhone' &&
  state.named &&
  !device.isThisPhone &&
  // Only a Tessero Keyring phone can show a request to the person.
  device.kind === 'keyring' &&
  !device.accessRevoked &&
  !device.limitedAccess

export interface ApprovalsChoice {
  state: ApprovalsDevice | undefined
  busy: boolean
  error: string | undefined
  reload: () => Promise<void>
  useThisPhone: () => Promise<void>
  sendTo: (did: string) => Promise<void>
}

/** Read each time the screen comes into view, so a device added or removed since is counted. */
export function useApprovalsDevice(): ApprovalsChoice {
  const { t } = useTranslation()
  const { agent } = useAgent()
  const [state, setState] = useState<ApprovalsDevice | undefined>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | undefined>()
  // Only the latest read is kept: an older one that answers late would show what has since changed.
  const reads = useRef(0)

  const reload = useCallback(async () => {
    if (!agent) return
    const mine = ++reads.current
    const next = await vtaAgent.approvalsDevice(agent)
    // The same answer again keeps the state as it is, so nothing is drawn again for it.
    if (mine === reads.current) setState((held) => (JSON.stringify(held) === JSON.stringify(next) ? held : next))
  }, [agent])

  useFocusEffect(
    useCallback(() => {
      // A refusal said on an earlier visit goes once the screen has read again.
      void reload().then(() => setError(undefined))
    }, [reload])
  )

  const change = async (act: () => Promise<void>) => {
    setError(undefined)
    setBusy(true)
    try {
      await act()
    } catch (e) {
      const own = approvalsRefusalOf(e)
      setError(own ? t(`Approvals.Refused.${own}`) : deviceErrorWords(e, t))
    }
    // Read back whatever happened: a refused or unanswered change may still have found things different.
    await reload()
    setBusy(false)
  }

  return {
    state,
    busy,
    error,
    reload,
    useThisPhone: () =>
      change(async () => {
        if (agent) await vtaAgent.useThisPhoneForApprovals(agent, state?.kind === 'otherDevice')
      }),
    sendTo: (did) =>
      change(async () => {
        if (agent) await vtaAgent.sendApprovalsToDevice(agent, did)
      }),
  }
}

export const ApprovalsDeviceCard: React.FC<{ choice: ApprovalsChoice; deviceName?: string; inset?: boolean }> = ({
  choice,
  deviceName,
  inset,
}) => {
  const { t } = useTranslation()
  const { ColorPalette } = useTheme()
  const { state, busy, error } = choice
  const styles = StyleSheet.create({
    card: {
      backgroundColor: ColorPalette.brand.secondaryBackground,
      borderRadius: 8,
      padding: 16,
      gap: 8,
      // On a list with no padding of its own.
      margin: inset ? 16 : 0,
    },
    muted: { color: ColorPalette.grayscale.mediumGrey },
    error: { color: ColorPalette.semantic.error },
  })

  if (!state || state.kind === 'none') return null

  const errorLine = error ? (
    <ThemedText style={styles.error} accessibilityRole="alert" testID={testIdWithKey(ApprovalsDeviceIds.error)}>
      {error}
    </ThemedText>
  ) : null
  const useButton = (
    <Button
      title={t('Approvals.UseThisPhone')}
      buttonType={ButtonType.Primary}
      onPress={() => void choice.useThisPhone()}
      disabled={busy}
      testID={testIdWithKey(ApprovalsDeviceIds.use)}
    >
      {busy ? <ActivityIndicator color={ColorPalette.grayscale.white} /> : null}
    </Button>
  )

  if (state.kind === 'needed') {
    return (
      <View style={styles.card} testID={testIdWithKey(ApprovalsDeviceIds.needed)}>
        <ThemedText variant="bold">{t('Approvals.NeededTitle')}</ThemedText>
        <ThemedText>{t('Approvals.NeededBody')}</ThemedText>
        {errorLine}
        {useButton}
      </View>
    )
  }
  if (state.kind === 'unchecked') {
    return (
      <View style={styles.card} testID={testIdWithKey(ApprovalsDeviceIds.unchecked)}>
        <ThemedText style={styles.muted}>{t('Approvals.Unchecked')}</ThemedText>
        {errorLine}
        <Button
          title={t('VtaLink.TryAgain')}
          buttonType={ButtonType.Secondary}
          onPress={() => void choice.reload()}
          testID={testIdWithKey(ApprovalsDeviceIds.retry)}
        />
      </View>
    )
  }
  if (state.kind === 'thisPhone') {
    return (
      <View style={styles.card} testID={testIdWithKey(ApprovalsDeviceIds.thisPhone)}>
        <ThemedText>{t('Approvals.ThisPhone')}</ThemedText>
        {errorLine}
      </View>
    )
  }
  return (
    <View style={styles.card} testID={testIdWithKey(ApprovalsDeviceIds.otherDevice)}>
      <ThemedText>
        {t('Approvals.OtherDevice', {
          device: deviceName ?? t('Approvals.AnotherDevice'),
          interpolation: { escapeValue: false },
        })}
      </ThemedText>
      {state.canTakeOver ? null : (
        <ThemedText style={styles.muted}>{t(state.fixed ? 'Approvals.Fixed' : 'Approvals.MoveThere')}</ThemedText>
      )}
      {errorLine}
      {state.canTakeOver ? useButton : null}
    </View>
  )
}

/**
 * For the screens beside approvals: nothing, unless requests are being refused for want of a named device (and, once
 * the person has named this phone there, the line saying so).
 */
export const ApprovalsNeededNotice: React.FC<{ inset?: boolean }> = ({ inset }) => {
  const choice = useApprovalsDevice()
  const asked = useRef(false)
  if (choice.state?.kind === 'needed') asked.current = true
  const show = choice.state?.kind === 'needed' || (asked.current && choice.state?.kind === 'thisPhone')
  return show ? <ApprovalsDeviceCard choice={choice} inset={inset} /> : null
}
