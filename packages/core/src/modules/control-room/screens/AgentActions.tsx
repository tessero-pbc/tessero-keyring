/**
 * What a person can do about one agent (J1 to J5): Pause and Resume are signed here; Revoke and Accept assumption are
 * high-risk and open the board.
 *
 * @module control-room/screens/AgentActions
 */
import { useAgent } from '@bifold/react-hooks'
import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ActivityIndicator, Pressable, View } from 'react-native'

import Button, { ButtonType } from '../../../components/buttons/Button'
import { ThemedText } from '../../../components/texts/ThemedText'
import { testIdWithKey } from '../../../utils/testable'
import { HCP_GRANTS_REVOKE } from '../../connected-agents/hcp/types'
import { callHcp } from '../../connected-agents/hcp/vtaPort'
import type { ControlRoomAgent } from '../client'
import { CONTROL_ROOM_TYPE_AUTHORITY } from '../constants'
import { canPauseAgain, controlRoom, ControlRoomState, PAUSE_AGAIN_MS, RequestNotice } from '../controller'
import type { KeptInvitation } from '../invite/api'
import { controlRoomVtaPort } from '../invite/ports'
import type { AgentAction } from '../requests'
import { ageOf } from '../status'

import { cardPath, openBoard } from './openBoard'
import { styles } from './styles'

export type Asking = AgentAction | 'revoke'

/** The app's words for the service's refusal codes. Its own text is never shown. */
const REFUSALS: Record<string, string> = {
  permissionDenied: 'ControlRoom.RefusedNotAllowed',
  idConflict: 'ControlRoom.RefusedUsed',
  proofInvalid: 'ControlRoom.RefusedNotVerified',
}

export const actionButton = (title: string, onPress: () => void, id: string, type = ButtonType.Primary) => (
  <Button title={title} accessibilityLabel={title} buttonType={type} onPress={onPress} testID={testIdWithKey(id)} />
)

const stepOf = (agent: ControlRoomAgent) => `${agent.stepId} ${agent.stepTitle}`.trim()

interface ConfirmProps {
  asking: Asking
  agent: ControlRoomAgent
  origin?: string
  /** Of an invited agent: revoking it also ends its permission at the person's VTA. */
  invitation?: KeptInvitation
  onDone: () => void
}

/** The sheet before an action: what the person reads here is what is then signed. */
export const ConfirmAction: React.FC<ConfirmProps> = ({ asking, agent, origin, invitation, onDone }) => {
  const { t } = useTranslation()
  const { agent: wallet } = useAgent()
  const [notOpened, setNotOpened] = useState(false)
  const [permission, setPermission] = useState<'ending' | 'ended' | 'notEnded' | 'notConfirmed'>()
  const step = stepOf(agent)
  const keys = {
    pause: { ask: 'ControlRoom.PauseAsk', will: 'ControlRoom.PauseWill', go: 'ControlRoom.Pause' },
    resume: { ask: 'ControlRoom.ResumeAsk', will: 'ControlRoom.ResumeWill', go: 'ControlRoom.Resume' },
    revoke: {
      ask: 'ControlRoom.RevokeAsk',
      // An invited agent's step is freed. With no invitation read, it may still be one: the words cover both.
      will: invitation ? 'ControlRoom.RevokeWillInvited' : 'ControlRoom.RevokeWill',
      go: 'ControlRoom.OpenOnBoard',
    },
  }[asking]

  // The grant this phone approved, still standing at the person's VTA.
  const grant = invitation?.hcp && invitation.hcp.state !== 'ended' && invitation.hcp.grantId ? invitation.hcp : null

  /** At once, ahead of the board's own Revoke (§3.16 step 5). False when the person did not pass the check. */
  const endPermission = async (): Promise<boolean> => {
    if (!grant || !wallet || permission === 'ended' || permission === 'notEnded') return true
    setPermission('ending')
    const owner = await controlRoom.ownerCheck(t('ControlRoom.Invite.RevokePrompt', { agent: agent.id }))
    if (!owner.ok) {
      setPermission('notConfirmed')
      return false
    }
    const outcome = await callHcp(controlRoomVtaPort(wallet, grant.vta), HCP_GRANTS_REVOKE, { grantId: grant.grantId })
    setPermission(outcome.ok ? 'ended' : 'notEnded')
    return true
  }

  const go = async () => {
    if (asking === 'revoke') {
      if (permission === 'ending' || !(await endPermission())) return
      // With a grant to end, the sheet stays to say what became of it.
      if (!(await openBoard(origin, '/agents'))) return setNotOpened(true)
      return grant ? undefined : onDone()
    }
    onDone()
    void controlRoom.request(
      asking,
      agent.id,
      // The step's id only: a title may be an agent's words, and the OS shows this as the app's.
      t('ControlRoom.ResumePrompt', { agent: agent.id, step: agent.stepId }),
      t('ControlRoom.SignInPrompt')
    )
  }

  return (
    <View style={styles.body} testID={testIdWithKey('ControlRoomConfirmAction')}>
      <ThemedText style={styles.heading}>{t(keys.ask, { agent: agent.id })}</ThemedText>
      <ThemedText style={styles.text}>{step}</ThemedText>
      <ThemedText style={styles.muted}>
        {t('ControlRoom.Where', { developer: agent.developer, machine: agent.machine })}
      </ThemedText>
      <ThemedText style={styles.text}>{t(keys.will)}</ThemedText>
      {asking === 'revoke' ? (
        <>
          {invitation ? <ThemedText style={styles.text}>{t('ControlRoom.Invite.PermissionEnds')}</ThemedText> : null}
          <ThemedText style={styles.muted}>{t('ControlRoom.DoneOnBoard')}</ThemedText>
        </>
      ) : null}
      {permission && permission !== 'ending' ? (
        <ThemedText style={styles.text} accessibilityRole="alert">
          {t(PERMISSION_WORDS[permission])}
        </ThemedText>
      ) : null}
      {notOpened ? (
        <ThemedText style={styles.text} accessibilityRole="alert">
          {t('ControlRoom.CantOpenBoard')}
        </ThemedText>
      ) : null}
      {actionButton(t(keys.go), go, 'ControlRoomActionConfirm')}
      {actionButton(t('ControlRoom.Cancel'), onDone, 'ControlRoomActionCancel', ButtonType.Secondary)}
    </View>
  )
}

