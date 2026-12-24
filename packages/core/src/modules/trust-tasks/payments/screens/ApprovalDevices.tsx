/**
 * My Agent → Payments (agent-payments-plan.md §6.1, K1b): the communities where this phone approves the member's
 * payments, adding it at another, and pasting a payment link. Read from this phone's own records; nothing is sent.
 *
 * @module trust-tasks/payments/screens/ApprovalDevices
 */
import { useAgent } from '@bifold/react-hooks'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import React, { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import Icon from 'react-native-vector-icons/MaterialCommunityIcons'

import { ThemedText } from '../../../../components/texts/ThemedText'
import { useTheme } from '../../../../contexts/theme'
import { Screens } from '../../../../types/navigators'
import { testIdWithKey } from '../../../../utils/testable'
import { CommunityGroup, CommunityGroupDivider, CommunitySectionLabel } from '../../screens/CommunitySection'
import { communityLabelOf } from '../../screens/communityName'
import { isAgentPaymentsOn } from '../agentPaymentsSwitch'
import { approvalDeviceCommunities } from '../approvalDevicesHere'
import { paymentMembers } from '../paymentMember'

import { PaymentsIds } from './Payments.ids'

type Go = { navigate: (screen: string, params?: object) => void }

const ApprovalDevices: React.FC = () => {
  const { t } = useTranslation()
  const { agent } = useAgent()
  const navigation = useNavigation() as unknown as Go
  const { ColorPalette } = useTheme()
  const [approving, setApproving] = useState<string[] | undefined>(undefined)
  const [others, setOthers] = useState<string[]>([])

  useFocusEffect(
    useCallback(() => {
      let live = true
      if (!agent || !isAgentPaymentsOn()) return
      void (async () => {
        const here = await approvalDeviceCommunities(agent).catch(() => [] as string[])
        const members = await paymentMembers(agent).catch(() => [])
        if (!live) return
        setApproving(here)
        setOthers([...new Set(members.map((m) => m.communityDid))].filter((did) => !here.includes(did)))
      })()
      return () => {
        live = false
      }
    }, [agent])
  )

  const muted = { color: ColorPalette.grayscale.mediumGrey }
  const row = (key: string, label: string, onPress: () => void, testID: string, icon: string) => (
    <Pressable
      key={key}
      style={{ padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}
      accessibilityRole="button"
      onPress={onPress}
      testID={testIdWithKey(testID)}
    >
      <Icon name={icon} size={20} color={ColorPalette.brand.primary} />
      <ThemedText style={{ flex: 1 }}>{label}</ThemedText>
      <Icon name="chevron-right" size={20} color={ColorPalette.grayscale.mediumGrey} />
    </Pressable>
  )

  return (
    <SafeAreaView
      style={{ flex: 1 }}
      edges={['bottom', 'left', 'right']}
      testID={testIdWithKey(PaymentsIds.devicesScreen)}
    >
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }}>
        <ThemedText>{t('AgentPayments.Intro')}</ThemedText>
        <View
          style={{ padding: 12, borderRadius: 12, borderWidth: 1, borderColor: ColorPalette.semantic.error }}
          testID={testIdWithKey(PaymentsIds.warning)}
        >
          <ThemedText variant="caption">{t('AgentPayments.Warning')}</ThemedText>
        </View>

        <CommunitySectionLabel title={t('AgentPayments.ApprovalDevices')} />
        {approving && approving.length === 0 ? (
          <ThemedText style={muted} testID={testIdWithKey(PaymentsIds.devicesNone)}>
            {t('AgentPayments.NoCommunityYet')}
          </ThemedText>
        ) : null}
        {approving && approving.length > 0 ? (
          <CommunityGroup>
            {approving.map((did, i) => (
              <View key={did}>
                {i > 0 ? <CommunityGroupDivider /> : null}
                {row(
                  did,
                  communityLabelOf(did, t),
                  () => navigation.navigate(Screens.PaymentPhones, { communityDid: did }),
                  PaymentsIds.devicesCommunity,
                  'cellphone-check'
                )}
              </View>
            ))}
          </CommunityGroup>
        ) : null}

        {others.length > 0 ? (
          <>
            <CommunitySectionLabel title={t('AgentPayments.UseThisPhone')} />
            <CommunityGroup>
              {others.map((did, i) => (
                <View key={did}>
                  {i > 0 ? <CommunityGroupDivider /> : null}
                  {row(
                    did,
                    communityLabelOf(did, t),
                    () => navigation.navigate(Screens.AddPaymentPhone, { communityDid: did }),
                    PaymentsIds.devicesUseAt,
                    'cellphone-plus'
                  )}
                </View>
              ))}
            </CommunityGroup>
          </>
        ) : approving && approving.length === 0 ? (
          <ThemedText style={muted}>{t('AgentPayments.NoCommunities')}</ThemedText>
        ) : null}

        <CommunityGroup>
          {row(
            'paste',
            t('AgentPayments.PasteLink'),
            () => navigation.navigate(Screens.ApprovePayment, {}),
            PaymentsIds.pasteLink,
            'content-paste'
          )}
        </CommunityGroup>
        <ThemedText variant="caption" style={muted}>
          {t('AgentPayments.PasteHint')}
        </ThemedText>
        <ThemedText variant="caption" style={muted}>
          {t('AgentPayments.LostPhoneAcross')}
        </ThemedText>
      </ScrollView>
    </SafeAreaView>
  )
}

export default ApprovalDevices
