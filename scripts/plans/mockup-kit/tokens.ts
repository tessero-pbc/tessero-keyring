// tokens.ts — the theme values plan mockups are drawn with (docs/plans/CLAUDE.md, "Diagrams and mockups").
//
// Each token is the value the app renders, plus anchors: the source file, the blocks to step into, and a pattern
// that must match there. A pattern with a capture group must capture exactly the token's value; one without (an
// alias such as `backgroundColor: ColorPalette.brand.primary`) must simply still be there; one marked `absent` must
// not match (nothing has appeared that would change the value). `tokens.test.ts` checks every anchor against the
// real source, so a theme change fails the test until the tokens are updated, and updating them changes
// `fingerprint()`, which check-plans.ts uses to flag every mockup drawn with the old values.
//
// This file is on a shared path, so it names no product: the brand comes from the pack brands/active.json names.
// The tokens are two layers:
//   - `baseTokens`: the shared Keyring theme (app/src/keyring-theme), which every app theme is built from, and the
//     framework's components, theme and strings. Where shared code reads a brand colour (`BrandColors` in
//     packages/core/src/brand-tokens.ts), the value is the pack's own, read from brands/<brand>/theme.ts.
//   - the pack's changes, in brands/<brand>/mockup-tokens.mjs when the pack has one: a default export
//     `({ at, none, t, pack, base }) => ({ name: token, … })` that replaces base tokens and may add its own, anchored
//     to the pack's own theme files. A pack without one draws with the base.
// The values are snapshots rather than an evaluated theme because the effective theme is built at run time and needs
// React Native to load. There is one theme, light; no dark variant.

import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export interface Anchor {
  file: string // repo-relative
  path: string[] // substrings opening nested blocks, searched in order; the pattern is matched inside the last
  pattern: RegExp
  absent?: boolean // the pattern must not match
}

export interface Token {
  value: string | number
  anchors: Anchor[]
}

/** A brand pack as the tokens read it: brands/<name>/theme.ts, brand.json and the colours shared code imports. */
export interface Pack {
  name: string
  dir: string // repo-relative, brands/<name>
  theme: Record<'palette' | 'derived' | 'status' | 'roles' | 'fonts', Record<string, string>>
  values: Record<string, unknown> // brand.json
  colors: Record<string, string> // as packages/core/src/brand-tokens.ts builds BrandColors from the theme
}

const KT = 'app/src/keyring-theme/theme.ts'
const HEADER = 'app/src/keyring-theme/components/GradientHeaderBackground.tsx'
const CARD = 'packages/core/src/modules/vrc/components/ContactCard.tsx'
const LAYERS = 'packages/core/src/modules/vrc/components/RelationshipLayers.tsx'
const SHEET = 'packages/core/src/components/listItems/DeleteChatSheet.tsx'
const BT = 'packages/core/src/theme.ts'
const INFOBOX = 'packages/core/src/components/misc/InfoBox.tsx'
const BIFOLD_EN = 'packages/core/src/localization/en/en.json'
const APP_EN = 'app/src/localization/en/index.ts'
const BRAND_TOKENS = 'packages/core/src/brand-tokens.ts'

export const at = (file: string, path: string[], pattern: RegExp): Anchor => ({ file, path, pattern })
export const none = (file: string, path: string[], pattern: RegExp): Anchor => ({ file, path, pattern, absent: true })
export const t = (value: string | number, ...anchors: Anchor[]): Token => ({ value, anchors })

/** The theme groups BrandColors spreads, in its order: a later group's key wins. */
const COLOR_GROUPS = ['palette', 'derived', 'status', 'roles'] as const

/**
 * Anchors for a colour shared code reads as `BrandColors.<name>`: its value in the pack's theme.ts, and the line of
 * brand-tokens.ts that puts the pack's group into BrandColors.
 */
