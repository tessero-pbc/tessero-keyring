/**
 * The Payments section on a community's page (agent-payments-plan.md §6.1, frames K1a and K1c): whether this phone
 * approves the member's payments there, adding or removing it, pasting a payment link, and the member's other devices.
 * Shown only to a member, and only while agent payments is on.
 *
 * @module trust-tasks/payments/screens/CommunityPaymentsSection
 */
import { useAgent } from '@bifold/react-hooks'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import React, { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Alert, Pressable, View } from 'react-native'
import Icon from 'react-native-vector-icons/MaterialCommunityIcons'

import Button, { ButtonType } from '../../../../components/buttons/Button'
import { ThemedText } from '../../../../components/texts/ThemedText'
import { useTheme } from '../../../../contexts/theme'
import { Screens } from '../../../../types/navigators'
import { testIdWithKey } from '../../../../utils/testable'
import { CommunityGroup, CommunityGroupDivider, CommunitySectionLabel } from '../../screens/CommunitySection'
import { communityLabelOf } from '../../screens/communityName'
import type { ApproverRecord } from '../../vtcApprover/approverRecords'
import { isAgentPaymentsOn } from '../agentPaymentsSwitch'
import { removePaymentApprover } from '../paymentEnrol'
import { paymentMemberAt, type PaymentMember } from '../paymentMember'

import { PaymentsIds } from './Payments.ids'
import { failureWords, useBiometricName, usePaymentsWiring } from './paymentsWiring'

type Here = { member: PaymentMember; mine?: ApproverRecord }

type Go = { navigate: (screen: string, params?: object) => void }

export const CommunityPaymentsSection: React.FC<{ communityDid: string }> = ({ communityDid }) => {
  const { t } = useTranslation()
  const { agent } = useAgent()
  const wiring = usePaymentsWiring(agent)
  const navigation = useNavigation() as unknown as Go
  const { ColorPalette } = useTheme()
  const biometric = useBiometricName(t)
  const [here, setHere] = useState<Here | null | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const [said, setSaid] = useState<string | undefined>(undefined)
  const community = communityLabelOf(communityDid, t)

  const read = useCallback(async () => {
    if (!wiring || !isAgentPaymentsOn()) return setHere(null)
    try {
      const member = await paymentMemberAt(wiring.agent, communityDid)
      if (!member) return setHere(null)
      const records = await wiring.keys.records()
      const here = records.filter(
        (r) => r.communityDid === communityDid && r.identityDid === member.did && r.state === 'enrolled'
      )
      const mine = here.find((r) => r.madeFor === 'payments') ?? here[0]
      setHere({ member, ...(mine ? { mine } : {}) })
    } catch {
      setHere(null)
    }
  }, [wiring, communityDid])

  useFocusEffect(
    useCallback(() => {
      void read()
    }, [read])
  )

  if (!isAgentPaymentsOn() || !here) return null
  const muted = { color: ColorPalette.grayscale.mediumGrey }

  const removeThisPhone = () => {
    const mine = here.mine
    if (!wiring || !mine) return
    Alert.alert(t('AgentPayments.RemoveTitle', { community }), t('AgentPayments.RemoveBody', { community }), [
      { text: t('Global.Cancel'), style: 'cancel' },
      {
        text: t('AgentPayments.Remove'),
        style: 'destructive',
        onPress: async () => {
          setBusy(true)
          setSaid(undefined)
          try {
            const removed = await removePaymentApprover({ ...wiring, member: here.member }, mine.did)
            setSaid(removed.kind === 'removed' ? undefined : t('AgentPayments.NotRemoved', { community }))
          } catch (error) {
            setSaid(failureWords(error, 'remove', t, community, biometric))
          } finally {
            setBusy(false)
            void read()
          }
        },
      },
    ])
  }

  return (
    <View style={{ gap: 8 }} testID={testIdWithKey(PaymentsIds.section)}>
      <CommunitySectionLabel title={t('AgentPayments.Section')} />
      <ThemedText variant="caption" style={muted} testID={testIdWithKey(PaymentsIds.warning)}>
        {t('AgentPayments.Warning')}
      </ThemedText>
      <CommunityGroup>
        <View style={{ padding: 14, gap: 10 }}>
          {here.mine?.madeFor === 'payments' ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Icon name="cellphone-check" size={22} color={ColorPalette.semantic.success} />
              <ThemedText style={{ flex: 1 }} testID={testIdWithKey(PaymentsIds.thisPhone)}>
                {t('AgentPayments.ThisPhone')}
              </ThemedText>
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={removeThisPhone}
                testID={testIdWithKey(PaymentsIds.removeThisPhone)}
              >
                <ThemedText style={{ color: ColorPalette.semantic.error }}>{t('AgentPayments.Remove')}</ThemedText>
              </Pressable>
            </View>
          ) : here.mine ? (
            <ThemedText testID={testIdWithKey(PaymentsIds.thisPhoneByInvitation)}>
              {t('AgentPayments.ThisPhoneByInvitation', { community })}
            </ThemedText>
          ) : (
            <>
              <ThemedText variant="caption" style={muted}>
                {t('AgentPayments.ThisPhoneDoesntApprove')}
              </ThemedText>
              <Button
                title={t('AgentPayments.AddThisPhone')}
                buttonType={ButtonType.Primary}
                testID={testIdWithKey(PaymentsIds.addThisPhone)}
                accessibilityLabel={t('AgentPayments.AddThisPhone')}
                onPress={() => navigation.navigate(Screens.AddPaymentPhone, { communityDid })}
              />
            </>
          )}
          {said ? (
            <ThemedText
              style={{ color: ColorPalette.semantic.error }}
              testID={testIdWithKey(PaymentsIds.sectionFailed)}
            >
              {said}
            </ThemedText>
          ) : null}
        </View>
        <CommunityGroupDivider />
        <Pressable
          style={{ padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}
          accessibilityRole="button"
          onPress={() => navigation.navigate(Screens.ApprovePayment, {})}
          testID={testIdWithKey(PaymentsIds.pasteLink)}
        >
          <Icon name="content-paste" size={20} color={ColorPalette.brand.primary} />
          <ThemedText style={{ flex: 1 }}>{t('AgentPayments.PasteLink')}</ThemedText>
          <Icon name="chevron-right" size={20} color={ColorPalette.grayscale.mediumGrey} />
        </Pressable>
        <CommunityGroupDivider />
        <Pressable
          style={{ padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}
          accessibilityRole="button"
          onPress={() => navigation.navigate(Screens.PaymentPhones, { communityDid })}
          testID={testIdWithKey(PaymentsIds.phones)}
        >
          <Icon name="cellphone-link" size={20} color={ColorPalette.brand.primary} />
          <ThemedText style={{ flex: 1 }}>{t('AgentPayments.ApprovalDevices')}</ThemedText>
          <Icon name="chevron-right" size={20} color={ColorPalette.grayscale.mediumGrey} />
        </Pressable>
      </CommunityGroup>
      <ThemedText variant="caption" style={muted} testID={testIdWithKey(PaymentsIds.pasteHint)}>
        {t('AgentPayments.PasteHint')}
      </ThemedText>
    </View>
  )
}

export default CommunityPaymentsSection