const PERMISSION_WORDS = {
  ended: 'ControlRoom.Invite.PermissionRevoked',
  notEnded: 'ControlRoom.Invite.PermissionNotRevoked',
  notConfirmed: 'ControlRoom.NotConfirmed',
}

/** What a waiting agent waits for. The question is read, and accepted, on the board (J4). */
export const WaitingQuestion: React.FC<{ state: ControlRoomState; question: string }> = ({ state, question }) => {
  const { t } = useTranslation()
  const [notOpened, setNotOpened] = useState(false)
  // While the role is being read again, the last one; until one is known, nothing is said of who may accept.
  const role = state.role ?? state.lastRole

  return (
    <View style={[styles.card, styles.question]} testID={testIdWithKey('ControlRoomQuestion')}>
      <ThemedText style={styles.word}>{t('ControlRoom.AcceptAssumption')}</ThemedText>
      {/* A maintainer's only for now, on a developer's own agent too (§3.5). */}
      {role ? (
        <ThemedText style={styles.text}>
          {role === 'maintainer' ? t('ControlRoom.QuestionOnBoard') : t('ControlRoom.OnlyMaintainerAccepts')}
        </ThemedText>
      ) : null}
      {notOpened ? <ThemedText style={styles.text}>{t('ControlRoom.CantOpenBoard')}</ThemedText> : null}
      {actionButton(
        t('ControlRoom.OpenOnBoard'),
        () => void openBoard(state.connection?.origin, cardPath(question)).then((opened) => setNotOpened(!opened)),
        'ControlRoomAcceptOnBoard',
        // Filled only for who can accept there.
        role === 'maintainer' ? ButtonType.Primary : ButtonType.Secondary
      )}
    </View>
  )
}

interface Props {
  agent: ControlRoomAgent
  state: ControlRoomState
  onAsk: (asking: Asking) => void
}