export const packColor = (pack: Pack, name: string): Anchor[] => {
  const group = [...COLOR_GROUPS].reverse().find((g) => name in (pack.theme[g] ?? {}))
  if (!group) throw new Error(`${pack.dir}/theme.ts has no colour "${name}"`)
  const spread = group === 'roles' ? /\.\.\.brand\.theme\.roles,/ : new RegExp(`\\.\\.\\.Brand${group[0].toUpperCase()}${group.slice(1)},`)
  return [
    at(`${pack.dir}/theme.ts`, [`  ${group}: {`], new RegExp(`\\b${name}: '(#[0-9A-Fa-f]{6})'`)),
    at(BRAND_TOKENS, ['export const BrandColors'], spread),
  ]
}

/** A pack's font as shared code reads it, `BrandFonts.<name>`: its value in the pack's theme.ts, and brand-tokens.ts. */
export const packFont = (pack: Pack, name: string): Anchor[] => [
  at(`${pack.dir}/theme.ts`, ['  fonts: {'], new RegExp(`\\b${name}: '([\\w-]+)'`)),
  at(BRAND_TOKENS, [], /export const BrandFonts = brand\.theme\.fonts\b/),
]

export const THEME = 'light' as const

export const baseTokens = (pack: Pack): Record<string, Token> => ({
  // Palette (KT: brand constants, GrayscaleColors, BrandColors, NotificationColors).
  'color.primary': t('#622C62', at(KT, [], /const BRAND_PURPLE = '(#[0-9A-Fa-f]{6})'/), at(KT, ['export const BrandColors'], /primary: BRAND_PURPLE,/)),
  'color.secondary': t('#4D7A8B', at(KT, [], /const HARVARD_BLUE = '(#[0-9A-Fa-f]{6})'/), at(KT, ['export const BrandColors'], /secondary: HARVARD_BLUE,/)),
  'color.text': t('#010B13', at(KT, [], /const BKC_BLACK = '(#[0-9A-Fa-f]{6})'/), at(KT, ['export const BrandColors'], /text: BKC_BLACK,/)),
  'color.darkGrey': t('#4A4A4A', at(KT, [], /const NEUTRAL_CHARCOAL_GRAY = '(#[0-9A-Fa-f]{6})'/)),
  'color.mediumGrey': t('#666666', at(KT, [], /const MEDIUM_GRAY = '(#[0-9A-Fa-f]{6})'/)),
  'color.lightGrey': t('#D3D3D3', at(KT, ['export const GrayscaleColors'], /lightGrey: '(#[0-9A-Fa-f]{6})'/)),
  'color.white': t('#FFFFFF', at(KT, ['export const GrayscaleColors'], /white: '(#[0-9A-Fa-f]{6})'/)),
  'color.background': t('#F5F5F5', at(KT, ['export const BrandColors'], /primaryBackground: '(#[0-9A-Fa-f]{6})'/)),
  'color.modalBackground': t('#FFFFFF', at(KT, ['export const BrandColors'], /modalPrimaryBackground: GrayscaleColors\.white,/)),
  'color.error': t('#D21E30', at(KT, [], /const BRIGHT_CRIMSON = '(#[0-9A-Fa-f]{6})'/)),
  'notice.error.fill': t('#FDF0F1', at(KT, ['export const NotificationColors'], /\berror: '(#[0-9A-Fa-f]{6})'/)),
  'notice.error.border': t('#D21E30', at(KT, ['export const NotificationColors'], /errorBorder: BRIGHT_CRIMSON,/)),
  'notice.error.text': t('#4A0D15', at(KT, ['export const NotificationColors'], /errorText: '(#[0-9A-Fa-f]{6})'/)),

  // Type (KT TextTheme). Every style uses one family; headerTitle sets none, so it is the system font.
  'font.family': t('SourceSans3-Regular', at(KT, ['export const TextTheme', 'normal: {'], /fontFamily: '([\w-]+)'/)),
  // The faces the kit names for bold text and large titles: the theme uses one family and sets the weight apart.
  'font.semiBold': t('SourceSans3-Regular', at(KT, ['export const TextTheme', '  bold: {'], /fontFamily: '([\w-]+)'/)),
  'font.display': t('SourceSans3-Regular', at(KT, ['export const TextTheme', 'headingOne: {'], /fontFamily: '([\w-]+)'/)),
  'text.color': t('#4A4A4A', at(KT, ['export const TextTheme', 'normal: {'], /color: ColorPalette\.grayscale\.darkGrey,/)),
  'text.normal.size': t(18, at(KT, ['export const TextTheme', 'normal: {'], /fontSize: (\d+)/)),
  'text.headingOne.size': t(38, at(KT, ['export const TextTheme', 'headingOne: {'], /fontSize: (\d+)/)),
  'text.headingThree.size': t(26, at(KT, ['export const TextTheme', 'headingThree: {'], /fontSize: (\d+)/)),
  'text.headingFour.size': t(21, at(KT, ['export const TextTheme', 'headingFour: {'], /fontSize: (\d+)/)),
  'text.labelSubtitle.size': t(14, at(KT, ['export const TextTheme', 'labelSubtitle: {'], /fontSize: (\d+)/)),
  'text.headerTitle.size': t(20, at(KT, ['export const TextTheme', 'headerTitle: {'], /fontSize: (\d+)/)),
  'text.headerTitle.weight': t('bold', at(KT, ['export const TextTheme', 'headerTitle: {'], /fontWeight: '(\w+)'/)),
  'text.headerTitle.font': t('system-ui', none(KT, ['export const TextTheme', 'headerTitle: {'], /fontFamily/)),
  'text.headerTitle.color': t('#FFFFFF', at(KT, ['export const TextTheme', 'headerTitle: {'], /color: ColorPalette\.brand\.headerText,/), at(KT, ['export const BrandColors'], /headerText: GrayscaleColors\.white,/)),

  // Spacing (KT Spacing; ScreenWrapper pads with md).
  'space.md': t(16, at(KT, ['export const Spacing'], /md: (\d+)/)),
  'space.lg': t(24, at(KT, ['export const Spacing'], /lg: (\d+)/)),

  // Header (GradientHeaderBackground): its gradient stops are all the pack's ink, behind a white HeaderTitle.
  'header.gradient.0': t(pack.colors.ink, ...packColor(pack, 'ink'), at(HEADER, [], /GRADIENT_COLORS = \[BrandColors\.ink\b/)),
  'header.gradient.1': t(pack.colors.ink, ...packColor(pack, 'ink'), at(HEADER, [], /GRADIENT_COLORS = \[BrandColors\.\w+, BrandColors\.ink\b/)),
  'header.gradient.2': t(pack.colors.ink, ...packColor(pack, 'ink'), at(HEADER, [], /GRADIENT_COLORS = \[BrandColors\.\w+, BrandColors\.\w+, BrandColors\.ink\]/)),
  'header.gradient.stop1': t(0.50962, at(HEADER, [], /GRADIENT_LOCATIONS = \[[\d.]+, ([\d.]+)/)),
  // One fill, for a kit that draws the header flat: every stop is the same pack colour.
  'header.fill': t(pack.colors.ink, ...packColor(pack, 'ink'), at(HEADER, [], /GRADIENT_COLORS = \[BrandColors\.ink, BrandColors\.ink, BrandColors\.ink\]/)),
  'header.text': t('#FFFFFF', at(KT, ['export const BrandColors'], /headerText: GrayscaleColors\.white,/)),

  // Buttons (KT Buttons; Button.tsx). Heights follow from padding + lineHeight 24 (+ border).
  'button.primary.fill': t('#622C62', at(KT, ['export const Buttons', '  primary: {'], /backgroundColor: ColorPalette\.brand\.primary,/)),
  'button.primary.radius': t(10, at(KT, ['export const Buttons', '  primary: {'], /borderRadius: (\d+)/)),
  'button.primary.paddingVertical': t(12, at(KT, ['export const Buttons', '  primary: {'], /paddingVertical: (\d+)/)),
  'button.text.lineHeight': t(24, at(KT, ['export const Buttons', '  primaryText: {'], /lineHeight: (\d+)/)),
  'button.primary.text': t('#FFFFFF', at(KT, ['export const Buttons', '  primaryText: {'], /color: ColorPalette\.brand\.buttonText,/)),
  'button.primary.textWeight': t('bold', at(KT, ['export const Buttons', '  primaryText: {'], /fontWeight: '(\w+)'/)),
  'button.primary.shadowColor': t('#000000', at(KT, ['export const Buttons', '  primary: {'], /shadowColor: '(#[0-9A-Fa-f]{6})'/)),
  'button.primary.shadowOffsetY': t(4, at(KT, ['export const Buttons', '  primary: {'], /shadowOffset: \{ width: 0, height: (\d+) \}/)),
  'button.primary.shadowRadius': t(4, at(KT, ['export const Buttons', '  primary: {'], /shadowRadius: (\d+)/)),
  'button.primary.shadowOpacity': t(0.15, at(KT, ['export const Buttons', '  primary: {'], /shadowOpacity: ([\d.]+)/)),
  'button.secondary.radius': t(10, at(KT, ['export const Buttons', '  secondary: {'], /borderRadius: (\d+)/)),
  'button.secondary.padding': t(16, at(KT, ['export const Buttons', '  secondary: {'], /padding: (\d+)/)),
  'button.secondary.border': t(2, at(KT, ['export const Buttons', '  secondary: {'], /borderWidth: (\d+)/)),
  'button.secondary.borderColor': t('#622C62', at(KT, ['export const Buttons', '  secondary: {'], /borderColor: ColorPalette\.brand\.primary,/)),
  'button.secondary.text': t('#622C62', at(KT, ['export const Buttons', '  secondaryText: {'], /color: ColorPalette\.brand\.primary,/)),
  'button.tertiary.padding': t(16, at(BT, ['tertiary: {'], /padding: (\d+)/)),

  // Contact card (ContactCard): the list row shape used for people and phones. Its ground and avatar are pack colours.
  'card.fill': t(pack.colors.background, ...packColor(pack, 'background'), at(CARD, [], /const CARD_BG = BrandColors\.background\b/)),
  'card.border': t('rgba(170, 170, 170, 0.4)', at(CARD, [], /const CARD_BORDER = '(rgba\([^)]*\))'/)),
  'card.avatar': t(pack.colors.tint, ...packColor(pack, 'tint'), at(CARD, [], /const AVATAR_BG = BrandColors\.tint\b/)),
  'card.name': t('#010B13', at(CARD, [], /const NAME_COLOR = '(#[0-9A-Fa-f]{6})'/)),
  'card.height': t(62, at(CARD, ['itemContainer: {'], /height: (\d+)/)),
  'card.radius': t(12, at(CARD, ['itemContainer: {'], /borderRadius: (\d+)/)),

  // Relationship layer rows (RelationshipLayers, on ContactDetails).
  'layer.minHeight': t(44, at(LAYERS, ['day: {'], /minHeight: (\d+)/)),
  'layer.paddingVertical': t(8, at(LAYERS, ['day: {'], /paddingVertical: (\d+)/)),

  // Contact card shadow (ContactCard itemContainer, iOS; Android uses elevation 3).
  'card.shadowOffsetY': t(4, at(CARD, ['itemContainer: {', 'ios: {'], /shadowOffset: \{ width: 0, height: (\d+) \}/)),
  'card.shadowOpacity': t(0.1, at(CARD, ['itemContainer: {', 'ios: {'], /shadowOpacity: ([\d.]+)/)),
  'card.shadowRadius': t(4, at(CARD, ['itemContainer: {', 'ios: {'], /shadowRadius: (\d+)/)),
  'card.avatarIcon': t('#666666', at(CARD, [], /<Icon name="account-outline" size=\{22\} color="(#[0-9A-Fa-f]{6})"/)),

  // Tab bar (KT TabTheme; TabStack.tsx draws a 20-24 icon over a 14 label, bold when focused).
  'tab.fill': t('#010B13', at(KT, ['export const TabTheme', 'tabBarStyle: {'], /backgroundColor: BKC_BLACK,/)),
  'tab.height': t(55, at(KT, ['export const TabTheme', 'tabBarStyle: {'], /height: (\d+)/)),
  'tab.active': t('#FFFFFF', at(KT, ['export const TabTheme'], /tabBarActiveTintColor: ColorPalette\.grayscale\.white,/)),
  'tab.inactive': t('#666666', at(KT, ['export const TabTheme'], /tabBarInactiveTintColor: ColorPalette\.grayscale\.mediumGrey,/)),
  'tab.label.size': t(14, at(KT, ['export const TextTheme', '  label: {'], /fontSize: (\d+)/), at(KT, ['export const TabTheme', 'tabBarTextStyle: {'], /\.\.\.TextTheme\.label,/)),
  'tab.label.font': t('SourceSans3-Regular', at(KT, ['export const TextTheme', '  label: {'], /fontFamily: '([\w-]+)'/), at(KT, ['export const TabTheme', 'tabBarTextStyle: {'], /\.\.\.TextTheme\.label,/)),
  'tab.label.contacts': t('Contacts', at(BIFOLD_EN, ['"TabStack": {'], /"Contacts": "([^"]+)"/)),
  'tab.label.messages': t('Message', at(BIFOLD_EN, ['"TabStack": {'], /"Messages": "([^"]+)"/)),
  'tab.label.qrCode': t('QR Code', at(BIFOLD_EN, ['"TabStack": {'], /"QRCode": "([^"]+)"/)),
  'tab.label.wallet': t('Wallet', at(BIFOLD_EN, ['"TabStack": {'], /"Wallet": "([^"]+)"/)),
  'tab.label.myAgent': t('My Agent', at(BIFOLD_EN, ['"TabStack": {'], /"MyAgent": "([^"]+)"/)),
  // Header titles of existing screens a plan's mockup shows (the app's own strings, never plan copy).
  'title.contactDetails': t('Contact Details', at(BIFOLD_EN, ['"Screens": {'], /"ContactDetails": "([^"]+)"/)),
  // The last tab, "Settings" since IN-1247 (it was "Menu"): the app's own override of Screens.Settings.
  'tab.label.settings': t('Settings', at(APP_EN, ['"Screens": {'], /"Settings": "([^"]+)"/)),

  // Error box (InfoBox, InfoBoxType.Error): an `error` icon, a bold title beside it, the body indented below.
  'infobox.radius': t(5, at(INFOBOX, ['container: {'], /borderRadius: (\d+)/)),
  'infobox.border': t(1, at(INFOBOX, ['container: {'], /borderWidth: (\d+)/)),
  'infobox.padding': t(10, at(INFOBOX, ['container: {'], /padding: (\d+)/)),
  'infobox.iconSize': t(30, at(INFOBOX, [], /const iconSize = (\d+)/)),
  'notice.error.icon': t('#D21E30', at(KT, ['export const NotificationColors'], /errorIcon: BRIGHT_CRIMSON,/)),

  // Bottom sheet (DeleteChatSheet inside SafeAreaModal).
  'sheet.backdrop': t('rgba(1,11,19,0.42)', at(SHEET, ['back: {'], /backgroundColor: '(rgba\([^)]*\))'/)),
  'sheet.radius': t(20, at(SHEET, ['sheet: {'], /borderTopLeftRadius: (\d+)/)),
  'sheet.padding': t(20, at(SHEET, ['sheet: {'], /padding: (\d+)/)),
  'sheet.gap': t(14, at(SHEET, ['sheet: {'], /gap: (\d+)/)),
})

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..')

/** The pack brands/active.json names. */
export const activeBrand = (root: string = ROOT): string => {
  const { brand } = JSON.parse(fs.readFileSync(path.join(root, 'brands', 'active.json'), 'utf8'))
  if (typeof brand !== 'string' || !/^[a-z0-9-]+$/.test(brand)) throw new Error(`brands/active.json must name a pack folder, got ${JSON.stringify(brand)}`)
  return brand
}

/** Reads brands/<name>/: its theme.ts and brand.json. */
export const loadPack = async (name: string, root: string = ROOT): Promise<Pack> => {
  const dir = `brands/${name}`
  const { theme } = await import(pathToFileURL(path.join(root, dir, 'theme.ts')).href)
  const values = JSON.parse(fs.readFileSync(path.join(root, dir, 'brand.json'), 'utf8'))
  const colors = Object.assign({}, ...COLOR_GROUPS.map((g) => theme[g] ?? {}))
  return { name, dir, theme, values, colors }
}

/** The tokens a pack draws with: the base, then the pack's own mockup-tokens.mjs when it has one. */
export const tokensFor = async (pack: Pack, root: string = ROOT): Promise<Record<string, Token>> => {
  const base = baseTokens(pack)
  const own = path.join(root, pack.dir, 'mockup-tokens.mjs')
  if (!fs.existsSync(own)) return base
  const changes = (await import(pathToFileURL(own).href)).default({ at, none, t, pack, base, packColor, packFont })
  return { ...base, ...changes }
}

export const PACK = await loadPack(activeBrand())

/** The active pack's tokens. */
export const TOKENS: Record<string, Token> = await tokensFor(PACK)

export type TokenName = string

/** A token's value. Throws on a name the active pack's tokens do not have. */
export const tok = (name: TokenName): string | number => {
  const token = TOKENS[name]
  if (!token) throw new Error(`no mockup token "${name}" for the ${PACK.dir} pack (scripts/plans/mockup-kit/tokens.ts)`)
  return token.value
}


/** The text of the block that opens at `start`: up to the line, at the same or less indentation, that closes it. */
const blockAt = (text: string, start: number): string => {
  const lineStart = text.lastIndexOf('\n', start) + 1
  const indent = /^\s*/.exec(text.slice(lineStart))?.[0].length ?? 0
  const lines = text.slice(lineStart).split('\n')
  const out = [lines[0]]
  for (const l of lines.slice(1)) {
    out.push(l)
    const ind = /^\s*/.exec(l)?.[0].length ?? 0
    if (l.trim() !== '' && ind <= indent && /^\s*[}\])]/.test(l)) break
  }
  return out.join('\n')
}

