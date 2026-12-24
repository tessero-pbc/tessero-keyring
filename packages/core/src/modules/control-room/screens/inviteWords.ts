/**
 * How an invitation is put into words. The code and the service carry no name for an agent or a machine, so each goes
 * by the end of its key, as the service's consent text does.
 *
 * @module control-room/screens/inviteWords
 */
import { clockTime } from '../status'

export const shortId = (did: string) => did.slice(-8)

/** When something ends: with the time, unless it is the end of that day. */
export function endOf(at: number, language: string | undefined): string {
  const end = new Date(at)
  return dayOf(at, language, end.getHours() !== 23 || end.getMinutes() !== 59)
}

/** "2 Apr 2030", in the app's language; with the time where the hour matters. */
export function dayOf(at: number, language: string | undefined, withTime = false): string {
  const day = new Date(at).toLocaleDateString(language, { day: 'numeric', month: 'short', year: 'numeric' })
  return withTime ? `${day}, ${clockTime(at)}` : day
}
