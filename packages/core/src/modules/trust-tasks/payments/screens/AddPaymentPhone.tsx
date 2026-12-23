/**
 * Adding this phone as the member's payment approval device at a community (agent-payments-plan.md §6.1, Flow A:
 * K2, K3a/K3b, K4a, A5, K4b, K4c, A4e, A0n, A1l). One biometric, then the community's answer in words.
 *
 * @module trust-tasks/payments/screens/AddPaymentPhone
 */
import { useAgent } from '@bifold/react-hooks'
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native'
import React, { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ActivityIndicator, Linking, ScrollView, View } from 'react-native'
import * as Keychain from 'react-native-keychain'
import { SafeAreaView } from 'react-native-safe-area-context'

import Button, { ButtonType } from '../../../../components/buttons/Button'
import { ThemedText } from '../../../../components/texts/ThemedText'
import { useTheme } from '../../../../contexts/theme'
import { Screens, type MyAgentStackParams } from '../../../../types/navigators'
import { testIdWithKey } from '../../../../utils/testable'
import { communityLabelOf } from '../../screens/communityName'
import { ApproverKeyError } from '../../vtcApprover/approverKey'
import { approverKeysAvailable } from '../../vtcApprover/availability'
import { isAgentPaymentsOn } from '../agentPaymentsSwitch'
import { enrolPaymentApprover, type PaymentEnrolResult } from '../paymentEnrol'
import { paymentMemberAt } from '../paymentMember'

import { PaymentsIds } from './Payments.ids'
import { deviceLabel, failureWords, useBiometricName, usePaymentsWiring } from './paymentsWiring'

type Stage =
  | { kind: 'ask' }
  | { kind: 'adding' }
  | { kind: 'done'; words: string; ok: boolean; again?: boolean; settings?: boolean }

