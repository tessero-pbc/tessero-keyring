import { useAgent } from '@bifold/react-hooks'
import { useIsFocused } from '@react-navigation/native'
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { AppState } from 'react-native'

import { isControlRoomEnabled, subscribeControlRoomEnabled } from './controlRoomFlag'
import { controlRoom } from './controller'
import { controlRoomPorts } from './ports'

export const POLL_MS = 15000

export const useControlRoomEnabled = () => useSyncExternalStore(subscribeControlRoomEnabled, isControlRoomEnabled)

/** The controller's state, with the stored connection read once. Reading it sends nothing. */
export function useControlRoomState() {
  const { agent } = useAgent()
  const ports = useMemo(() => agent && controlRoomPorts(agent), [agent])
  useEffect(() => {
    if (ports) void controlRoom.load(ports)
  }, [ports])
  return useSyncExternalStore(controlRoom.subscribe, controlRoom.getState)
}

/**
 * While a Control room screen is in front and the app is active: read now, then every 15 s. Answers the pull and "Try
 * again". The timed reads are not use of the session; the others are.
 */
export function useControlRoomPolling() {
  const { t } = useTranslation()
  const state = useControlRoomState()
  const enabled = useControlRoomEnabled()
  const focused = useIsFocused()
  const [active, setActive] = useState(AppState.currentState !== 'background')
  const reason = t('ControlRoom.SignInPrompt') as string
  const connected = !!state.connection
  const stopped = state.step === 'notOnRoster'

  useEffect(() => {
    // 'inactive' is the step-up's own prompt, not leaving the app.
    const subscription = AppState.addEventListener('change', (next) => setActive(next !== 'background'))
    return () => subscription.remove()
  }, [])

  useEffect(() => {
    if (!enabled || !focused || !active || !connected || stopped) return
    void controlRoom.shown(reason)
    const timer = setInterval(() => void controlRoom.poll(reason), POLL_MS)
    return () => clearInterval(timer)
  }, [enabled, focused, active, connected, stopped, reason])

  return { state, enabled, refresh: () => void controlRoom.refresh(reason, true) }
}