/** Why an anchor does not hold against `source` (the file's text), or null when it does. */
export const checkAnchor = (token: Token, anchor: Anchor, source: string): string | null => {
  let scope = source
  for (const p of anchor.path) {
    const i = scope.indexOf(p)
    if (i === -1) return `block "${p}" not found in ${anchor.file}`
    scope = blockAt(scope, i)
  }
  const m = anchor.pattern.exec(scope)
  if (anchor.absent) return m ? `${anchor.pattern} now matches in ${anchor.file}${anchor.path.length ? ` (${anchor.path.join(' › ')})` : ''}: "${m[0]}"` : null
  if (!m) return `${anchor.pattern} no longer matches in ${anchor.file}${anchor.path.length ? ` (${anchor.path.join(' › ')})` : ''}`
  if (m.length > 1 && m[1] !== undefined) {
    const norm = (v: string | number): string => String(v).toLowerCase().replace(/\s+/g, '')
    if (norm(m[1]) !== norm(token.value)) return `${anchor.file} has ${m[1]}, the token has ${token.value}`
  }
  return null
}

/** A short hash of every token value. A mockup records the one it was drawn with. */
export const fingerprint = (tokens: Record<string, Token> = TOKENS): string =>
  crypto
    .createHash('sha256')
    .update(JSON.stringify(Object.entries(tokens).map(([k, v]) => [k, v.value])))
    .digest('hex')
    .slice(0, 12)