const AddPaymentPhone: React.FC = () => {
  const { t } = useTranslation()
  const { agent } = useAgent()
  const wiring = usePaymentsWiring(agent)
  const navigation = useNavigation()
  const { params } = useRoute<RouteProp<MyAgentStackParams, Screens.AddPaymentPhone>>()
  const { communityDid, fromScan } = params
  const { ColorPalette } = useTheme()
  const biometric = useBiometricName(t)
  const community = communityLabelOf(communityDid, t)
  const [stage, setStage] = useState<Stage>({ kind: 'ask' })
  const running = useRef(false)

  // A0n before anything: a device that can't hold the key is told so at once, and nothing is made.
  useEffect(() => {
    if (!approverKeysAvailable()) {
      setStage({ kind: 'done', ok: false, words: t('AgentPayments.CantKeepKey', { community }) })
      return
    }
    Keychain.getSupportedBiometryType()
      .then((type) => {
        if (!type) setStage({ kind: 'done', ok: false, settings: true, words: t('AgentPayments.NoLock') })
      })
      .catch(() => undefined)
  }, [t, community])

  const wordsOf = (result: PaymentEnrolResult): Stage => {
    switch (result.kind) {
      case 'enrolled':
        return {
          kind: 'done',
          ok: true,
          words: t(fromScan ? 'AgentPayments.AddedFromScan' : 'AgentPayments.Added', { community }),
        }
      case 'alreadyHere':
        return { kind: 'done', ok: true, words: t('AgentPayments.AlreadyDevice', { community }) }
      case 'tooMany':
        return { kind: 'done', ok: false, words: t('AgentPayments.FiveDevices', { community }) }
      default:
        return { kind: 'done', ok: false, again: true, words: t('AgentPayments.NotAdded', { community }) }
    }
  }

  const add = async () => {
    if (!wiring || running.current || !isAgentPaymentsOn()) return
    running.current = true
    setStage({ kind: 'adding' })
    try {
      const member = await paymentMemberAt(wiring.agent, communityDid)
      if (!member) {
        setStage({ kind: 'done', ok: false, words: t('AgentPayments.NotMember') })
        return
      }
      const result = await enrolPaymentApprover(
        { ...wiring, member },
        deviceLabel(t),
        t('AgentPayments.AddTitle', { community })
      )
      setStage(wordsOf(result))
    } catch (error) {
      const cancelled = error instanceof ApproverKeyError && error.reason === 'cancelled'
      if (cancelled) setStage({ kind: 'ask' })
      else
        setStage({
          kind: 'done',
          ok: false,
          again: !(error instanceof ApproverKeyError && error.reason === 'notAvailable'),
          words: failureWords(error, 'add', t, community, biometric),
        })
    } finally {
      running.current = false
    }
  }

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['bottom', 'left', 'right']} testID={testIdWithKey(PaymentsIds.addScreen)}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
        {stage.kind === 'ask' ? (
          <>
            {/* The warning first (K3a, US-20): before anything else on the frame. */}
            <View
              style={{
                padding: 12,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: ColorPalette.semantic.error,
              }}
            >
              <ThemedText variant="caption" testID={testIdWithKey(PaymentsIds.warning)}>
                {t('AgentPayments.Warning')}
              </ThemedText>
            </View>
            <ThemedText variant="headingThree" accessibilityRole="header" testID={testIdWithKey(PaymentsIds.addTitle)}>
              {t('AgentPayments.AddTitle', { community })}
            </ThemedText>
            <ThemedText>{t('AgentPayments.AddExplain')}</ThemedText>
            <ThemedText testID={testIdWithKey(PaymentsIds.addBody)}>
              {t('AgentPayments.AddBody', { community, biometric })}
            </ThemedText>
            <Button
              title={t('AgentPayments.AddThisPhone')}
              buttonType={ButtonType.Primary}
              testID={testIdWithKey(PaymentsIds.addApprove)}
              accessibilityLabel={t('AgentPayments.AddThisPhone')}
              onPress={add}
            />
            <Button
              title={t('Global.Cancel')}
              buttonType={ButtonType.Secondary}
              testID={testIdWithKey(PaymentsIds.addCancel)}
              accessibilityLabel={t('Global.Cancel')}
              onPress={() => navigation.goBack()}
            />
          </>
        ) : null}
        {stage.kind === 'adding' ? (
          <View style={{ alignItems: 'center', gap: 12, paddingTop: 40 }} testID={testIdWithKey(PaymentsIds.adding)}>
            <ActivityIndicator size="large" />
            <ThemedText accessibilityLiveRegion="polite">{t('AgentPayments.Adding')}</ThemedText>
          </View>
        ) : null}
        {stage.kind === 'done' ? (
          <>
            <ThemedText
              variant="headingFour"
              accessibilityLiveRegion="polite"
              style={{ color: stage.ok ? ColorPalette.semantic.success : ColorPalette.semantic.error }}
              testID={testIdWithKey(PaymentsIds.addResult)}
            >
              {stage.words}
            </ThemedText>
            {stage.settings ? (
              <Button
                title={t('AgentPayments.OpenSettings')}
                buttonType={ButtonType.Secondary}
                accessibilityLabel={t('AgentPayments.OpenSettings')}
                onPress={() => void Linking.openSettings()}
              />
            ) : null}
            {stage.again ? (
              <Button
                title={t('AgentPayments.AddAgain')}
                buttonType={ButtonType.Secondary}
                testID={testIdWithKey(PaymentsIds.addAgain)}
                accessibilityLabel={t('AgentPayments.AddAgain')}
                onPress={() => setStage({ kind: 'ask' })}
              />
            ) : null}
            <Button
              title={t('Global.Done')}
              buttonType={ButtonType.Primary}
              testID={testIdWithKey(PaymentsIds.addDone)}
              accessibilityLabel={t('Global.Done')}
              onPress={() => navigation.goBack()}
            />
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  )
}

export default AddPaymentPhone
