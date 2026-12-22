// The Tessero pack's mockup tokens: where the app's theme (TesseroTheme, app/src/tessero-theme/theme.ts) changes the
// base tokens of scripts/plans/mockup-kit/tokens.ts, which this file's default export is handed. Values come from the
// pack's own theme (pack.colors, pack.theme.fonts); each token is anchored along the whole way to the screen:
//   - a colour or font: its value in brands/tessero/theme.ts (packColor, packFont), and the line that gives it this
//     role (a TesseroColorPalette entry, the KEYRING_TO_TESSERO swap, or an override);
//   - a size or shape: the base anchors into the Keyring theme that defines it, and no Tessero override of it.
// The tokens test checks every anchor; changing a value changes the mockup fingerprint.

const TT = 'app/src/tessero-theme/theme.ts'
const APP_THEME = 'app/src/theme.ts'
const KT = 'app/src/keyring-theme/theme.ts'
const HEADER = 'app/src/keyring-theme/components/GradientHeaderBackground.tsx'
const TABSTACK = 'packages/core/src/navigators/TabStack.tsx'

export default ({ at, none, t, pack, base, packColor, packFont }) => {
  const c = pack.colors
  const f = pack.theme.fonts
  /** A role in the Tessero palette. */
  const role = (group, line) => at(TT, ['export const TesseroColorPalette', `  ${group}: {`], line)
  /** A Keyring colour and the Tessero colour the theme swaps it for. */
  const swap = (from, to) => at(TT, ['export const KEYRING_TO_TESSERO'], new RegExp(`'${from}': BrandColors\\.${to},`))
  /** A Keyring colour the theme does not swap. */
  const kept = (from) => none(TT, ['export const KEYRING_TO_TESSERO'], new RegExp(`'${from}':`, 'i'))
  /** No Tessero override of `key` (a top-level part of the theme), so the Keyring value stands. */
  const noOverride = (key) => none(TT, ['export const TesseroOverrides'], new RegExp(`^  ${key}\\b`, 'm'))
  /** No Tessero override of one text style. */
  const noTextOverride = (style) => none(TT, ['export const TesseroOverrides', '  TextTheme: {'], new RegExp(`\\b${style}:`))
  /** A base token the theme leaves as it is: its anchors, and the anchor that says nothing overrides it. */
  const same = (name, ...extra) => t(base[name].value, ...base[name].anchors, ...extra)
  /** Text styles are moved to the pack's faces by weight (fontFor), and their fontWeight is dropped. */
  const toSemiBold = at(TT, ['export const fontFor'], /return BrandFonts\.semiBold/)

  return {
    // The theme the app runs: everything below is read through it.
    'theme.name': t('tessero', at(APP_THEME, [], /themes: ITheme\[\] = \[TesseroTheme\]/), at(TT, [], /TesseroThemeName = '(\w+)'/)),

    // Palette.
    'color.primary': t(c.ink, ...packColor(pack, 'ink'), role('brand', /\bprimary: BrandColors\.ink,/)),
    'color.secondary': t(c.ink, ...packColor(pack, 'ink'), role('brand', /\bsecondary: BrandColors\.ink,/)),
    'color.text': t(c.text, ...packColor(pack, 'text'), role('brand', /\btext: BrandColors\.text,/)),
    'color.link': t(c.link, ...packColor(pack, 'link'), role('brand', /\blink: BrandColors\.link,/)),
    'color.darkGrey': t(c.ink, ...packColor(pack, 'ink'), role('grayscale', /darkGrey: BrandColors\.ink,/)),
    'color.mediumGrey': t(c.mutedText, ...packColor(pack, 'mutedText'), role('grayscale', /mediumGrey: BrandColors\.mutedText,/)),
    'color.lightGrey': t(c.soft, ...packColor(pack, 'soft'), role('grayscale', /lightGrey: BrandColors\.soft,/)),
    'color.white': t('#FFFFFF', role('grayscale', /white: '(#[0-9A-Fa-f]{6})'/)),
    'color.background': t(c.cream, ...packColor(pack, 'cream'), role('brand', /primaryBackground: BrandColors\.cream,/)),
    'color.modalBackground': t(c.surface, ...packColor(pack, 'surface'), role('brand', /modalPrimaryBackground: BrandColors\.surface,/)),
    'color.error': t(c.error, ...packColor(pack, 'error'), role('semantic', /error: BrandColors\.error,/)),
    // The notification error colours are Keyring's, not swapped and not overridden.
    'notice.error.fill': same('notice.error.fill', kept('#FDF0F1')),
    'notice.error.border': same('notice.error.border', kept('#D21E30')),
    'notice.error.text': same('notice.error.text', kept('#4A0D15')),
    'notice.error.icon': same('notice.error.icon', kept('#D21E30')),

    // Type: the pack's faces by weight; large titles (headingOne) in the display face.
    'font.family': t(f.regular, ...packFont(pack, 'regular'), at(TT, ['export const fontFor'], /return BrandFonts\.regular/)),
    'font.semiBold': t(f.semiBold, ...packFont(pack, 'semiBold'), toSemiBold),
    'font.display': t(f.display, ...packFont(pack, 'display'), at(TT, [], /const display = \{ fontFamily: BrandFonts\.display,/)),
    'text.color': t(c.ink, ...packColor(pack, 'ink'), at(KT, ['export const TextTheme', 'normal: {'], /color: ColorPalette\.grayscale\.darkGrey,/), at(KT, [], /const NEUTRAL_CHARCOAL_GRAY = '#4A4A4A'/), swap('#4A4A4A', 'ink')),
    'text.normal.size': same('text.normal.size', noTextOverride('normal')),
    'text.headingOne.size': t(34, at(TT, ['export const TesseroOverrides', '  TextTheme: {'], /headingOne: \{ \.\.\.display, fontSize: (\d+)/)),
    'text.headingThree.size': same('text.headingThree.size', noTextOverride('headingThree')),
    'text.headingFour.size': same('text.headingFour.size', noTextOverride('headingFour')),
    'text.labelSubtitle.size': same('text.labelSubtitle.size', noTextOverride('labelSubtitle')),
    'text.headerTitle.size': same('text.headerTitle.size', none(TT, ['export const TesseroOverrides', 'headerTitle: {'], /fontSize/)),
    // The semi-bold face carries the weight (fontWeight is dropped); the kit's system-font title draws it as 'bold'.
    'text.headerTitle.weight': t('bold', toSemiBold, at(TT, ['export const TesseroOverrides', 'headerTitle: {'], /fontFamily: BrandFonts\.semiBold/)),
    'text.headerTitle.color': t(c.cream, ...packColor(pack, 'cream'), at(TT, ['export const TesseroOverrides', 'headerTitle: {'], /color: BrandColors\.cream/)),
    'text.headerTitle.font': t(f.semiBold, ...packFont(pack, 'semiBold'), at(TT, ['export const TesseroOverrides', 'headerTitle: {'], /fontFamily: BrandFonts\.semiBold/)),

    // Spacing.
    'space.md': same('space.md', noOverride('Spacing')),
    'space.lg': same('space.lg', noOverride('Spacing')),

    // Header: flat ink (GradientHeaderBackground draws the ink three times) behind a cream title.
    'header.fill': t(c.ink, ...packColor(pack, 'ink'), at(HEADER, [], /GRADIENT_COLORS = \[BrandColors\.ink, BrandColors\.ink, BrandColors\.ink\]/)),
    'header.text': t(c.cream, ...packColor(pack, 'cream'), role('brand', /headerIcon: BrandColors\.cream,/), role('brand', /headerText: BrandColors\.cream,/)),

    // Buttons (Button.tsx), built from the Keyring button styles with their colours swapped.
    'button.primary.fill': t(c.ink, ...packColor(pack, 'ink'), ...base['button.primary.fill'].anchors, noOverride('Buttons'), swap('#622C62', 'ink')),
    'button.primary.radius': same('button.primary.radius', noOverride('Buttons')),
    'button.primary.paddingVertical': same('button.primary.paddingVertical', noOverride('Buttons')),
    'button.text.lineHeight': same('button.text.lineHeight', noOverride('Buttons')),
    // White, not the pack's cream: the button styles are built from the Keyring palette, and whites are not swapped.
    'button.primary.text': same('button.primary.text', at(KT, ['export const BrandColors'], /buttonText: GrayscaleColors\.white,/), noOverride('Buttons'), kept('#FFFFFF')),
    'button.primary.textWeight': t('bold', toSemiBold, noOverride('Buttons')),
    'button.primary.shadowColor': t(c.ink, ...packColor(pack, 'ink'), at(KT, ['export const Buttons', '  primary: {'], /shadowColor: '#000000'/), noOverride('Buttons'), swap('#000000', 'ink')),
    'button.primary.shadowOffsetY': same('button.primary.shadowOffsetY', noOverride('Buttons')),
    'button.primary.shadowRadius': same('button.primary.shadowRadius', noOverride('Buttons')),
    'button.primary.shadowOpacity': same('button.primary.shadowOpacity', noOverride('Buttons')),
    'button.secondary.radius': same('button.secondary.radius', noOverride('Buttons')),
    'button.secondary.padding': same('button.secondary.padding', noOverride('Buttons')),
    'button.secondary.border': same('button.secondary.border', noOverride('Buttons')),
    'button.secondary.borderColor': t(c.ink, ...packColor(pack, 'ink'), ...base['button.secondary.borderColor'].anchors, noOverride('Buttons'), swap('#622C62', 'ink')),
    'button.secondary.text': t(c.ink, ...packColor(pack, 'ink'), ...base['button.secondary.text'].anchors, noOverride('Buttons'), swap('#622C62', 'ink')),
    'button.tertiary.padding': same('button.tertiary.padding', none(KT, ['export const Buttons'], /^  tertiary:/m), noOverride('Buttons')),

    // Tab bar: ink, with cream for the focused tab and muted for the rest.
    'tab.fill': t(c.ink, ...packColor(pack, 'ink'), at(TT, ['export const TesseroOverrides', '  TabTheme: {'], /tabBarStyle: \{ backgroundColor: BrandColors\.ink \}/)),
    'tab.active': t(c.cream, ...packColor(pack, 'cream'), at(TT, ['export const TesseroOverrides', '  TabTheme: {'], /tabBarActiveTintColor: BrandColors\.cream,/)),
    'tab.inactive': t(c.muted, ...packColor(pack, 'muted'), at(TT, ['export const TesseroOverrides', '  TabTheme: {'], /tabBarInactiveTintColor: BrandColors\.muted,/)),
    // Labels are one face: TabStack's focused fontWeight is dropped with the rest, so the focused tab differs by colour.
    'tab.label.font': t(f.regular, ...packFont(pack, 'regular'), at(KT, ['export const TabTheme', 'tabBarTextStyle: {'], /fontWeight: 'normal',/), at(TABSTACK, [], /fontWeight: focused \? TextTheme\.bold\.fontWeight : TextTheme\.normal\.fontWeight/), at(TT, ['export const remapThemeValue'], /delete out\.fontWeight/)),
  }
}