export const AgentActions: React.FC<Props> = ({ agent, state, onAsk }) => {
  const { t } = useTranslation()
  const request = state.requests?.[agent.id]
  const mine = !!state.status?.viewer && agent.developer === state.status.viewer
  const maintainer = state.role === 'maintainer'
  const paused = agent.word === 'Paused'
  // While the agent's question waits for a maintainer, "Open on the board" above is their one filled button.
  const quiet =
    (state.role ?? state.lastRole) === 'maintainer' && agent.word === 'Waiting for you' && agent.question
      ? ButtonType.Secondary
      : ButtonType.Primary
  // Resume is offered only where the service says it can start the agent again (never a hand-started one), so that no
  // step-up is asked for nothing. Never for an agent stopped by a usage limit.
  const resumable = agent.resumable === true && agent.phase !== 'limited'

  const notice = (why: RequestNotice, action: AgentAction) => {
    switch (why.kind) {
      case 'cancelled':
        return t('ControlRoom.Cancelled')
      case 'notConfirmed':
        return t('ControlRoom.NotConfirmed')
      case 'noEffect':
        return t(action === 'pause' ? 'ControlRoom.CantPause' : 'ControlRoom.CantResume')
      case 'handStarted':
        return t('ControlRoom.HandStartedCannot')
      case 'noAnswer':
        return t(action === 'pause' ? 'ControlRoom.NoAnswerPause' : 'ControlRoom.NoAnswerResume')
      case 'ranOut':
        return t(action === 'pause' ? 'ControlRoom.RanOutPause' : 'ControlRoom.RanOutResume')
      case 'notShown':
        return t('ControlRoom.NotShownYet')
      case 'noDeviceLock':
        return t('ControlRoom.NoDeviceLock')
      case 'notSigned':
        return t('ControlRoom.NotSigned')
      case 'unreachable':
        return t('ControlRoom.CantReach')
      case 'expired':
        return t('ControlRoom.Expired')
      case 'refused':
        return t(REFUSALS[why.code] ?? 'ControlRoom.Refused')
      case 'clockWrong':
        return t('ControlRoom.ClockWrong')
      case 'already': {
        const age = ageOf(why.at, Date.now())
        const done = t(action === 'pause' ? 'ControlRoom.Pause' : 'ControlRoom.Resume')
        if (!why.by) return t('ControlRoom.AlreadyDone', { action: done })
        return age
          ? t('ControlRoom.AlreadyDoneByAt', { person: why.by, age: t(age.key, age.values), action: done })
          : t('ControlRoom.AlreadyDoneBy', { person: why.by, action: done })
      }
    }
  }

  const progress = () => {
    if (!request || request.stage === 'failed') return null
    if (request.stage !== 'received') return <ActivityIndicator testID={testIdWithKey('ControlRoomSending')} />
    const { action, result } = request
    const lines = !result
      ? ['ControlRoom.AwaitingRunner', 'ControlRoom.HandStarted']
      : action === 'pause' && result.state === 'pausing'
        ? ['ControlRoom.Pausing']
        : ['ControlRoom.RunnerAnswered']
    return (
      <View style={styles.card} accessibilityRole="alert" testID={testIdWithKey('ControlRoomReceived')}>
        <ThemedText style={styles.word}>{t(result ? 'ControlRoom.Received' : 'ControlRoom.Sent')}</ThemedText>
        {lines.map((key) => (
          <ThemedText key={key} style={styles.text}>
            {t(key)}
          </ThemedText>
        ))}
      </View>
    )
  }

  // Looks again once a pause nobody has answered may be sent once more.
  const [, setTick] = useState(0)
  const unheardSince = request?.stage === 'received' && !request.result ? request.sentAt : undefined
  useEffect(() => {
    if (unheardSince === undefined) return
    const wait = unheardSince + PAUSE_AGAIN_MS - controlRoom.now()
    if (wait <= 0) return
    const timer = setTimeout(() => setTick((n) => n + 1), wait)
    return () => clearTimeout(timer)
  }, [unheardSince])

  const idle = !request || request.stage === 'failed'
  const signs = idle && !!CONTROL_ROOM_TYPE_AUTHORITY
  const pauses = !!CONTROL_ROOM_TYPE_AUTHORITY && (idle || canPauseAgain(request, controlRoom.now()))

  return (
    <>
      {request?.stage === 'failed' && request.notice ? (
        <Pressable
          style={styles.banner}
          onPress={() => controlRoom.dismissRequest(agent.id)}
          accessibilityRole="alert"
          testID={testIdWithKey('ControlRoomRequestNotice')}
        >
          <ThemedText style={styles.text}>{notice(request.notice, request.action)}</ThemedText>
          {request.notice.kind === 'unreachable' && request.notice.maybeSent ? (
            <ThemedText style={styles.text}>{t('ControlRoom.MayHaveArrived')}</ThemedText>
          ) : null}
        </Pressable>
      ) : null}
      {progress()}
      {pauses && !paused ? actionButton(t('ControlRoom.Pause'), () => onAsk('pause'), 'ControlRoomPause', quiet) : null}
      {/* A developer resumes their own agents only. */}
      {signs && paused && resumable && (maintainer || mine)
        ? actionButton(t('ControlRoom.Resume'), () => onAsk('resume'), 'ControlRoomResume')
        : null}
      {/* Always there for a maintainer: it only opens the board, whatever else is under way. */}
      {maintainer
        ? actionButton(t('ControlRoom.Revoke'), () => onAsk('revoke'), 'ControlRoomRevoke', ButtonType.Critical)
        : null}
    </>
  )
}
