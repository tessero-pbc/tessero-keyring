/**
 * Approving a payment the member started on a community's website (agent-payments-plan.md §6.1, Flow B): the code is
 * scanned in the app or pasted here (a link from another app is refused, B0x), read once ("Checking this payment…",
 * B2), shown with the warning first (K5a), approved with the biometric or declined, and the community's answer said
 * in words (K6, B3r, B4m). When the person comes back to the app the payment's state is read once (B4w/B4p/B4n/B4g).
 *
 * @module trust-tasks/payments/screens/ApprovePayment
 */
import { useAgent } from '@bifold/react-hooks'
import Clipboard from '@react-native-clipboard/clipboard'
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ActivityIndicator, AppState, ScrollView, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import Button, { ButtonType } from '../../../../components/buttons/Button'
import { ThemedText } from '../../../../components/texts/ThemedText'
import { useTheme } from '../../../../contexts/theme'
import { Screens, type MyAgentStackParams } from '../../../../types/navigators'
import { testIdWithKey } from '../../../../utils/testable'
import { communityLabelOf } from '../../screens/communityName'
import { ApproverKeyError } from '../../vtcApprover/approverKey'
import { isAgentPaymentsOn } from '../agentPaymentsSwitch'
import { formatMinorUnits, spokenMinorUnits } from '../currency'
import { PaymentLinksUnread } from '../paymentEnrol'
import {
  approvePayment,
  declinePayment,
  isPaymentCode,
  isSettledState,
  keyEnded,
  nextPaymentState,
  paymentCodeOf,
  PaymentStepUpRefused,
  readPaymentState,
  readPaymentStepUp,
  type PaymentAnswer,
  type PaymentShown,
  type PaymentState,
  type PaymentStepUpRefusal,
} from '../paymentStepUp'

import { PaymentsIds } from './Payments.ids'
import { failureWords, useBiometricName, usePaymentsWiring } from './paymentsWiring'

type Stage =
  | { kind: 'paste' }
  | { kind: 'checking' }
  | { kind: 'refused'; words: string; addHere?: string; retry?: string }
  | { kind: 'show'; paying: PaymentShown }
  | { kind: 'sending'; paying: PaymentShown }
  | { kind: 'answered'; paying?: PaymentShown; words: string; ok: boolean; approved?: boolean; addHere?: string }

const REFUSAL_WORDS: Record<PaymentStepUpRefusal, string> = {
  expired: 'AgentPayments.Expired',
  notMember: 'AgentPayments.NotMember',
  notSetUp: 'AgentPayments.NotSetUp',
  notFromCommunity: 'AgentPayments.CantConfirm',
  cantCheck: 'AgentPayments.CantCheck',
  doesntMatch: 'AgentPayments.DoesntMatch',
  newerVersion: 'AgentPayments.NewerVersion',
  cardUnread: 'AgentPayments.CardUnread',
  groupUnread: 'AgentPayments.GroupUnread',
  unreachable: 'AgentPayments.CommunityUnreachableApprove',
  notPayment: 'AgentPayments.NotPaymentLink',
}

const STATE_WORDS: Record<PaymentState, string> = {
  waiting: 'AgentPayments.Waiting',
  paid: 'AgentPayments.Paid',
  notPaid: 'AgentPayments.NotPaid',
  governor: 'AgentPayments.Governor',
  unknown: 'AgentPayments.NoAnswer',
}

/**
 * The seller as the member reads it (§3.5 step 7): a website's full address, its host in bold and the path after it,
 * so two sellers under one host never look the same; a DID whole, in plain text.
 */
