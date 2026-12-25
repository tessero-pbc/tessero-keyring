/**
 * How a status is shown: "Yours" before "Team", phases in words (plan §3.8), and ages ("25 min ago").
 *
 * @module control-room/status
 */
import type { ControlRoomAgent, ControlRoomStatus } from './client'

export function groupAgents(status: ControlRoomStatus): { yours: ControlRoomAgent[]; team: ControlRoomAgent[] } {
  const mine = (a: ControlRoomAgent) => !!status.viewer && a.developer === status.viewer
  return { yours: status.agents.filter(mine), team: status.agents.filter((a) => !mine(a)) }
}

/**
 * The waiting agents to put first for this person, apart from the rest. Only a maintainer accepts an assumption (plan
 * §3.5), so a maintainer is shown every waiting agent; a developer is shown their own.
 */
export function splitWaiting(
  status: ControlRoomStatus,
  maintainer: boolean
): { waiting: ControlRoomAgent[]; rest: ControlRoomStatus } {
  const forMe = (a: ControlRoomAgent) =>
    a.word === 'Waiting for you' && (maintainer || (!!status.viewer && a.developer === status.viewer))
  const { yours, team } = groupAgents(status)
  return {
    waiting: [...yours, ...team].filter(forMe),
    rest: { ...status, agents: status.agents.filter((a) => !forMe(a)) },
  }
}

const PHASE_KEYS: Record<string, string> = {
  starting: 'Starting',
  reading: 'Reading',
  'writing-code': 'WritingCode',
  'writing-unit-tests': 'WritingUnitTests',
  'writing-integration-tests': 'WritingIntegrationTests',
  'running-unit-tests': 'RunningUnitTests',
  'running-integration-tests': 'RunningIntegrationTests',
  'running-checks': 'RunningChecks',
  building: 'Building',
  'applying-fixes': 'ApplyingFixes',
  committing: 'Committing',
  'waiting-ci': 'WaitingForCi',
  reviewing: 'Reviewing',
  'writing-handoff': 'WritingHandoff',
  'waiting-person': 'WaitingForPerson',
  paused: 'Paused',
  limited: 'UsageLimit',
}

/** A phase this build does not know is "Working", as an adapter that reports none is (§3.18). */
export const phaseKey = (phase: string) => `ControlRoom.Phase.${PHASE_KEYS[phase] ?? 'Working'}`

export const wordKey = (word: ControlRoomAgent['word']) =>
  word === 'Paused'
    ? 'ControlRoom.Word.Paused'
    : word === 'Waiting for you'
      ? 'ControlRoom.Word.WaitingForYou'
      : 'ControlRoom.Word.Working'

/** The age of an instant as the key and values of its string, or undefined for no instant. */
export function ageOf(
  instant: string | undefined,
  now: number
): { key: string; values: Record<string, number> } | undefined {
  const then = instant ? Date.parse(instant) : NaN
  if (Number.isNaN(then)) return undefined
  const minutes = Math.max(0, Math.floor((now - then) / 60000))
  if (minutes < 60) return { key: 'ControlRoom.Age.Minutes', values: { minutes } }
  const hours = Math.floor(minutes / 60)
  if (hours < 24)
    return minutes % 60
      ? { key: 'ControlRoom.Age.HoursMinutes', values: { hours, minutes: minutes % 60 } }
      : { key: 'ControlRoom.Age.Hours', values: { hours } }
  return { key: 'ControlRoom.Age.Days', values: { days: Math.floor(hours / 24) } }
}

/** "09:31", in the phone's zone. */
export function clockTime(at: number): string {
  const d = new Date(at)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
