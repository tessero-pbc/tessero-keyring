// tokens.ts — the Tessero Keyring theme values plan mockups are drawn with (docs/plans/CLAUDE.md, "Diagrams and mockups").
//
// Each token is the value the app renders, plus anchors: the source file, the blocks to step into, and a pattern
// that must match there. A pattern with a capture group must capture exactly the token's value; one without (an
// alias such as `primary: BrandColors.ink`) must simply still be there; one marked `absent` must not match (no
// override has appeared that would change the value). `tokens.test.ts` checks every anchor against the real
// source, so a theme change fails the test until this file is updated, and updating it changes `fingerprint()`,
// which check-plans.ts uses to flag every mockup drawn with the old values.
//
// The app's theme is `TesseroTheme` (app/src/theme.ts): the older Keyring theme (app/src/keyring-theme) with each
// colour swapped for its Tessero role, each text style moved to IBM Plex Sans by weight, and a few explicit
// overrides (app/src/tessero-theme/theme.ts). So a value is anchored along the whole way to the screen:
//   - a brand colour or font: its definition in packages/core/src/brand-tokens.ts, and the line that gives it
//     this role (an override, the KEYRING_TO_TESSERO swap, or a component's own use of BrandColors/BrandFonts);
//   - a size or shape: the Keyring theme that defines it, and no Tessero override of it.
// The values are snapshots rather than an evaluated theme because building the theme needs React Native to load.
// Tessero Keyring has one theme, light; there is no dark variant.

import crypto from 'node:crypto'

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

const KT = 'app/src/keyring-theme/theme.ts'
const TT = 'app/src/tessero-theme/theme.ts'
const APP_THEME = 'app/src/theme.ts'
const BRAND = 'packages/core/src/brand-tokens.ts'
const HEADER = 'app/src/keyring-theme/components/GradientHeaderBackground.tsx'
const CARD = 'packages/core/src/modules/vrc/components/ContactCard.tsx'
const LAYERS = 'packages/core/src/modules/vrc/components/RelationshipLayers.tsx'
const SHEET = 'packages/core/src/components/listItems/DeleteChatSheet.tsx'
const BT = 'packages/core/src/theme.ts'
const INFOBOX = 'packages/core/src/components/misc/InfoBox.tsx'
const TABSTACK = 'packages/core/src/navigators/TabStack.tsx'
const BIFOLD_EN = 'packages/core/src/localization/en/en.json'
const APP_EN = 'app/src/localization/en/index.ts'

const at = (file: string, path: string[], pattern: RegExp): Anchor => ({ file, path, pattern })
const none = (file: string, path: string[], pattern: RegExp): Anchor => ({ file, path, pattern, absent: true })
const t = (value: string | number, ...anchors: Anchor[]): Token => ({ value, anchors })

const HEX = "'(#[0-9A-Fa-f]{6})'"
const PALETTE = ['export const BrandPalette']
const DERIVED = ['export const BrandDerived']
/** A colour's definition in brand-tokens.ts. */
const brand = (block: string[], name: string): Anchor => at(BRAND, block, new RegExp(`\\b${name}: ${HEX}`))
const INK = brand(PALETTE, 'ink')
const CREAM = brand(PALETTE, 'cream')
const SOFT = brand(PALETTE, 'soft')
const MUTED = brand(PALETTE, 'muted')
const MUTED_TEXT = brand(DERIVED, 'mutedText')
const ERROR = brand(['export const BrandStatus'], 'error')
/** A role in the Tessero palette (`TesseroColorPalette`). */
const role = (group: 'brand' | 'semantic' | 'grayscale', line: RegExp): Anchor => at(TT, ['export const TesseroColorPalette', `  ${group}: {`], line)
/** A Keyring colour and the Tessero colour the theme swaps it for. */
const swap = (from: string, to: string): Anchor => at(TT, ['export const KEYRING_TO_TESSERO'], new RegExp(`'${from}': BrandColors\\.${to},`))
/** A Keyring colour the theme does not swap. */
const kept = (from: string): Anchor => none(TT, ['export const KEYRING_TO_TESSERO'], new RegExp(`'${from}':`, 'i'))
/** No explicit Tessero override of `key` (a top-level part of the theme), so the Keyring value stands. */
const noOverride = (key: string): Anchor => none(TT, ['export const TesseroOverrides'], new RegExp(`^  ${key}\\b`, 'm'))
/** No Tessero override of one text style. */
const noTextOverride = (style: string): Anchor => none(TT, ['export const TesseroOverrides', '  TextTheme: {'], new RegExp(`\\b${style}:`))
/** A size or shape from a Keyring theme block, which Tessero leaves as it is. */
const keyring = (key: string, path: string[], pattern: RegExp): Anchor[] => [at(KT, path, pattern), noOverride(key)]
const textSize = (style: string): Anchor[] => [at(KT, ['export const TextTheme', `  ${style}: {`], /fontSize: (\d+)/), noTextOverride(style)]
const button = (block: string, pattern: RegExp): Anchor[] => keyring('Buttons', ['export const Buttons', `  ${block}: {`], pattern)