export function sellerOf(target: string): { strong: string; rest: string } {
  if (target.startsWith('https://')) {
    // From the parsed address only, never the raw text: the host lower-cased with its port, then path and query.
    try {
      const url = new URL(target)
      if (url.username || url.password) return { strong: '', rest: '' }
      // A parser may end the path with a "/" the seller's address does not have: it is shown only when the address has it.
      const path = url.pathname === '/' ? '' : url.pathname
      const written = target.slice('https://'.length).split(/[?#]/)[0]
      const rest = `${path.endsWith('/') && !written.endsWith('/') ? path.slice(0, -1) : path}${url.search}`
      return { strong: url.host.toLowerCase(), rest }
    } catch {
      return { strong: '', rest: '' }
    }
  }
  // A DID seller is shown whole, as plain text: no part of it is put forward as its name until VTI-Q102 names sellers.
  return { strong: '', rest: target }
}

const ApprovePayment: React.FC = () => {
  const { t } = useTranslation()
  const { agent } = useAgent()
  const wiring = usePaymentsWiring(agent)
  const navigation = useNavigation() as unknown as { goBack: () => void; navigate: (s: string, p?: object) => void }
  const { params } = useRoute<RouteProp<MyAgentStackParams, Screens.ApprovePayment>>()
  const { ColorPalette } = useTheme()
  const biometric = useBiometricName(t)
  const [stage, setStage] = useState<Stage>(params?.link ? { kind: 'checking' } : { kind: 'paste' })
  const [pasted, setPasted] = useState('')
  const [state, setState] = useState<PaymentState | undefined>(undefined)
  const [now, setNow] = useState(Date.now())
  const busy = useRef(false)
  const read = useRef<string | undefined>(undefined)
  // Counts the payments opened on this screen: a state read for an earlier one is dropped when it lands.
  const opened = useRef(0)

  const communityOf = (link: string): string => {
    try {
      return communityLabelOf(paymentCodeOf(link).communityDid, t)
    } catch {
      return t('AgentPayments.OneCommunity')
    }
  }

  const open = useCallback(
    async (link: string) => {
      if (!wiring || busy.current) return
      // The handle is spent by the read: the same code is never read twice on one screen.
      if (read.current === link) return
      if (!isAgentPaymentsOn() || !isPaymentCode(link)) {
        setStage({ kind: 'refused', words: t('AgentPayments.NotPaymentLink') })
        return
      }
      read.current = link
      busy.current = true
      // A new payment starts with no state: one settled for an earlier payment on this screen never carries over.
      opened.current += 1
      setState(undefined)
      setStage({ kind: 'checking' })
      const community = communityOf(link)
      try {
        const paying = await readPaymentStepUp(link, wiring)
        setStage({ kind: 'show', paying })
      } catch (error) {
        const reason = error instanceof PaymentStepUpRefused ? error.reason : undefined
        const words = reason
          ? t(REFUSAL_WORDS[reason], { community })
          : failureWords(error, 'read', t, community, biometric)
        // Read again on "Try again" only where the plan says to (§3.5 step 3): the community could not be reached, or
        // the links were unread and nothing was sent.
        const retry = error instanceof PaymentLinksUnread || reason === 'unreachable' ? link : undefined
        setStage({
          kind: 'refused',
          words,
          ...(reason === 'notSetUp' ? { addHere: paymentCodeOf(link).communityDid } : {}),
          ...(retry ? { retry } : {}),
        })
      } finally {
        busy.current = false
      }
    },
    // communityOf reads only t.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [wiring, t, biometric]
  )

  useEffect(() => {
    if (params?.link) void open(params.link)
  }, [params?.link, open])

  // The time left, once a second while the payment is shown.
  useEffect(() => {
    if (stage.kind !== 'show') return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [stage.kind])

  const checkState = useCallback(
    async (paying: PaymentShown) => {
      if (!wiring) return
      const forPayment = opened.current
      let answer: PaymentState
      try {
        answer = await readPaymentState(paying, wiring)
      } catch {
        answer = 'unknown'
      }
      // Another payment was opened while this one's state was read: the answer is not about the one on screen.
      if (forPayment !== opened.current) return
      setState((shown) => nextPaymentState(shown, answer))
    },
    [wiring]
  )

  // Coming back to the app after approving reads the payment's state once (never in the background).
  useEffect(() => {
    if (stage.kind !== 'answered' || !stage.approved || !stage.paying) return
    const paying = stage.paying
    let readOnce = false
    const subscription = AppState.addEventListener('change', (next) => {
      if (next !== 'active' || readOnce) return
      readOnce = true
      void checkState(paying)
    })
    return () => subscription.remove()
  }, [stage, checkState])

  const answerWords = (answer: PaymentAnswer, community: string): Omit<Stage & { kind: 'answered' }, 'kind'> => {
    switch (answer.kind) {
      case 'approved':
        return { ok: true, approved: true, words: t('AgentPayments.Approved', { community }) }
      case 'expired':
        return { ok: false, words: t('AgentPayments.Expired') }
      case 'cantApprove':
        return { ok: false, words: t('AgentPayments.CantApprove', { community }) }
      case 'mayHaveGone':
        return { ok: false, words: t('AgentPayments.MayHaveGone') }
      default:
        return { ok: false, words: t('AgentPayments.Invalid', { community }) }
    }
  }

  const approve = async (paying: PaymentShown) => {
    if (!wiring || busy.current) return
    busy.current = true
    const community = communityLabelOf(paying.member.communityDid, t)
    setStage({ kind: 'sending', paying })
    try {
      const answer = await approvePayment(paying, wiring, t('AgentPayments.ApproveTitle'))
      setStage({ kind: 'answered', paying, ...answerWords(answer, community) })
    } catch (error) {
      if (error instanceof ApproverKeyError && error.reason === 'cancelled') {
        setStage({ kind: 'show', paying })
      } else {
        setStage({
          kind: 'answered',
          paying,
          ok: false,
          words: failureWords(error, 'approve', t, community, biometric),
          ...(keyEnded(error) ? { addHere: paying.member.communityDid } : {}),
        })
      }
    } finally {
      busy.current = false
    }
  }

  const decline = async (paying: PaymentShown) => {
    if (!wiring || busy.current) return
    busy.current = true
    setStage({ kind: 'sending', paying })
    // Nothing is approved whatever comes of sending the no.
    await declinePayment(paying, wiring).catch(() => undefined)
    busy.current = false
    setStage({ kind: 'answered', ok: true, words: t('AgentPayments.Declined') })
  }

  const muted = { color: ColorPalette.grayscale.mediumGrey }
  const box = {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: ColorPalette.grayscale.lightGrey,
    backgroundColor: ColorPalette.grayscale.white,
    gap: 10,
  }

  const addHereButton = (communityDid?: string) =>
    communityDid ? (
      <Button
        title={t('AgentPayments.AddThisPhone')}
        buttonType={ButtonType.Secondary}
        testID={testIdWithKey(PaymentsIds.addThisPhone)}
        accessibilityLabel={t('AgentPayments.AddThisPhone')}
        onPress={() => navigation.navigate(Screens.AddPaymentPhone, { communityDid, fromScan: true })}
      />
    ) : null

  const doneButton = (
    <Button
      title={t('Global.Done')}
      buttonType={ButtonType.Primary}
      testID={testIdWithKey(PaymentsIds.done)}
      accessibilityLabel={t('Global.Done')}
      onPress={() => navigation.goBack()}
    />
  )

  const body = (): React.ReactNode => {
    switch (stage.kind) {
      case 'paste':
        return (
          <>
            <ThemedText variant="headingThree" accessibilityRole="header">
              {t('AgentPayments.PasteLink')}
            </ThemedText>
            <ThemedText style={muted}>{t('AgentPayments.PasteHint')}</ThemedText>
            <TextInput
              value={pasted}
              onChangeText={setPasted}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="https://"
              accessibilityLabel={t('AgentPayments.PasteLink')}
              testID={testIdWithKey(PaymentsIds.pasteField)}
              style={{ ...box, minHeight: 48, color: ColorPalette.grayscale.black }}
            />
            <Button
              title={t('AgentPayments.PasteLink')}
              buttonType={ButtonType.Secondary}
              testID={testIdWithKey(PaymentsIds.pasteButton)}
              accessibilityLabel={t('AgentPayments.PasteLink')}
              onPress={async () => setPasted((await Clipboard.getString()).trim())}
            />
            <Button
              title={t('Global.Continue')}
              buttonType={ButtonType.Primary}
              disabled={!pasted.trim()}
              testID={testIdWithKey(PaymentsIds.openPasted)}
              accessibilityLabel={t('Global.Continue')}
              onPress={() => void open(pasted.trim())}
            />
          </>
        )
      case 'checking':
        return (
          <View style={{ alignItems: 'center', gap: 12, paddingTop: 40 }} testID={testIdWithKey(PaymentsIds.checking)}>
            <ActivityIndicator size="large" />
            <ThemedText accessibilityLiveRegion="polite">{t('AgentPayments.Checking')}</ThemedText>
          </View>
        )
      case 'refused':
        return (
          <>
            <ThemedText
              variant="headingFour"
              accessibilityLiveRegion="polite"
              style={{ color: ColorPalette.semantic.error }}
              testID={testIdWithKey(PaymentsIds.refused)}
            >
              {stage.words}
            </ThemedText>
            {stage.retry ? (
              <Button
                title={t('AgentPayments.TryAgain')}
                buttonType={ButtonType.Secondary}
                testID={testIdWithKey(PaymentsIds.tryAgain)}
                accessibilityLabel={t('AgentPayments.TryAgain')}
                onPress={() => {
                  const link = stage.retry
                  read.current = undefined
                  if (link) void open(link)
                }}
              />
            ) : null}
            {addHereButton(stage.addHere)}
            {doneButton}
          </>
        )
      case 'show':
      case 'sending': {
        const { paying } = stage
        const community = communityLabelOf(paying.member.communityDid, t)
        const { amount, currency } = paying.maxAmount
        const left = Math.max(0, paying.shown.expiresAt - now)
        const minutes = Math.floor(left / 60_000)
        const card = [paying.cardLabel, paying.brand, paying.lastFour ? `•••• ${paying.lastFour}` : undefined]
          .filter(Boolean)
          .join(' · ')
        const sending = stage.kind === 'sending'
        return (
          <>
            {/* The warning first (K5a, B11): before the amount, never folded away. */}
            <View
              style={{ padding: 12, borderRadius: 12, borderWidth: 1, borderColor: ColorPalette.semantic.error }}
              testID={testIdWithKey(PaymentsIds.warning)}
            >
              <ThemedText variant="caption">{t('AgentPayments.Warning')}</ThemedText>
            </View>
            <ThemedText style={muted}>{t('AgentPayments.CommunityAsks', { community })}</ThemedText>
            <ThemedText variant="headingThree" accessibilityRole="header">
              {t('AgentPayments.ApproveTitle')}
            </ThemedText>
            <ThemedText
              variant="headingTwo"
              accessibilityLabel={t('AgentPayments.UpTo', { amount: spokenMinorUnits(amount, currency) })}
              testID={testIdWithKey(PaymentsIds.amount)}
            >
              {t('AgentPayments.UpTo', { amount: formatMinorUnits(amount, currency) })}
            </ThemedText>
            <View style={box}>
              <SellerRow label={t('AgentPayments.Seller')} seller={sellerOf(paying.target)} />
              <Row label={t('AgentPayments.Card')} value={card} id={PaymentsIds.card} />
              <Row label={t('AgentPayments.Group')} value={paying.groupName} id={PaymentsIds.group} />
            </View>
            <ThemedText variant="caption" style={muted} testID={testIdWithKey(PaymentsIds.sellerSets)}>
              {t('AgentPayments.SellerSets', { community })}
            </ThemedText>
            <ThemedText variant="caption" style={muted} testID={testIdWithKey(PaymentsIds.timeLeft)}>
              {minutes >= 1 ? t('AgentPayments.MinutesLeft', { count: minutes }) : t('AgentPayments.LessThanMinute')}
            </ThemedText>
            {sending ? (
              <View style={{ alignItems: 'center', paddingVertical: 8 }} testID={testIdWithKey(PaymentsIds.sending)}>
                <ActivityIndicator />
              </View>
            ) : null}
            <Button
              title={t('AgentPayments.Approve')}
              buttonType={ButtonType.Primary}
              disabled={sending || left <= 0}
              busy={sending}
              testID={testIdWithKey(PaymentsIds.approve)}
              accessibilityLabel={t('AgentPayments.Approve')}
              onPress={() => void approve(paying)}
            />
            <Button
              title={t('AgentPayments.Decline')}
              buttonType={ButtonType.Secondary}
              disabled={sending}
              testID={testIdWithKey(PaymentsIds.decline)}
              accessibilityLabel={t('AgentPayments.Decline')}
              onPress={() => void decline(paying)}
            />
          </>
        )
      }
      case 'answered': {
        const community = stage.paying ? communityLabelOf(stage.paying.member.communityDid, t) : ''
        // Once the community has settled it, its state takes K6's place, with Done only (B4p, B4n, B4g).
        if (stage.approved && state && isSettledState(state))
          return (
            <>
              <ThemedText
                variant="headingFour"
                accessibilityLiveRegion="polite"
                style={
                  state === 'paid'
                    ? { color: ColorPalette.semantic.success }
                    : state === 'notPaid'
                      ? { color: ColorPalette.semantic.error }
                      : undefined
                }
                testID={testIdWithKey(PaymentsIds.status)}
              >
                {t(STATE_WORDS[state], { community })}
              </ThemedText>
              {doneButton}
            </>
          )
        return (
          <>
            <ThemedText
              variant="headingFour"
              accessibilityLiveRegion="polite"
              style={{ color: stage.ok ? ColorPalette.semantic.success : ColorPalette.semantic.error }}
              testID={testIdWithKey(PaymentsIds.result)}
            >
              {stage.words}
            </ThemedText>
            {stage.approved && stage.paying ? (
              <>
                {state ? (
                  <ThemedText accessibilityLiveRegion="polite" testID={testIdWithKey(PaymentsIds.status)}>
                    {t(STATE_WORDS[state], { community })}
                  </ThemedText>
                ) : null}
                <Button
                  title={t('AgentPayments.CheckPayment')}
                  buttonType={ButtonType.Secondary}
                  testID={testIdWithKey(PaymentsIds.checkStatus)}
                  accessibilityLabel={t('AgentPayments.CheckPayment')}
                  onPress={() => stage.paying && void checkState(stage.paying)}
                />
              </>
            ) : null}
            {addHereButton(stage.addHere)}
            {doneButton}
          </>
        )
      }
    }
  }

  return (
    <SafeAreaView
      style={{ flex: 1 }}
      edges={['bottom', 'left', 'right']}
      testID={testIdWithKey(PaymentsIds.approveScreen)}
    >
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }} keyboardShouldPersistTaps="handled">
        {body()}
      </ScrollView>
    </SafeAreaView>
  )
}

const SellerRow: React.FC<{ label: string; seller: { strong: string; rest: string } }> = ({ label, seller }) => {
  const { ColorPalette } = useTheme()
  const whole = `${seller.strong}${seller.rest}`
  return (
    <View style={{ gap: 2 }} accessible accessibilityLabel={`${label}: ${whole}`}>
      <ThemedText variant="caption" style={{ color: ColorPalette.grayscale.mediumGrey }}>
        {label}
      </ThemedText>
      <ThemedText testID={testIdWithKey(PaymentsIds.seller)}>
        {seller.strong ? <ThemedText variant="bold">{seller.strong}</ThemedText> : null}
        {seller.rest}
      </ThemedText>
    </View>
  )
}

const Row: React.FC<{ label: string; value: string; id: string }> = ({ label, value, id }) => {
  const { ColorPalette } = useTheme()
  return (
    <View style={{ gap: 2 }} accessible accessibilityLabel={`${label}: ${value}`}>
      <ThemedText variant="caption" style={{ color: ColorPalette.grayscale.mediumGrey }}>
        {label}
      </ThemedText>
      <ThemedText testID={testIdWithKey(id)}>{value}</ThemedText>
    </View>
  )
}

export default ApprovePayment
