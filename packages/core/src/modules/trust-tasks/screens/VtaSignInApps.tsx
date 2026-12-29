/**
 * Sign-in apps: the apps the person added from their sign-in codes (signInApps), each with when it was added, the
 * identity made for it, and Remove. Communities are not listed: their record is the membership. Removing makes the
 * app's next code ask again; it does not end a session or tell the app (RemoveSignInAppSheet says so).
 *
 * No "last used": the vault's `lastUsedAt` is set by release and proxy-login, never by a wallet sign-in.
 *
 * @module trust-tasks/screens/VtaSignInApps
 */
import { useFocusEffect } from '@react-navigation/native'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AccessibilityInfo, ActivityIndicator, Platform, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useAgent } from '@bifold/react-hooks'

import Button, { ButtonType } from '../../../components/buttons/Button'
import { ThemedText } from '../../../components/texts/ThemedText'
import { useTheme } from '../../../contexts/theme'
import { absoluteDate, appDateWords } from '../../../utils/localDay'
import { testIdWithKey } from '../../../utils/testable'
import { listSignInApps, removeSignInApp, type SignInApp, type SignInAppList } from '../module/signInApps'

import { useRoomAboveTabBar } from './aboveTabBar'
import ApproverWaitNote from './ApproverWaitNote'
import { didDomainPath } from './communityName'
import { DidDetails } from './DidDetails'
import RemoveSignInAppSheet from './RemoveSignInAppSheet'
import { didHashKey } from './testIdKey'
import { deviceErrorWords } from './VtaDevices'
import { VtaSignInAppsIds } from './VtaSignInApps.ids'

/** How a removal ended, as the page says it. */
type Outcome = { kind: 'removed' | 'partial' | 'refused'; words: string }

const OUTCOME_IDS = {
  removed: VtaSignInAppsIds.removed,
  partial: VtaSignInAppsIds.partial,
  refused: VtaSignInAppsIds.error,
} as const

