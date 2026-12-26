/**
 * F2: one agent and what can be done about it. It is refreshed with the list.
 *
 * @module control-room/screens/ControlRoomAgent
 */
import type { StackScreenProps } from '@react-navigation/stack'
import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ScrollView, View } from 'react-native'

import { ThemedText } from '../../../components/texts/ThemedText'
import { MyAgentStackParams, Screens } from '../../../types/navigators'
import { testIdWithKey } from '../../../utils/testable'
import { controlRoom } from '../controller'
import { ageOf, clockTime, phaseKey, wordKey } from '../status'
import { useControlRoomPolling } from '../useControlRoom'

import { AgentActions, Asking, ConfirmAction, WaitingQuestion } from './AgentActions'
import { InvitationLimits, REVOKED } from './InvitationLimits'
import { styles } from './styles'
import { useInvitation } from './useInvitation'

const ControlRoomAgent: React.FC<StackScreenProps<MyAgentStackParams, Screens.ControlRoomAgent>> = ({
  navigation,
  route,
}) => {
  const { t } = useTranslation()
  const { state, enabled } = useControlRoomPolling()
  const agent = state.status?.agents.find((a) => a.id === route.params.agentId)
  const [asking, setAsking] = useState<Asking>()
  const invitation = useInvitation(agent?.agentDid, state.role)
  // An agent that stopped is no longer listed, and a person taken off the roster sees no status: back to the list.
  const stopped = !!state.status && !agent
  const gone = !enabled || state.step === 'notOnRoster' || stopped

  useEffect(() => {
    if (!gone || !navigation.canGoBack()) return
    // Only then does the list read by itself: otherwise the mark would wait for, and hide, the person's next opening.
    if (enabled && stopped) controlRoom.leftByItself()
    navigation.goBack()
  }, [gone, enabled, stopped, navigation])

  if (gone || !agent) return null

  if (asking)
    return (
      <ConfirmAction
        asking={asking}
        agent={agent}
        origin={state.connection?.origin}
        invitation={invitation}
        onDone={() => setAsking(undefined)}
      />
    )

  const age = ageOf(agent.lastPush, Date.now())
  const line = (label: string, value: string) => (
    <View accessible accessibilityLabel={`${label}, ${value}`}>
      <ThemedText style={styles.label}>{label}</ThemedText>
      <ThemedText style={styles.text}>{value}</ThemedText>
    </View>
  )

  return (
    <ScrollView contentContainerStyle={styles.body} testID={testIdWithKey('ControlRoomAgentPage')}>
      {state.unreachable && state.status ? (
        <View style={styles.banner} accessibilityRole="alert">
          <ThemedText style={styles.text}>
            {t('ControlRoom.CantReachSince', { time: clockTime(state.status.at) })}
          </ThemedText>
        </View>
      ) : null}
      <ThemedText style={styles.heading}>{`${agent.stepId} ${agent.stepTitle}`.trim()}</ThemedText>
      <ThemedText style={styles.muted}>{agent.id}</ThemedText>
      <ThemedText style={styles.word}>{t(wordKey(agent.word))}</ThemedText>
      {/* An agent may wait for a person with no question on the board: there is nothing to accept then. */}
      {agent.word === 'Waiting for you' && agent.question && invitation?.problem !== REVOKED ? (
        <WaitingQuestion state={state} question={agent.question} />
      ) : null}
      {line(t('ControlRoom.Doing'), t(phaseKey(agent.phase)))}
      {line(
        t('ControlRoom.WhereLabel'),
        t('ControlRoom.Where', { developer: agent.developer, machine: agent.machine })
      )}
      {age ? line(t('ControlRoom.LastPushLabel'), t(age.key, age.values)) : null}
      {invitation ? <InvitationLimits invitation={invitation} /> : null}
      {invitation?.problem === REVOKED ? null : <AgentActions agent={agent} state={state} onAsk={setAsking} />}
    </ScrollView>
  )
}

export default ControlRoomAgent
