/**
 * The colours the agent connect screens share, as drawn on the UI/UX canvas (docs/plans/agent-connect-plan/canvas/,
 * the design the screens are built to, D41). Kept in one place so the list, the details, the contact card and the
 * notices cannot drift apart.
 *
 * @module connected-agents/components/agentStyle
 */

import { BrandColors } from '../../../brand-tokens'

export const AGENT_COLORS = {
  /** The brand's primary (ink): links, the agent mark's outline, the selected checkbox. */
  primary: BrandColors.primary,
  /** The avatar circle behind the robot. */
  avatar: BrandColors.tint,
  /** The dashed edge an agent's card has where a person's has a solid one (§6, Contacts). */
  edge: BrandColors.textMuted,
  text: BrandColors.text,
  muted: BrandColors.textMuted,
  disabled: '#9A9AA2',
  danger: '#A5182A',
  /** Status chips: green, amber, grey, always with the word (canvas note o1, item 7). */
  okBg: '#E3F3E6',
  okText: '#1F6B33',
  warnBg: '#FFF4DC',
  warnText: '#6C4A00',
  quietBg: '#ECECEE',
  quietText: '#4A4A52',
} as const

/** The MaterialCommunityIcons glyph for a connected agent (§6, "The agent icon"); never drawn without the words. */
export const AGENT_ICON = 'robot-outline'

/**
 * The MaterialCommunityIcons glyph for a website with memory access (an HCP connection whose code said `_c=site`), in
 * place of the robot, so a site never looks like an agent; never drawn without the word "Website".
 */
export const SITE_ICON = 'web'