const VtaSignInApps: React.FC = () => {
  const roomAboveTabBar = useRoomAboveTabBar()
  const { t } = useTranslation()
  const { agent } = useAgent()
  const { ColorPalette } = useTheme()
  const [list, setList] = useState<SignInAppList>()
  const [failed, setFailed] = useState(false)
  const [asked, setAsked] = useState<SignInApp>()
  const [busy, setBusy] = useState<string>()
  const [outcome, setOutcome] = useState<Outcome>()
  /** Only the newest read lands. */
  const reads = useRef(0)

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: ColorPalette.brand.primaryBackground },
    content: { padding: 20, paddingBottom: 20 + roomAboveTabBar, gap: 16 },
    card: { backgroundColor: ColorPalette.brand.secondaryBackground, borderRadius: 8, padding: 16, gap: 8 },
    muted: { color: ColorPalette.grayscale.mediumGrey },
    error: { color: ColorPalette.semantic.error },
  })

  const load = useCallback(async () => {
    if (!agent) return
    const read = ++reads.current
    setFailed(false)
    try {
      const next = await listSignInApps(agent)
      if (read === reads.current) setList(next)
    } catch {
      if (read === reads.current) setFailed(true)
    }
  }, [agent])

  useFocusEffect(
    useCallback(() => {
      void load()
    }, [load])
  )

  // Android reads the live region; iOS has none, so the result is announced.
  const said = outcome?.words ?? (failed ? t('SignInApps.Unread') : undefined)
  useEffect(() => {
    if (said && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(said)
  }, [said])

  const address = (did: string) => didDomainPath(did) ?? t('SignIn.NoDomain')
  const plain = { interpolation: { escapeValue: false } }

  const onRemove = async (app: SignInApp) => {
    setAsked(undefined)
    if (!agent) return
    setOutcome(undefined)
    setBusy(app.did)
    try {
      const result = await removeSignInApp(agent, app.did)
      if (result.kind === 'removed') {
        setList((now) => now && { ...now, apps: now.apps.filter((a) => a.did !== app.did) })
        setOutcome({ kind: 'removed', words: t('SignInApps.Removed', { app: address(app.did), ...plain }) })
      } else {
        setOutcome({
          kind: 'partial',
          words: t('SignInApps.Partial', { app: address(app.did), agents: result.agents.join(', '), ...plain }),
        })
      }
    } catch (e) {
      const words = deviceErrorWords(e, t)
      if (words) setOutcome({ kind: 'refused', words })
    }
    await load()
    setBusy(undefined)
  }

  const card = (app: SignInApp, agentCount: number) => {
    const key = didHashKey(app.did)
    const added = app.identities.flatMap((i) => (i.addedAt ? [Date.parse(i.addedAt)] : [])).sort((a, b) => a - b)[0]
    const keptBy = Array.from(new Set(app.identities.map((i) => i.agentName))).join(', ')
    const identities = Array.from(new Set(app.identities.map((i) => i.did)))
    // Known only from this phone's record: nothing to remove until an agent answers.
    const reachable = app.identities.some((i) => !i.agentSilent)
    return (
      <View key={app.did} style={styles.card} testID={testIdWithKey(`SignInApp_${key}`)}>
        <ThemedText variant="bold" accessibilityRole="header">
          {address(app.did)}
        </ThemedText>
        {added !== undefined ? (
          <ThemedText style={styles.muted} testID={testIdWithKey(`SignInAppAdded_${key}`)}>
            {t('SignInApps.Added', { date: absoluteDate(new Date(added), appDateWords()), ...plain })}
          </ThemedText>
        ) : null}
        {agentCount > 1 ? (
          <ThemedText style={styles.muted}>{t('SignInApps.KeptBy', { agent: keptBy, ...plain })}</ThemedText>
        ) : null}
        {identities.map((did, n) => (
          <DidDetails
            key={did}
            did={did}
            testIdStem={n ? `SignInAppIdentity_${key}_${n}` : `SignInAppIdentity_${key}`}
            label={t('SignInApps.Identity')}
            copy
          />
        ))}
        {reachable ? (
          <Button
            title={t('Devices.Remove')}
            accessibilityLabel={t('SignInApps.RemoveLabel', { app: address(app.did), ...plain })}
            buttonType={ButtonType.Secondary}
            onPress={() => setAsked(app)}
            disabled={busy !== undefined}
            busy={busy === app.did}
            testID={testIdWithKey(`SignInAppRemove_${key}`)}
          >
            {busy === app.did ? <ActivityIndicator color={ColorPalette.brand.primary} /> : undefined}
          </Button>
        ) : null}
      </View>
    )
  }

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <ScrollView contentContainerStyle={styles.content} testID={testIdWithKey(VtaSignInAppsIds.screen)}>
        {/* A held removal waits here as anywhere: who it waits on. */}
        <ApproverWaitNote />
        <ThemedText>{t('SignInApps.Intro')}</ThemedText>
        <ThemedText style={styles.muted}>{t('SignInApps.CommunitiesNote')}</ThemedText>
        {outcome ? (
          <ThemedText
            style={outcome.kind === 'refused' ? styles.error : undefined}
            accessibilityLiveRegion="polite"
            testID={testIdWithKey(OUTCOME_IDS[outcome.kind])}
          >
            {outcome.words}
          </ThemedText>
        ) : null}
        {failed ? (
          <>
            <ThemedText
              style={styles.error}
              accessibilityLiveRegion="polite"
              testID={testIdWithKey(VtaSignInAppsIds.unread)}
            >
              {t('SignInApps.Unread')}
            </ThemedText>
            <Button
              title={t('VtaLink.TryAgain')}
              buttonType={ButtonType.Secondary}
              onPress={() => void load()}
              testID={testIdWithKey(VtaSignInAppsIds.tryAgain)}
            />
          </>
        ) : null}
        {!list && !failed ? <ActivityIndicator color={ColorPalette.brand.primary} /> : null}
        {list?.silentAgents.length ? (
          <ThemedText testID={testIdWithKey(VtaSignInAppsIds.silent)}>
            {t('SignInApps.SomeSilent', { agents: list.silentAgents.join(', '), ...plain })}
          </ThemedText>
        ) : null}
        {list && !list.agentCount ? (
          <ThemedText testID={testIdWithKey(VtaSignInAppsIds.notLinked)}>
            {t('CreateAgent.Device.notLinked')}
          </ThemedText>
        ) : null}
        {list && list.agentCount && !list.apps.length && !list.silentAgents.length ? (
          <ThemedText testID={testIdWithKey(VtaSignInAppsIds.empty)}>{t('SignInApps.Empty')}</ThemedText>
        ) : null}
        {list?.apps.map((app) => card(app, list.agentCount))}
      </ScrollView>
      <RemoveSignInAppSheet
        visible={!!asked}
        app={asked ? address(asked.did) : ''}
        onKeep={() => setAsked(undefined)}
        onRemove={() => asked && void onRemove(asked)}
      />
    </SafeAreaView>
  )
}

export default VtaSignInApps
