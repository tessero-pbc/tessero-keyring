/**
 * F1, F1e: every running agent of the team, under the last status when the room cannot be reached. What waits for this
 * person comes first and is the heading; then "Yours", then "Team".
 *
 * @module control-room/screens/AgentsList
 */
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, TouchableOpacity, View } from 'react-native'

import Button, { ButtonType } from '../../../components/buttons/Button'
import { ThemedText } from '../../../components/texts/ThemedText'
import { testIdWithKey } from '../../../utils/testable'
import type { ControlRoomAgent, ControlRoomQuestion } from '../client'
import { displayOrigin } from '../code'
import { controlRoom, ControlRoomState } from '../controller'
import { ageOf, clockTime, groupAgents, splitWaiting, wordKey } from '../status'

import { BoardPath, cardPath, openBoard } from './openBoard'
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
  // Which of the two places a press to the board failed in, so that it is said once, there.
  const [notOpened, setNotOpened] = useState<'question' | 'decisions'>()

  const role = state.role ?? state.lastRole
  const open = (from: 'question' | 'decisions', path: BoardPath) =>
    void openBoard(connection?.origin, path).then((opened) => setNotOpened(opened ? undefined : from))

  const card = (agent: ControlRoomAgent) => {
    const step = `${agent.stepId} ${agent.stepTitle}`.trim()
    const age = ageOf(agent.lastPush, Date.now())
    const where = [
      agent.id,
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
        accessibilityLabel={step ? `${step}, ${where}` : where}
        accessibilityValue={{ text: word }}
        testID={testIdWithKey(`ControlRoomAgent-${agent.id}`)}
      >
        <View style={styles.cardTop}>
          <ThemedText style={styles.name}>{step || agent.id}</ThemedText>
          <ThemedText style={styles.word}>{word}</ThemedText>
        </View>
        <ThemedText style={styles.muted}>{where}</ThemedText>
      </Pressable>
    )
  }

  const question = (q: ControlRoomQuestion) => {
    const step = `${q.stepId} ${q.stepTitle}`.trim()
    const age = ageOf(q.since, Date.now())
    const about = [q.planName, q.developer, age && t('ControlRoom.Asked', { age: t(age.key, age.values) })]
      .filter(Boolean)
      .join(' · ')
    return (
      <View
        key={q.ref ?? q.id}
        style={[styles.card, styles.question]}
        testID={testIdWithKey(`ControlRoomOpen-${q.id}`)}
      >
        <ThemedText style={styles.name}>{step}</ThemedText>
        <ThemedText style={styles.muted}>{about}</ThemedText>
        {!q.acceptable ? (
          <ThemedText style={styles.text}>{t('ControlRoom.NothingToAccept')}</ThemedText>
        ) : q.maintainerOnly && role && role !== 'maintainer' ? (
          <ThemedText style={styles.text}>{t('ControlRoom.OnlyMaintainerAccepts')}</ThemedText>
        ) : null}
        <Button
          title={t('ControlRoom.OpenOnBoard')}
          accessibilityLabel={`${t('ControlRoom.OpenOnBoard')}, ${step}`}
          buttonType={ButtonType.Secondary}
          onPress={() => open('question', cardPath(q.ref))}
          testID={testIdWithKey(`ControlRoomOpenOnBoard-${q.id}`)}
        />
      </View>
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

  const split = status && splitWaiting(status, state.lastRole === 'maintainer')
  const groups = split && groupAgents(split.rest)
  const waiting = split?.waiting ?? []
  const team = status && connection ? (status.teamName ?? displayOrigin(connection.origin)) : undefined

  return (
    <ScrollView
      contentContainerStyle={[styles.body, styles.fill]}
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
      {waiting.length ? (
        <View>
          <ThemedText style={styles.heading} accessibilityRole="header">
            {waiting.length === 1 ? t('ControlRoom.OneWaits') : t('ControlRoom.SomeWait', { n: waiting.length })}
          </ThemedText>
          {team ? <ThemedText style={styles.muted}>{team}</ThemedText> : null}
        </View>
      ) : team ? (
        <ThemedText style={styles.heading}>{team}</ThemedText>
      ) : null}
      {!status && !unreachable ? <ActivityIndicator testID={testIdWithKey('ControlRoomLoading')} /> : null}
      {status && !status.agents.length ? (
        <ThemedText style={styles.text}>{t('ControlRoom.NoAgents')}</ThemedText>
      ) : null}
      {waiting.map(card)}
      {/* A question ends its agent's run, so these have no card above. */}
      {status?.questions.length ? (
        <>
          <ThemedText style={styles.label} accessibilityRole="header">
            {t('ControlRoom.Questions')}
          </ThemedText>
          {notOpened === 'question' ? (
            <ThemedText style={styles.text}>{t('ControlRoom.CantOpenBoard')}</ThemedText>
          ) : null}
          {status.questions.map(question)}
        </>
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
          {notOpened === 'decisions' ? (
            <ThemedText style={styles.text}>{t('ControlRoom.CantOpenBoard')}</ThemedText>
          ) : null}
          <Button
            title={t('ControlRoom.OpenOnBoard')}
            accessibilityLabel={t('ControlRoom.OpenOnBoard')}
            buttonType={ButtonType.Secondary}
            onPress={() => open('decisions', '/queue')}
            testID={testIdWithKey('ControlRoomDecisionsOnBoard')}
          />
        </View>
      ) : null}
      {/* At the foot, out of the way of the agents. Only a maintainer invites (§6.3). */}
      <View style={styles.foot}>
        {status && state.role === 'maintainer' ? (
          <View style={styles.footAction}>
            <Button
              title={t('ControlRoom.Invite.Title')}
              accessibilityLabel={t('ControlRoom.Invite.Title')}
              buttonType={ButtonType.Tertiary}
              onPress={onInvite}
              testID={testIdWithKey('ControlRoomInviteRow')}
            />
          </View>
        ) : null}
        <View style={styles.footAction}>
          <Button
            title={t('ControlRoom.Disconnect')}
            accessibilityLabel={t('ControlRoom.Disconnect')}
            buttonType={ButtonType.Tertiary}
            onPress={onDisconnect}
            testID={testIdWithKey('ControlRoomDisconnect')}
          />
        </View>
      </View>
    </ScrollView>
  )
}

export default AgentsList
