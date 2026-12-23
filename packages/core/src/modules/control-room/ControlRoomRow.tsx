/**
 * "Control room", at the end of My Agent → AI agents, only while the Developer switch is on (plan §3.20, §6.3).
 *
 * @module control-room/ControlRoomRow
 */
import { useNavigation } from '@react-navigation/native'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, StyleSheet, View } from 'react-native'
import Icon from 'react-native-vector-icons/MaterialCommunityIcons'

import { BrandColors, BrandFonts } from '../../brand-tokens'
import { ThemedText } from '../../components/texts/ThemedText'
import { Screens } from '../../types/navigators'
import { testIdWithKey } from '../../utils/testable'

import { displayOrigin } from './code'
import { useControlRoomEnabled, useControlRoomState } from './useControlRoom'

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    margin: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
  },
  words: { flex: 1, gap: 2 },
  title: { fontFamily: BrandFonts.semiBold, fontSize: 17, color: BrandColors.text },
  line: { fontFamily: BrandFonts.regular, fontSize: 15, lineHeight: 20, color: BrandColors.textMuted },
})

const Row: React.FC = () => {
  const { t } = useTranslation()
  const navigation = useNavigation()
  const { connection } = useControlRoomState()
  const title = connection
    ? (connection.teamName ?? displayOrigin(connection.origin))
    : (t('ControlRoom.Title') as string)
  const count = connection?.agentCount
  const line = !connection
    ? (t('ControlRoom.RowConnect') as string)
    : count === undefined
      ? undefined
      : (t(count === 1 ? 'ControlRoom.OneAgent' : 'ControlRoom.AgentCount', { n: count }) as string)
  return (
    <Pressable
      style={styles.row}
      onPress={() => navigation.navigate(Screens.ControlRoom as never)}
      accessibilityRole="button"
      accessibilityLabel={line ? `${title}, ${line}` : title}
      testID={testIdWithKey('ControlRoomRow')}
    >
      <View style={styles.words}>
        <ThemedText style={styles.title}>{title}</ThemedText>
        {line ? <ThemedText style={styles.line}>{line}</ThemedText> : null}
      </View>
      <Icon name="chevron-right" size={22} color={BrandColors.textMuted} />
    </Pressable>
  )
}

/** Nothing at all while the switch is off. */
export const ControlRoomRow: React.FC = () => (useControlRoomEnabled() ? <Row /> : null)
