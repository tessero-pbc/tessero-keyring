/**
 * An agent's invitation, read once for the agent's page. Only a maintainer is told, and only of an agent the service
 * names by its key.
 *
 * @module control-room/screens/useInvitation
 */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { controlRoom } from '../controller'
import { getInvitation, KeptInvitation } from '../invite/api'

export function useInvitation(agentDid: string | undefined, role: string | undefined): KeptInvitation | undefined {
  const { t } = useTranslation()
  const reason = t('ControlRoom.SignInPrompt') as string
  const [invitation, setInvitation] = useState<KeptInvitation>()
  const wanted = role === 'maintainer' ? agentDid : undefined

  useEffect(() => {
    setInvitation(undefined)
    if (!wanted) return
    let left = false
    void controlRoom
      .access(reason)
      .then(({ deps, service, accessToken }) => getInvitation(deps, service, accessToken, wanted))
      .then((found) => {
        if (!left) setInvitation(found)
      })
      .catch(() => undefined)
    return () => {
      left = true
    }
  }, [wanted, reason])

  return invitation
}
