/**
 * The member's payment approval devices at one community, as the community lists them (agent-payments-plan.md §6.1,
 * Flow F: F1, F2, F3, F2e), and removing one (Flow C). This phone's own row says so; removing it also deletes its key.
 *
 * @module trust-tasks/payments/screens/PaymentPhones
 */
import { useAgent } from '@bifold/react-hooks'
import { useFocusEffect, useRoute, type RouteProp } from '@react-navigation/native'
import React, { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ActivityIndicator, Alert, Pressable, ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import Button, { ButtonType } from '../../../../components/buttons/Button'
import { ThemedText } from '../../../../components/texts/ThemedText'
import { useTheme } from '../../../../contexts/theme'
import type { MyAgentStackParams, Screens } from '../../../../types/navigators'
import { testIdWithKey } from '../../../../utils/testable'
import { CommunityGroup, CommunityGroupDivider } from '../../screens/CommunitySection'
import { communityLabelOf } from '../../screens/communityName'
import { localDate } from '../../screens/localTime'
import { isAgentPaymentsOn } from '../agentPaymentsSwitch'
import { listPaymentApprovers, removePaymentApprover, type PaymentApproverRow } from '../paymentEnrol'
import { paymentMemberAt, type PaymentMember } from '../paymentMember'

import { PaymentsIds } from './Payments.ids'
import { failureWords, useBiometricName, usePaymentsWiring } from './paymentsWiring'

type Read =
  | { kind: 'reading' }
  | { kind: 'failed'; words: string }
  | { kind: 'read'; member: PaymentMember; rows: PaymentApproverRow[]; mine?: string }

const PaymentPhones: React.FC = () => {
  const { t } = useTranslation()
  const { agent } = useAgent()
  const wiring = usePaymentsWiring(agent)
  const { params } = useRoute<RouteProp<MyAgentStackParams, Screens.PaymentPhones>>()
  const { communityDid } = params
  const { ColorPalette } = useTheme()
  const biometric = useBiometricName(t)
  const community = communityLabelOf(communityDid, t)
  const [read, setRead] = useState<Read>({ kind: 'reading' })
  const [said, setSaid] = useState<{ words: string; ok: boolean } | undefined>(undefined)
  const [removing, setRemoving] = useState<string | undefined>(undefined)

  const load = useCallback(async () => {
    if (!wiring || !isAgentPaymentsOn()) return
    setRead({ kind: 'reading' })
    try {
      const member = await paymentMemberAt(wiring.agent, communityDid)
      if (!member) return setRead({ kind: 'failed', words: t('AgentPayments.NotMember') })
      const rows = await listPaymentApprovers({ ...wiring, member })
      if (!rows) return setRead({ kind: 'failed', words: t('AgentPayments.CantRead', { community }) })
      const mine = await wiring.keys.enrolledAt({ communityDid, identityDid: member.did }, 'payments')
      setRead({ kind: 'read', member, rows, ...(mine ? { mine } : {}) })
    } catch (error) {
      setRead({ kind: 'failed', words: failureWords(error, 'remove', t, community, biometric) })
    }
  }, [wiring, communityDid, t, community, biometric])

  useFocusEffect(
    useCallback(() => {
      void load()
    }, [load])
  )

  const remove = (member: PaymentMember, row: PaymentApproverRow, thisPhone: boolean) => {
    if (!wiring) return
    const label = row.label ?? t('AgentPayments.FallbackLabel')
    Alert.alert(
      thisPhone
        ? t('AgentPayments.RemoveTitle', { community })
        : t('AgentPayments.RemoveOtherTitle', { label, community }),
      thisPhone ? t('AgentPayments.RemoveBody', { community }) : t('AgentPayments.RemoveOtherBody', { community }),
      [
        { text: t('Global.Cancel'), style: 'cancel' },
        {
          text: t('AgentPayments.Remove'),
          style: 'destructive',
          onPress: async () => {
            setRemoving(row.approverDid)
            setSaid(undefined)
            try {
              const result = await removePaymentApprover({ ...wiring, member }, row.approverDid)
              setSaid(
                result.kind === 'removed'
                  ? { ok: true, words: t('AgentPayments.Removed', { label }) }
                  : {
                      ok: false,
                      words: thisPhone
                        ? t('AgentPayments.NotRemoved', { community })
                        : t('AgentPayments.NotRemovedOther', { community }),
                    }
              )
            } catch (error) {
              setSaid({ ok: false, words: failureWords(error, 'remove', t, community, biometric) })
            } finally {
              setRemoving(undefined)
              void load()
            }
          },
        },
      ]
    )
  }

  const muted = { color: ColorPalette.grayscale.mediumGrey }

  return (
    <SafeAreaView
      style={{ flex: 1 }}
      edges={['bottom', 'left', 'right']}
      testID={testIdWithKey(PaymentsIds.phonesScreen)}
    >
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }}>
        <ThemedText variant="headingThree" accessibilityRole="header">
          {t('AgentPayments.PhonesTitle', { community })}
        </ThemedText>
        {said ? (
          <ThemedText
            accessibilityLiveRegion="polite"
            style={{ color: said.ok ? ColorPalette.semantic.success : ColorPalette.semantic.error }}
            testID={testIdWithKey(PaymentsIds.phonesResult)}
          >
            {said.words}
          </ThemedText>
        ) : null}
        {read.kind === 'reading' ? (
          <View style={{ alignItems: 'center', gap: 10 }} testID={testIdWithKey(PaymentsIds.phonesReading)}>
            <ActivityIndicator />
            <ThemedText style={muted}>{t('AgentPayments.Reading')}</ThemedText>
          </View>
        ) : null}
        {read.kind === 'failed' ? (
          <>
            <ThemedText style={{ color: ColorPalette.semantic.error }} testID={testIdWithKey(PaymentsIds.phonesFailed)}>
              {read.words}
            </ThemedText>
            <Button
              title={t('AgentPayments.TryAgain')}
              buttonType={ButtonType.Secondary}
              accessibilityLabel={t('AgentPayments.TryAgain')}
              onPress={() => void load()}
            />
          </>
        ) : null}
        {read.kind === 'read' ? (
          read.rows.length === 0 ? (
            <ThemedText style={muted}>{t('AgentPayments.ThisPhoneDoesntApprove')}</ThemedText>
          ) : (
            <CommunityGroup>
              {read.rows.map((row, i) => {
                const thisPhone = row.approverDid === read.mine
                const label = row.label ?? t('AgentPayments.FallbackLabel')
                const when = [
                  row.enrolledAt ? t('AgentPayments.AddedOn', { date: localDate(row.enrolledAt) }) : undefined,
                  row.lastUsedAt
                    ? t('AgentPayments.LastUsed', { date: localDate(row.lastUsedAt) })
                    : t('AgentPayments.NeverUsed'),
                ]
                  .filter(Boolean)
                  .join(' · ')
                return (
                  <View key={row.approverDid}>
                    {i > 0 ? <CommunityGroupDivider /> : null}
                    <View
                      style={{ padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}
                      testID={testIdWithKey(PaymentsIds.phoneRow)}
                    >
                      <View style={{ flex: 1, gap: 2 }}>
                        <ThemedText>{thisPhone ? `${label} · ${t('AgentPayments.ThisPhone')}` : label}</ThemedText>
                        <ThemedText variant="caption" style={muted}>
                          {when}
                        </ThemedText>
                      </View>
                      {removing === row.approverDid ? (
                        <ActivityIndicator />
                      ) : (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`${t('AgentPayments.Remove')} ${label}`}
                          disabled={removing !== undefined}
                          onPress={() => remove(read.member, row, thisPhone)}
                          testID={testIdWithKey(PaymentsIds.phoneRemove)}
                        >
                          <ThemedText style={{ color: ColorPalette.semantic.error }}>
                            {t('AgentPayments.Remove')}
                          </ThemedText>
                        </Pressable>
                      )}
                    </View>
                  </View>
                )
              })}
            </CommunityGroup>
          )
        ) : null}
      </ScrollView>
    </SafeAreaView>
  )
}

export default PaymentPhones
