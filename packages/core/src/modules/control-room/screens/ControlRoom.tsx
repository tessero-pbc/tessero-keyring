/**
 * "Control room": Connect, Confirm connect, Can't verify and Not on a roster (F0 to F0x, F1n), then the agents list
 * (plan §6.3). Pushed from My Agent → AI agents, only while the Developer switch is on.
 *
 * @module control-room/screens/ControlRoom
 */
import Clipboard from '@react-native-clipboard/clipboard'
import type { StackScreenProps } from '@react-navigation/stack'
import React, { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native'

import Button, { ButtonType } from '../../../components/buttons/Button'
import { ThemedText } from '../../../components/texts/ThemedText'
import { AgentScanCamera } from '../../../screens/agents/ConnectAgentScreen'
import { MyAgentStackParams, Screens } from '../../../types/navigators'
import { testIdWithKey } from '../../../utils/testable'
import { displayOrigin } from '../code'
import { controlRoom } from '../controller'
import { useControlRoomPolling } from '../useControlRoom'

import AgentsList from './AgentsList'
import { styles } from './styles'

const short = (did: string) => (did.length > 40 ? `${did.slice(0, 24)}…${did.slice(-12)}` : did)

const ControlRoom: React.FC<StackScreenProps<MyAgentStackParams, Screens.ControlRoom>> = ({ navigation }) => {
  const { t } = useTranslation()
  const { state, enabled, refresh } = useControlRoomPolling()
  const [scanning, setScanning] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const { step, pending, notice, connection, loaded } = state

  // Leaving drops a half-made connection (nothing is stored until it is complete) and ends the visit.
  useEffect(
    () => () => {
      controlRoom.cancelConnect()
      controlRoom.endVisit()
    },
    []
  )

  const onCode = useCallback((code: string) => {
    setScanning(false)
    void controlRoom.readCode(code)
  }, [])

  const paste = async () => onCode(await Clipboard.getString())
  const scanAgain = () => {
    controlRoom.cancelConnect()
    setScanning(true)
  }

  if (!enabled) return null

  // A Keychain that cannot be cleared leaves the connection shown, to be tried again.
  const disconnect = () => {
    setLeaving(false)
    void controlRoom.disconnect().catch(() => undefined)
  }
  const askToDisconnect = () => setLeaving(true)

  const button = (title: string, onPress: () => void, id: string, primary = true) => (
    <Button
      title={title}
      accessibilityLabel={title}
      buttonType={primary ? ButtonType.Primary : ButtonType.Secondary}
      onPress={onPress}
      testID={testIdWithKey(id)}
    />
  )
  const page = (id: string, children: React.ReactNode) => (
    <ScrollView style={styles.screen} contentContainerStyle={styles.body} testID={testIdWithKey(id)}>
      {children}
    </ScrollView>
  )

  if (leaving)
    return page(
      'ControlRoomDisconnectAsk',
      <>
        <ThemedText style={styles.heading}>{t('ControlRoom.DisconnectAsk')}</ThemedText>
        <ThemedText style={styles.text}>{t('ControlRoom.DisconnectNeedsCode')}</ThemedText>
        {button(t('ControlRoom.Disconnect'), disconnect, 'ControlRoomDisconnectConfirm')}
        {button(t('ControlRoom.Cancel'), () => setLeaving(false), 'ControlRoomDisconnectCancel', false)}
      </>
    )

  if (!loaded || step === 'checking')
    return page('ControlRoomChecking', <ActivityIndicator testID={testIdWithKey('ControlRoomLoading')} />)

  if (step === 'cantVerify')
    return page(
      'ControlRoomCantVerify',
      <>
        <View style={styles.banner} accessibilityRole="alert">
          <ThemedText style={styles.heading}>{t('ControlRoom.CantVerify')}</ThemedText>
          <ThemedText style={styles.text}>{t('ControlRoom.CheckTheCode')}</ThemedText>
        </View>
        {button(t('ControlRoom.ScanAgain'), scanAgain, 'ControlRoomScanAgain')}
      </>
    )

  if (step === 'notOnRoster')
    return page(
      'ControlRoomNotOnRoster',
      <>
        <ThemedText style={styles.text}>{t('ControlRoom.NotOnRoster')}</ThemedText>
        {state.refusedDid
          ? button(
              t('ControlRoom.CopyMyId'),
              () => Clipboard.setString(state.refusedDid as string),
              'ControlRoomCopyMyId',
              false
            )
          : null}
        {button(t('ControlRoom.Disconnect'), askToDisconnect, 'ControlRoomDisconnect', false)}
      </>
    )

  if (step === 'noIdentity')
    return page('ControlRoomNoIdentity', <ThemedText style={styles.text}>{t('ControlRoom.NoIdentity')}</ThemedText>)

  if ((step === 'confirm' || step === 'connecting') && pending)
    return page(
      'ControlRoomConfirm',
      <>
        <ThemedText style={styles.heading}>
          {t('ControlRoom.ConnectTo', { origin: displayOrigin(pending.service.origin) })}
        </ThemedText>
        {/* A `did:web` with a path shares its host: the whole DID tells one tenant from another. */}
        {pending.service.serviceDid.split(':').length > 3 ? (
          <ThemedText style={styles.muted}>{pending.service.serviceDid}</ThemedText>
        ) : null}
        <ThemedText style={styles.text}>{t('ControlRoom.YoullSee')}</ThemedText>
        <ThemedText style={styles.label}>{t('ControlRoom.SignInAs')}</ThemedText>
        {pending.identities.map((identity) => (
          <Pressable
            key={identity.did}
            style={[styles.card, identity.did === pending.chosen && styles.chosen]}
            onPress={() => controlRoom.chooseIdentity(identity.did)}
            accessibilityRole="radio"
            accessibilityState={{ selected: identity.did === pending.chosen }}
            accessibilityLabel={identity.label ? `${identity.label}, ${identity.did}` : identity.did}
            testID={testIdWithKey(`ControlRoomIdentity-${identity.did}`)}
          >
            {identity.label ? <ThemedText style={styles.text}>{identity.label}</ThemedText> : null}
            <ThemedText style={styles.muted}>
              {identity.did === pending.chosen ? identity.did : short(identity.did)}
            </ThemedText>
          </Pressable>
        ))}
        {notice ? (
          <Pressable
            style={styles.banner}
            onPress={() => controlRoom.dismissNotice()}
            accessibilityRole="alert"
            testID={testIdWithKey('ControlRoomNotice')}
          >
            <ThemedText style={styles.text}>{t(NOTICES[notice])}</ThemedText>
          </Pressable>
        ) : null}
        {step === 'connecting' ? (
          <ActivityIndicator testID={testIdWithKey('ControlRoomConnecting')} />
        ) : (
          button(
            t('ControlRoom.Connect'),
            () => void controlRoom.connect(t('ControlRoom.ConnectPrompt')),
            'ControlRoomConnect'
          )
        )}
        {button(t('ControlRoom.Cancel'), () => controlRoom.cancelConnect(), 'ControlRoomCancel', false)}
      </>
    )

  if (connection)
    return (
      <AgentsList
        state={state}
        onRefresh={refresh}
        onDisconnect={askToDisconnect}
        onOpen={(agent) => navigation.navigate(Screens.ControlRoomAgent, { agentId: agent.id })}
        onInvite={() => navigation.navigate(Screens.ControlRoomInvite)}
      />
    )

  return page(
    'ControlRoomConnectIntro',
    <>
      <ThemedText style={styles.text}>{t('ControlRoom.ScanTheCode')}</ThemedText>
      <ThemedText style={styles.muted}>{t('ControlRoom.WhereTheCodeIs')}</ThemedText>
      {scanning ? (
        <View style={styles.camera}>
          <AgentScanCamera onLink={onCode} />
        </View>
      ) : (
        button(t('ControlRoom.ScanCode'), () => setScanning(true), 'ControlRoomScan')
      )}
      {button(t('ControlRoom.PasteCode'), () => void paste(), 'ControlRoomPaste', false)}
    </>
  )
}

const NOTICES = {
  cancelled: 'ControlRoom.Cancelled',
  notConfirmed: 'ControlRoom.NotConfirmed',
  noDeviceLock: 'ControlRoom.NoDeviceLock',
  notSigned: 'ControlRoom.NotSigned',
  unreachable: 'ControlRoom.CantReach',
} as const

export default ControlRoom
