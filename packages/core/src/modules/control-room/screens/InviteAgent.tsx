/**
 * Flow E on the phone (plan §6.3, E1 to E2x): the agent's code, the limits, the wait for the consent request, Approve.
 * For maintainers, entered from the last row of the agents list. The passkey confirmation is the board's.
 *
 * @module control-room/screens/InviteAgent
 */
import { useAgent } from '@bifold/react-hooks'
import Clipboard from '@react-native-clipboard/clipboard'
import type { StackScreenProps } from '@react-navigation/stack'
import React, { useEffect, useState, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { ActivityIndicator, Pressable, ScrollView, Switch, View } from 'react-native'

import Button, { ButtonType } from '../../../components/buttons/Button'
import { ThemedText } from '../../../components/texts/ThemedText'
import { AgentScanCamera } from '../../../screens/agents/ConnectAgentScreen'
import { MyAgentStackParams, Screens } from '../../../types/navigators'
import { testIdWithKey } from '../../../utils/testable'
import { controlRoom } from '../controller'
import { InviteFlow, InviteNotice, InviteState, untilChoices } from '../invite/flow'
import { invitePorts } from '../invite/ports'
import { useControlRoomEnabled, useControlRoomState } from '../useControlRoom'

import { dayOf, endOf, shortId } from './inviteWords'
import { openBoard } from './openBoard'
import { styles } from './styles'

const NOTICES: Record<InviteNotice, string> = {
  cancelled: 'ControlRoom.Cancelled',
  notConfirmed: 'ControlRoom.NotConfirmed',
  noDeviceLock: 'ControlRoom.NoDeviceLock',
  notSigned: 'ControlRoom.NotSigned',
  unreachable: 'ControlRoom.CantReach',
  noSteps: 'ControlRoom.Invite.ChooseSteps',
  tooMany: 'ControlRoom.Invite.TooManySteps',
}

/** The service's codes for why it took no invitation. Its own words are never shown. */
const REFUSALS: Record<string, string> = {
  wrongService: 'ControlRoom.Invite.Refusal.WrongService',
  notMaintainer: 'ControlRoom.Invite.Refusal.NotMaintainer',
  notInPlan: 'ControlRoom.Invite.Refusal.NotInPlan',
  keysUsed: 'ControlRoom.Invite.Refusal.KeysUsed',
  identityUsed: 'ControlRoom.Invite.Refusal.IdentityUsed',
  revoked: 'ControlRoom.Invite.Refusal.Revoked',
}

/** The name is only the service's word for the plan: the id is what is signed. */
const planLabel = ({ planId, planName }: { planId: string; planName: string }) =>
  planName === planId ? planId : `${planName} (${planId})`

const InviteAgent: React.FC<StackScreenProps<MyAgentStackParams, Screens.ControlRoomInvite>> = ({ navigation }) => {
  const { t, i18n } = useTranslation()
  const { agent } = useAgent()
  const enabled = useControlRoomEnabled()
  const room = useControlRoomState()
  const [flow] = useState(
    () => agent && new InviteFlow(invitePorts(agent, t('ControlRoom.SignInPrompt') as string), controlRoom.now)
  )
  const state: InviteState = useSyncExternalStore(
    flow?.subscribe ?? (() => () => undefined),
    flow?.getState ?? (() => START)
  )
  const [scanning, setScanning] = useState(false)
  const [notOpened, setNotOpened] = useState(false)
  // Only a maintainer invites; the service decides whatever is shown.
  const gone = !enabled || !flow || (room.loaded && room.role !== 'maintainer')

  useEffect(() => () => flow?.dispose(), [flow])

  useEffect(() => {
    if (!gone || !navigation.canGoBack()) return
    // Nobody asked for the list's next read. With the switch off there is none.
    if (enabled) controlRoom.leftByItself()
    navigation.goBack()
  }, [gone, enabled, navigation])

  useEffect(() => {
    if (state.step !== 'declined') return
    controlRoom.say('declined')
    navigation.goBack()
  }, [state.step, navigation])

  const approving = state.step === 'approve' || state.step === 'approving'
  useEffect(() => {
    navigation.setOptions?.({ title: t(approving ? 'ControlRoom.Invite.ApproveTitle' : 'ControlRoom.Invite.Title') })
  }, [approving, navigation, t])

  if (gone || !flow || state.step === 'declined') return null

  const button = (title: string, onPress: () => void, id: string, type = ButtonType.Primary) => (
    <Button title={title} accessibilityLabel={title} buttonType={type} onPress={onPress} testID={testIdWithKey(id)} />
  )
  const page = (id: string, children: React.ReactNode) => (
    <ScrollView style={styles.screen} contentContainerStyle={styles.body} testID={testIdWithKey(id)}>
      {children}
    </ScrollView>
  )
  const text = (value: string, style = styles.text) => <ThemedText style={style}>{value}</ThemedText>
  const problem = (lines: string[]) => (
    <View style={styles.banner} accessibilityRole="alert">
      {lines.map((line, i) => (
        <ThemedText key={line} style={i ? styles.text : styles.heading}>
          {line}
        </ThemedText>
      ))}
    </View>
  )
  const scanAgain = (id = 'ControlRoomInviteScanAgain') =>
    button(
      t('ControlRoom.ScanAgain'),
      () => {
        flow.restart()
        setScanning(true)
      },
      id
    )
  const cancel = () =>
    button(t('ControlRoom.Cancel'), () => navigation.goBack(), 'ControlRoomInviteCancel', ButtonType.Secondary)
  const choice = (key: string, label: string, selected: boolean, onPress: () => void, role: 'radio' | 'checkbox') => (
    <Pressable
      key={key}
      style={[styles.card, selected && styles.chosen]}
      onPress={onPress}
      accessibilityRole={role}
      accessibilityState={role === 'radio' ? { selected } : { checked: selected }}
      accessibilityLabel={label}
      testID={testIdWithKey(key)}
    >
      <ThemedText style={styles.text}>{`${selected ? '✓ ' : ''}${label}`}</ThemedText>
    </Pressable>
  )

  switch (state.step) {
    case 'start':
      return page(
        'ControlRoomInviteStart',
        <>
          {text(t('ControlRoom.Invite.ScanTheCode'))}
          {scanning ? (
            <View style={styles.camera}>
              <AgentScanCamera
                onLink={(code: string) => {
                  setScanning(false)
                  void flow.readCode(code)
                }}
              />
            </View>
          ) : (
            button(t('ControlRoom.ScanCode'), () => setScanning(true), 'ControlRoomInviteScan')
          )}
          {button(
            t('ControlRoom.PasteCode'),
            () => void Clipboard.getString().then((code) => flow.readCode(code)),
            'ControlRoomInvitePaste',
            ButtonType.Secondary
          )}
        </>
      )
    case 'reading':
      return page('ControlRoomInviteReading', <ActivityIndicator />)
    case 'badCode':
      return page(
        'ControlRoomInviteBadCode',
        <>
          {problem([t('ControlRoom.Invite.BadCode')])}
          {scanAgain()}
        </>
      )
    case 'expired':
      return page(
        'ControlRoomInviteExpired',
        <>
          {problem([t('ControlRoom.Invite.Expired'), t('ControlRoom.Invite.AskForNewCode')])}
          {scanAgain()}
        </>
      )
    case 'noPlans':
      return page(
        'ControlRoomInviteNoPlans',
        <>
          {text(t('ControlRoom.Invite.NoPlans'))}
          {cancel()}
        </>
      )
    case 'form': {
      const { form, notice } = state
      const plan = form.plans.find((p) => p.id === form.planId)!
      const heading = (value: string) => (
        <ThemedText style={styles.label} accessibilityRole="header">
          {value}
        </ThemedText>
      )
      const stepState = (value: string) =>
        value === 'Ready'
          ? t('ControlRoom.Invite.Ready')
          : value.startsWith('Blocked')
            ? t('ControlRoom.Invite.Blocked')
            : value
      return page(
        'ControlRoomInviteForm',
        <>
          {heading(t('ControlRoom.Invite.Plan'))}
          {form.plans.map((p) =>
            choice(
              `ControlRoomInvitePlan-${p.id}`,
              planLabel({ planId: p.id, planName: p.name }),
              p.id === form.planId,
              () => flow.choosePlan(p.id),
              'radio'
            )
          )}
          {heading(t('ControlRoom.Invite.Steps'))}
          {plan.steps.map((s) =>
            choice(
              `ControlRoomInviteStep-${s.step}`,
              `${s.step} ${s.title} · ${stepState(s.state)}`,
              form.steps.includes(s.step),
              () => flow.toggleStep(s.step),
              'checkbox'
            )
          )}
          <View style={[styles.card, styles.cardTop]}>
            <ThemedText style={styles.name}>{t('ControlRoom.Invite.MayMergeSwitch')}</ThemedText>
            <Switch
              value={form.merge}
              onValueChange={(value) => flow.setMerge(value)}
              accessibilityLabel={t('ControlRoom.Invite.MayMergeSwitch')}
              testID={testIdWithKey('ControlRoomInviteMerge')}
            />
          </View>
          {text(
            form.merge
              ? t('ControlRoom.Invite.MergeOn', { branch: `feat/${plan.id}` })
              : t('ControlRoom.Invite.MergeOff'),
            styles.muted
          )}
          {heading(t('ControlRoom.Invite.UntilLabel'))}
          {[...new Set([...untilChoices(Date.now()), form.until])]
            .sort((a, b) => a - b)
            .map((at, i) =>
              choice(
                `ControlRoomInviteUntil-${i}`,
                endOf(at, i18n?.language),
                at === form.until,
                () => flow.setUntil(at),
                'radio'
              )
            )}
          {notice ? (
            <View style={styles.banner} accessibilityRole="alert">
              {text(t(NOTICES[notice]))}
            </View>
          ) : null}
          {button(
            t('ControlRoom.Invite.Continue'),
            () => void flow.submit(t('ControlRoom.Invite.SignPrompt')),
            'ControlRoomInviteContinue'
          )}
        </>
      )
    }
    case 'signing':
    case 'waiting':
      return page(
        'ControlRoomInviteWaiting',
        <>
          <ActivityIndicator />
          {text(t('ControlRoom.Invite.Waiting'), styles.heading)}
          {text(t('ControlRoom.Invite.KeepOpen'))}
          {cancel()}
        </>
      )
    case 'notArrived':
      return page(
        'ControlRoomInviteNotArrived',
        <>
          {problem([t('ControlRoom.Invite.NotArrived'), t('ControlRoom.Invite.CheckMachine')])}
          {button(t('ControlRoom.TryAgain'), () => void flow.retry(), 'ControlRoomInviteTryAgain')}
          {cancel()}
        </>
      )
    case 'approve':
    case 'approving': {
      const { summary } = state
      return page(
        'ControlRoomInviteApprove',
        <>
          {text(
            t('ControlRoom.Invite.LetWork', { agent: shortId(summary.agent), plan: planLabel(summary) }),
            styles.heading
          )}
          {text(t('ControlRoom.Invite.MayBuild', { steps: summary.steps }))}
          {text(
            summary.merge
              ? t('ControlRoom.Invite.MayMerge', { branch: `feat/${summary.planId}` })
              : t('ControlRoom.Invite.MayNotMerge')
          )}
          {text(t('ControlRoom.Invite.Until', { date: endOf(summary.until, i18n?.language) }))}
          {text(t('ControlRoom.Invite.RunsOn', { developer: summary.developer.name, runner: shortId(summary.runner) }))}
          {text(t('ControlRoom.Invite.CommitsAs', { name: summary.developer.name, email: summary.developer.email }))}
          {text(t('ControlRoom.Invite.CanRevoke'), styles.muted)}
          {state.step === 'approve' && !state.hcp ? text(t('ControlRoom.Invite.WithoutHcp'), styles.muted) : null}
          {state.step === 'approve' && state.notice ? (
            <View style={styles.banner} accessibilityRole="alert">
              {text(t(NOTICES[state.notice]))}
            </View>
          ) : null}
          {state.step === 'approving' ? (
            <ActivityIndicator testID={testIdWithKey('ControlRoomInviteApproving')} />
          ) : (
            <>
              {button(t('ControlRoom.Invite.Approve'), () => void flow.approve(), 'ControlRoomInviteApproveButton')}
              {button(
                t('ControlRoom.Invite.Decline'),
                () => void flow.decline(),
                'ControlRoomInviteDecline',
                ButtonType.Secondary
              )}
            </>
          )}
        </>
      )
    }
    case 'done':
      return page(
        'ControlRoomInviteDone',
        <>
          {text(t('ControlRoom.Invite.Approved'), styles.heading)}
          {state.kept === 'temporary'
            ? text(t('ControlRoom.Invite.NotKept', { date: dayOf(state.until, i18n?.language, true) }))
            : null}
          {state.kept === 'withoutHcp' ? text(t('ControlRoom.Invite.WithoutHcp')) : null}
          {text(t('ControlRoom.Invite.ConfirmOnBoard'))}
          {notOpened ? text(t('ControlRoom.CantOpenBoard')) : null}
          {button(
            t('ControlRoom.OpenOnBoard'),
            () => void openBoard(room.connection?.origin, '/agents').then((opened) => setNotOpened(!opened)),
            'ControlRoomInviteOpenBoard'
          )}
          {button(
            t('ControlRoom.Invite.Done'),
            () => navigation.goBack(),
            'ControlRoomInviteDoneButton',
            ButtonType.Secondary
          )}
        </>
      )
    case 'failed': {
      const words = {
        refused: REFUSALS[state.detail ?? ''] ?? 'ControlRoom.Refused',
        grantEnded: 'ControlRoom.Invite.GrantEnded',
        askedTooMuch: 'ControlRoom.Invite.AskedTooMuch',
        notApproved: 'ControlRoom.Invite.NotApproved',
        unreachable: 'ControlRoom.CantReach',
      }[state.why]
      return page(
        'ControlRoomInviteFailed',
        <>
          {problem([t(words)])}
          {scanAgain()}
          {cancel()}
        </>
      )
    }
  }
}

const START: InviteState = { step: 'start' }

export default InviteAgent