export const THEME = 'light' as const

export const TOKENS = {
  // The theme the app runs: everything below is read through it.
  'theme.name': t('tessero', at(APP_THEME, [], /themes: ITheme\[\] = \[TesseroTheme\]/), at(TT, [], /TesseroThemeName = '(\w+)'/)),

  // Palette.
  'color.primary': t('#1E1A16', INK, role('brand', /\bprimary: BrandColors\.ink,/)),
  'color.secondary': t('#1E1A16', INK, role('brand', /\bsecondary: BrandColors\.ink,/)),
  'color.text': t('#1E1A16', INK, role('brand', /\btext: BrandColors\.text,/), at(BRAND, ['export const BrandColors'], /\btext: BrandPalette\.ink,/)),
  'color.link': t('#B4542A', brand(DERIVED, 'orangeText'), role('brand', /\blink: BrandColors\.link,/), at(BRAND, ['export const BrandColors'], /\blink: BrandDerived\.orangeText,/)),
  'color.darkGrey': t('#1E1A16', INK, role('grayscale', /darkGrey: BrandColors\.ink,/)),
  'color.mediumGrey': t('#75695B', MUTED_TEXT, role('grayscale', /mediumGrey: BrandColors\.mutedText,/)),
  'color.lightGrey': t('#E2DBCE', SOFT, role('grayscale', /lightGrey: BrandColors\.soft,/)),
  'color.white': t('#FFFFFF', role('grayscale', new RegExp(`white: ${HEX}`))),
  'color.background': t('#FAF7F2', CREAM, role('brand', /primaryBackground: BrandColors\.cream,/)),
  'color.modalBackground': t('#FFFFFF', at(BRAND, ['export const BrandColors'], new RegExp(`surface: ${HEX}`)), role('brand', /modalPrimaryBackground: BrandColors\.surface,/)),
  'color.error': t('#D21E30', ERROR, role('semantic', /error: BrandColors\.error,/)),
  // The notification error colours are Keyring's, not swapped and not overridden.
  'notice.error.fill': t('#FDF0F1', at(KT, ['export const NotificationColors'], new RegExp(`\\berror: ${HEX}`)), kept('#FDF0F1')),
  'notice.error.border': t('#D21E30', at(KT, [], new RegExp(`const BRIGHT_CRIMSON = ${HEX}`)), at(KT, ['export const NotificationColors'], /errorBorder: BRIGHT_CRIMSON,/), kept('#D21E30')),
  'notice.error.text': t('#4A0D15', at(KT, ['export const NotificationColors'], new RegExp(`errorText: ${HEX}`)), kept('#4A0D15')),

  // Type. Plex Sans by weight; the large titles (headingOne) are Newsreader. No fontWeight: each face is its own name.
  'font.family': t('IBMPlexSans', at(BRAND, ['export const BrandFonts'], /regular: '([\w-]+)'/), at(TT, ['export const fontFor'], /return BrandFonts\.regular/)),
  'font.semiBold': t('IBMPlexSans-SmBld', at(BRAND, ['export const BrandFonts'], /semiBold: '([\w-]+)'/), at(TT, ['export const fontFor'], /return BrandFonts\.semiBold/)),
  'font.display': t('Newsreader16pt-Regular', at(BRAND, ['export const BrandFonts'], /display: '([\w-]+)'/), at(TT, [], /const display = \{ fontFamily: BrandFonts\.display,/)),
  'text.color': t('#1E1A16', INK, at(KT, ['export const TextTheme', 'normal: {'], /color: ColorPalette\.grayscale\.darkGrey,/), at(KT, [], /const NEUTRAL_CHARCOAL_GRAY = '#4A4A4A'/), swap('#4A4A4A', 'ink')),
  'text.normal.size': t(18, ...textSize('normal')),
  'text.headingOne.size': t(34, at(TT, ['export const TesseroOverrides', '  TextTheme: {'], /headingOne: \{ \.\.\.display, fontSize: (\d+)/)),
  'text.headingThree.size': t(26, ...textSize('headingThree')),
  'text.headingFour.size': t(21, ...textSize('headingFour')),
  'text.labelSubtitle.size': t(14, ...textSize('labelSubtitle')),
  'text.headerTitle.size': t(20, at(KT, ['export const TextTheme', 'headerTitle: {'], /fontSize: (\d+)/), none(TT, ['export const TesseroOverrides', 'headerTitle: {'], /fontSize/)),
  'text.headerTitle.color': t('#FAF7F2', CREAM, at(TT, ['export const TesseroOverrides', 'headerTitle: {'], /color: BrandColors\.cream/)),
  'text.headerTitle.font': t('IBMPlexSans-SmBld', at(BRAND, ['export const BrandFonts'], /semiBold: '([\w-]+)'/), at(TT, ['export const TesseroOverrides', 'headerTitle: {'], /fontFamily: BrandFonts\.semiBold/)),

  // Spacing (ScreenWrapper pads with md).
  'space.md': t(16, ...keyring('Spacing', ['export const Spacing'], /md: (\d+)/)),
  'space.lg': t(24, ...keyring('Spacing', ['export const Spacing'], /lg: (\d+)/)),

  // Header: flat ink (GradientHeaderBackground draws one colour three times) behind a cream HeaderTitle.
  'header.fill': t('#1E1A16', INK, at(HEADER, [], /GRADIENT_COLORS = \[BrandColors\.ink, BrandColors\.ink, BrandColors\.ink\]/)),
  'header.text': t('#FAF7F2', CREAM, role('brand', /headerIcon: BrandColors\.cream,/), role('brand', /headerText: BrandColors\.cream,/)),

  // Buttons (Button.tsx). Heights follow from padding + lineHeight 24 (+ border).
  'button.primary.fill': t('#1E1A16', INK, ...button('primary', /backgroundColor: ColorPalette\.brand\.primary,/), at(KT, [], /const BRAND_PURPLE = '#622C62'/), swap('#622C62', 'ink')),
  'button.primary.radius': t(10, ...button('primary', /borderRadius: (\d+)/)),
  'button.primary.paddingVertical': t(12, ...button('primary', /paddingVertical: (\d+)/)),
  'button.text.lineHeight': t(24, ...button('primaryText', /lineHeight: (\d+)/)),
  // White, not the palette's cream: the button styles are built from Keyring's palette, and whites are not swapped.
  'button.primary.text': t('#FFFFFF', ...button('primaryText', /color: ColorPalette\.brand\.buttonText,/), at(KT, ['export const BrandColors'], /buttonText: GrayscaleColors\.white,/), at(KT, ['export const GrayscaleColors'], new RegExp(`white: ${HEX}`)), kept('#FFFFFF')),
  'button.primary.shadowColor': t('#1E1A16', INK, ...button('primary', /shadowColor: '#000000'/), swap('#000000', 'ink')),
  'button.primary.shadowOffsetY': t(4, ...button('primary', /shadowOffset: \{ width: 0, height: (\d+) \}/)),
  'button.primary.shadowRadius': t(4, ...button('primary', /shadowRadius: (\d+)/)),
  'button.primary.shadowOpacity': t(0.15, ...button('primary', /shadowOpacity: ([\d.]+)/)),
  'button.secondary.radius': t(10, ...button('secondary', /borderRadius: (\d+)/)),
  'button.secondary.padding': t(16, ...button('secondary', /padding: (\d+)/)),
  'button.secondary.border': t(2, ...button('secondary', /borderWidth: (\d+)/)),
  'button.secondary.borderColor': t('#1E1A16', INK, ...button('secondary', /borderColor: ColorPalette\.brand\.primary,/), swap('#622C62', 'ink')),
  'button.secondary.text': t('#1E1A16', INK, ...button('secondaryText', /color: ColorPalette\.brand\.primary,/), swap('#622C62', 'ink')),
  'button.tertiary.padding': t(16, at(BT, ['tertiary: {'], /padding: (\d+)/), none(KT, ['export const Buttons'], /^  tertiary:/m), noOverride('Buttons')),

  // Contact card (ContactCard): the list row shape used for people and phones. Its styles are its own.
  'card.fill': t('#FAF7F2', CREAM, at(BRAND, ['export const BrandColors'], /background: BrandPalette\.cream,/), at(CARD, [], /const CARD_BG = BrandColors\.background\b/)),
  'card.border': t('rgba(170, 170, 170, 0.4)', at(CARD, [], /const CARD_BORDER = '(rgba\([^)]*\))'/)),
  'card.avatar': t('#EFE8DC', brand(DERIVED, 'tint'), at(CARD, [], /const AVATAR_BG = BrandColors\.tint\b/)),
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

  // Tab bar (TabTheme; TabStack.tsx draws a 20-24 icon over a 14 label).
  'tab.fill': t('#1E1A16', INK, at(TT, ['export const TesseroOverrides', 'TabTheme: {'], /tabBarStyle: \{ backgroundColor: BrandColors\.ink \}/)),
  'tab.height': t(55, at(KT, ['export const TabTheme', 'tabBarStyle: {'], /height: (\d+)/), none(TT, ['export const TesseroOverrides', 'TabTheme: {'], /height:/)),
  'tab.active': t('#FAF7F2', CREAM, at(TT, ['export const TesseroOverrides', 'TabTheme: {'], /tabBarActiveTintColor: BrandColors\.cream,/)),
  'tab.inactive': t('#B4A897', MUTED, at(TT, ['export const TesseroOverrides', 'TabTheme: {'], /tabBarInactiveTintColor: BrandColors\.muted,/)),
  'tab.label.size': t(14, at(KT, ['export const TextTheme', '  label: {'], /fontSize: (\d+)/), at(KT, ['export const TabTheme', 'tabBarTextStyle: {'], /\.\.\.TextTheme\.label,/), noTextOverride('label')),
  // The focused label is not bolder: TabStack takes TextTheme.bold.fontWeight, which the Tessero theme removes, and
  // the family comes from tabBarTextStyle (weight 'normal', so Plex Regular).
  'tab.label.font': t('IBMPlexSans', at(BRAND, ['export const BrandFonts'], /regular: '([\w-]+)'/), at(KT, ['export const TabTheme', 'tabBarTextStyle: {'], /fontWeight: 'normal',/), at(TABSTACK, [], /fontWeight: focused \? TextTheme\.bold\.fontWeight : TextTheme\.normal\.fontWeight/), at(TT, ['export const remapThemeValue'], /delete out\.fontWeight/)),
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
  'notice.error.icon': t('#D21E30', at(KT, [], new RegExp(`const BRIGHT_CRIMSON = ${HEX}`)), at(KT, ['export const NotificationColors'], /errorIcon: BRIGHT_CRIMSON,/), kept('#D21E30')),

  // Bottom sheet (DeleteChatSheet inside SafeAreaModal).
  'sheet.backdrop': t('rgba(1,11,19,0.42)', at(SHEET, ['back: {'], /backgroundColor: '(rgba\([^)]*\))'/)),
  'sheet.radius': t(20, at(SHEET, ['sheet: {'], /borderTopLeftRadius: (\d+)/)),
  'sheet.padding': t(20, at(SHEET, ['sheet: {'], /padding: (\d+)/)),
  'sheet.gap': t(14, at(SHEET, ['sheet: {'], /gap: (\d+)/)),
} satisfies Record<string, Token>

export type TokenName = keyof typeof TOKENS

/** A token's value. */
export const tok = <N extends TokenName>(name: N): (typeof TOKENS)[N]['value'] => TOKENS[name].value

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
  const where = `${anchor.file}${anchor.path.length ? ` (${anchor.path.join(' › ')})` : ''}`
  if (anchor.absent) return m ? `${anchor.pattern} now matches in ${where}: it changes this value` : null
  if (!m) return `${anchor.pattern} no longer matches in ${where}`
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
