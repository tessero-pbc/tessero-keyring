/**
 * F1, F1e: every running agent of the team, "Yours" first, under the last status when the room cannot be reached.
 *
 * @module control-room/screens/AgentsList
 */
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, TouchableOpacity, View } from 'react-native'

import Button, { ButtonType } from '../../../components/buttons/Button'
import { ThemedText } from '../../../components/texts/ThemedText'
import { testIdWithKey } from '../../../utils/testable'
import type { ControlRoomAgent } from '../client'
import { displayOrigin } from '../code'
import { controlRoom, ControlRoomState } from '../controller'
import { ageOf, clockTime, groupAgents, wordKey } from '../status'

import { openBoard } from './openBoard'
import { styles } from './styles'

interface Props {
  state: ControlRoomState
  onRefresh: () => void
  onDisconnect: () => void
  onOpen: (agent: ControlRoomAgent) => void
  onInvite: () => void
}

const AgentsList: React.FC<Props> = ({ state, onRefresh, onDisconnect, onOpen, onInvite }) => {
  const { t } = useTranslation()
  const { status, unreachable, refreshing, connection } = state
  const [notOpened, setNotOpened] = useState(false)

  const card = (agent: ControlRoomAgent) => {
    const step = `${agent.stepId} ${agent.stepTitle}`.trim()
    const age = ageOf(agent.lastPush, Date.now())
    const where = [
      t('ControlRoom.Where', { developer: agent.developer, machine: agent.machine }),
      age && t('ControlRoom.LastPush', { age: t(age.key, age.values) }),
    ]
      .filter(Boolean)
      .join(' · ')
    const word = t(wordKey(agent.word)) as string
    return (
      <Pressable
        key={agent.id}
        style={styles.card}
        onPress={() => onOpen(agent)}
        accessibilityRole="button"
        accessibilityLabel={`${agent.id}, ${step}, ${where}`}
        accessibilityValue={{ text: word }}
        testID={testIdWithKey(`ControlRoomAgent-${agent.id}`)}
      >
        <View style={styles.cardTop}>
          <ThemedText style={styles.name}>{agent.id}</ThemedText>
          <ThemedText style={styles.word}>{word}</ThemedText>
        </View>
        <ThemedText style={styles.text}>{step}</ThemedText>
        <ThemedText style={styles.muted}>{where}</ThemedText>
      </Pressable>
    )
  }

  const group = (title: string, agents: ControlRoomAgent[]) =>
    agents.length ? (
      <>
        <ThemedText style={styles.label} accessibilityRole="header">
          {title}
        </ThemedText>
        {agents.map(card)}
      </>
    ) : null

  const groups = status && groupAgents(status)

  return (
    <ScrollView
      contentContainerStyle={styles.body}
      refreshControl={<RefreshControl refreshing={false} onRefresh={onRefresh} />}
      testID={testIdWithKey('ControlRoomAgents')}
    >
      {unreachable ? (
        <View style={styles.banner} accessibilityRole="alert" testID={testIdWithKey('ControlRoomUnreachable')}>
          <ThemedText style={styles.text}>
            {status ? t('ControlRoom.CantReachSince', { time: clockTime(status.at) }) : t('ControlRoom.CantReach')}
          </ThemedText>
          <TouchableOpacity
            style={styles.bannerAction}
            onPress={onRefresh}
            disabled={refreshing}
            accessibilityRole="button"
            accessibilityLabel={t('ControlRoom.TryAgain')}
            testID={testIdWithKey('ControlRoomTryAgain')}
          >
            {refreshing ? (
              <ActivityIndicator testID={testIdWithKey('ControlRoomTryingAgain')} />
            ) : (
              <ThemedText style={styles.word}>{t('ControlRoom.TryAgain')}</ThemedText>
            )}
          </TouchableOpacity>
        </View>
      ) : null}
      {state.listNotice === 'declined' ? (
        <Pressable
          style={styles.banner}
          onPress={() => controlRoom.say(undefined)}
          accessibilityRole="alert"
          testID={testIdWithKey('ControlRoomDeclined')}
        >
          <ThemedText style={styles.text}>{t('ControlRoom.Invite.Declined')}</ThemedText>
        </Pressable>
      ) : null}
      {status && connection ? (
        <ThemedText style={styles.heading}>{status.teamName ?? displayOrigin(connection.origin)}</ThemedText>
      ) : null}
      {!status && !unreachable ? <ActivityIndicator testID={testIdWithKey('ControlRoomLoading')} /> : null}
      {status && !status.agents.length ? (
        <ThemedText style={styles.text}>{t('ControlRoom.NoAgents')}</ThemedText>
      ) : null}
      {groups ? (
        <>
          {group(t('ControlRoom.Yours'), groups.yours)}
          {group(t('ControlRoom.Team'), groups.team)}
        </>
      ) : null}
      {/* Only a maintainer accepts a decision batch. The service lists none to the phone, so there is no count. */}
      {status && state.role === 'maintainer' ? (
        <View style={styles.card} testID={testIdWithKey('ControlRoomDecisions')}>
          <ThemedText style={styles.word}>{t('ControlRoom.AcceptDecisions')}</ThemedText>
          <ThemedText style={styles.text}>{t('ControlRoom.DecisionsOnBoard')}</ThemedText>
          {notOpened ? <ThemedText style={styles.text}>{t('ControlRoom.CantOpenBoard')}</ThemedText> : null}
          <Button
            title={t('ControlRoom.OpenOnBoard')}
            accessibilityLabel={t('ControlRoom.OpenOnBoard')}
            buttonType={ButtonType.Secondary}
            onPress={() => void openBoard(connection?.origin, '/queue').then((opened) => setNotOpened(!opened))}
            testID={testIdWithKey('ControlRoomDecisionsOnBoard')}
          />
        </View>
      ) : null}
      {/* The last row of the list, for maintainers (§6.3). */}
      {status && state.role === 'maintainer' ? (
        <Pressable
          style={styles.card}
          onPress={onInvite}
          accessibilityRole="button"
          accessibilityLabel={t('ControlRoom.Invite.Title')}
          testID={testIdWithKey('ControlRoomInviteRow')}
        >
          <ThemedText style={styles.name}>{t('ControlRoom.Invite.Title')}</ThemedText>
        </Pressable>
      ) : null}
      <Button
        title={t('ControlRoom.Disconnect')}
        accessibilityLabel={t('ControlRoom.Disconnect')}
        buttonType={ButtonType.Secondary}
        onPress={onDisconnect}
        testID={testIdWithKey('ControlRoomDisconnect')}
      />
    </ScrollView>
  )
}

export default AgentsList
