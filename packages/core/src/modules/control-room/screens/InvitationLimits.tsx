/**
 * An invited agent's limits on its page (§6.3): "May: <steps> · <No merging | Merging allowed> · Until <date>", and
 * whether the agent has taken them.
 *
 * @module control-room/screens/InvitationLimits
 */
import React from 'react'
import { useTranslation } from 'react-i18next'
import { View } from 'react-native'

import { ThemedText } from '../../../components/texts/ThemedText'
import { testIdWithKey } from '../../../utils/testable'
import type { KeptInvitation } from '../invite/api'
import { acceptanceOf } from '../invite/vdc'

import { endOf } from './inviteWords'
import { styles } from './styles'

/** The service's own word for a revoked agent. */
export const REVOKED = 'Revoked'

const ACCEPTANCE = {
  accepted: 'ControlRoom.Invite.Accepted',
  notYet: 'ControlRoom.Invite.NotAcceptedYet',
  doesNotVerify: 'ControlRoom.Invite.BadAcceptance',
}

export const InvitationLimits: React.FC<{ invitation: KeptInvitation }> = ({ invitation }) => {
  const { t, i18n } = useTranslation()
  const { plan, nodes, merge, validUntil, acceptance, vdc, agent, problem, withHcp } = invitation
  const steps = nodes
    .map((node) => node.slice(plan.length + 1))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .join(', ')
  return (
    <View style={styles.card} testID={testIdWithKey('ControlRoomInvitation')}>
      {problem === REVOKED ? <ThemedText style={styles.revoked}>{t('ControlRoom.Invite.Revoked')}</ThemedText> : null}
      <ThemedText style={styles.text}>
        {t(merge ? 'ControlRoom.Invite.LimitsMerge' : 'ControlRoom.Invite.Limits', {
          steps,
          date: endOf(Date.parse(validUntil), i18n?.language),
        })}
      </ThemedText>
      <ThemedText style={styles.muted}>{t(ACCEPTANCE[acceptanceOf(acceptance, vdc, agent)])}</ThemedText>
      {withHcp ? null : <ThemedText style={styles.muted}>{t('ControlRoom.Invite.WithoutHcp')}</ThemedText>}
    </View>
  )
}
