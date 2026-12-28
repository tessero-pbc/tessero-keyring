/**
 * The Tessero theme ("Ink and cream"): the app's look for Tessero builds.
 *
 * It is built FROM the Keyring theme (`app/src/keyring-theme/theme.ts`) rather than as a copy of it, so layout,
 * sizes and any upstream change to that theme still flow through:
 *
 * 1. every Keyring colour in the built Keyring theme is swapped for its Tessero role (`KEYRING_TO_TESSERO`);
 * 2. every text style is moved to IBM Plex Sans, picking the face from its weight (`fontFor`), because Android
 *    ignores `fontWeight` for a custom family;
 * 3. the few places where the brand differs in more than colour (palette, display titles, header, tab bar, logos)
 *    are set explicitly in `TesseroOverrides`.
 *
 * Brand values come from `BrandColors`/`BrandFonts` in `@bifold/core` (packages/core/src/brand-tokens.ts). The guide
 * is docs/brand/README.md.
 */
import { BrandColors, BrandFonts, IColorPalette, ITheme } from '@bifold/core'
import React from 'react'

import TesseroLockup from '@assets/img/tessero-logo-with-name.svg'
import { KeyRingTheme } from '@keyring-theme/theme'

export const TesseroThemeName = 'tessero'

/** rgba() with the given alpha, from a #RRGGBB hex. */
export const withAlpha = (hex: string, alpha: number): string =>
  `rgba(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)}, ${alpha})`

/**
 * Keyring colour (upper-case hex, or the `r, g, b` of an rgba()) → Tessero colour. Anything not listed (whites,
 * status colours, including the warning amber #EFB243, and the warning and error tints) is kept: orange is not a
 * status colour.
 */
export const KEYRING_TO_TESSERO: Record<string, string> = {
  // Keyring purples and blues → ink and its derived shades.
  '#622C62': BrandColors.ink,
  '#A349A4': BrandColors.ink,
  '#4D7A8B': BrandColors.ink,
  '#09465B': BrandColors.ink,
  '#2E4953': BrandColors.ink,
  '#6E121D': BrandColors.ink,
  '#2B6073': BrandColors.seam,
  '#F0E6F0': BrandColors.tint,
  '#3399FF': BrandColors.orangeText,
  // Keyring neutrals → warm neutrals.
  '#010B13': BrandColors.ink,
  '#000000': BrandColors.ink,
  '#4A4A4A': BrandColors.ink,
  '#333333': BrandColors.ink,
  '#666666': BrandColors.mutedText,
  '#888888': BrandColors.mutedText,
  '#D3D3D3': BrandColors.soft,
  '#D9D9D9': BrandColors.soft,
  '#F5F5F5': BrandColors.cream,
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype

/** Deep merge into a new object; arrays and non-plain values from `over` replace what is in `base`. */
export const deepMerge = <T>(base: T, over: unknown): T => {
  if (!isPlainObject(base) || !isPlainObject(over)) return (over === undefined ? base : over) as T
  const out: Record<string, unknown> = { ...base }
  for (const [key, v] of Object.entries(over)) out[key] = deepMerge(out[key], v)
  return out as T
}

const rgbKey = (hex: string): string =>
  `${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)}`

const RGB_TO_TESSERO: Record<string, string> = Object.fromEntries(
  Object.entries(KEYRING_TO_TESSERO).map(([from, to]) => [rgbKey(from), to])
)

/** The Tessero colour for one colour value, or the value unchanged. */
export const remapColor = (value: string): string => {
  const hex = value.trim().toUpperCase()
  if (KEYRING_TO_TESSERO[hex]) return KEYRING_TO_TESSERO[hex]
  const rgba = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(value.trim())
  if (rgba) {
    const target = RGB_TO_TESSERO[`${rgba[1]},${rgba[2]},${rgba[3]}`]
    if (target) return rgba[4] === undefined ? target : withAlpha(target, Number(rgba[4]))
  }
  return value
}

/** The Plex face for a text style, from its family and weight (the brand's heaviest weight is 600). */
export const fontFor = (style: { fontFamily?: unknown; fontWeight?: unknown }): string => {
  const family = typeof style.fontFamily === 'string' ? style.fontFamily : ''
  const weight = String(style.fontWeight ?? '')
  if (/Bold|Semibold/i.test(family) || ['bold', '600', '700', '800', '900'].includes(weight)) return BrandFonts.semiBold
  if (/Medium/i.test(family) || weight === '500') return BrandFonts.medium
  return BrandFonts.regular
}

const isTextStyle = (o: Record<string, unknown>): boolean =>
  'fontFamily' in o || ('fontSize' in o && ('fontWeight' in o || 'color' in o))

/**
 * Walk a built theme: swap colours, and move text styles onto Plex (dropping `fontWeight`, which each Plex face
 * already carries). Functions and React components (the SVG assets) are left as they are.
 */
export const remapThemeValue = (value: unknown): unknown => {
  if (typeof value === 'string') return remapColor(value)
  if (Array.isArray(value)) return value.map(remapThemeValue)
  if (!isPlainObject(value)) return value
  const source = value
  const out: Record<string, unknown> = {}
  for (const [key, v] of Object.entries(source)) {
    // Image sources (require() ids, uri objects) and non-style strings are not colours.
    out[key] = key === 'src' || key === 'themeName' ? v : remapThemeValue(v)
  }
  if (isTextStyle(source) && source.fontFamily !== BrandFonts.display) {
    out.fontFamily = fontFor(source)
    delete out.fontWeight
  }
  return out
}

/** The full Tessero palette (docs/brand/README.md, "Colour tokens in the app"). */
export const TesseroColorPalette: IColorPalette = deepMerge(KeyRingTheme.ColorPalette, {
  brand: {
    primary: BrandColors.ink,
    primaryDisabled: withAlpha(BrandColors.ink, 0.35),
    secondary: BrandColors.ink,
    secondaryDisabled: withAlpha(BrandColors.ink, 0.35),
    tertiary: BrandColors.seam,
    tertiaryDisabled: withAlpha(BrandColors.seam, 0.35),
    primaryLight: BrandColors.tint,
    highlight: BrandColors.orange,
    primaryBackground: BrandColors.cream,
    secondaryBackground: BrandColors.cream,
    tertiaryBackground: BrandColors.ink,
    modalPrimary: BrandColors.ink,
    modalSecondary: BrandColors.surface,
    modalTertiary: BrandColors.seam,
    modalPrimaryBackground: BrandColors.surface,
    modalSecondaryBackground: BrandColors.cream,
    modalTertiaryBackground: BrandColors.surface,
    modalIcon: BrandColors.ink,
    link: BrandColors.link,
    credentialLink: BrandColors.link,
    unorderedList: BrandColors.ink,
    unorderedListModal: BrandColors.ink,
    text: BrandColors.text,
    icon: BrandColors.ink,
    headerIcon: BrandColors.cream,
    headerText: BrandColors.cream,
    buttonText: BrandColors.onPrimary,
    tabBarInactive: BrandColors.muted,
    credentialCardPlaceholderBackground: BrandColors.cream,
    credentialCardStatusBadgeErrorIcon: BrandColors.ink,
    credentialCardStatusBadgeWarningIcon: BrandColors.ink,
    loadingIcon: BrandColors.cream,
  },
  semantic: {
    error: BrandColors.error,
    success: BrandColors.successIcon,
    focus: BrandColors.orangeText,
  },
  notification: {
    info: BrandColors.tint,
    infoBorder: BrandColors.soft,
    infoIcon: BrandColors.ink,
    infoText: BrandColors.ink,
  },
  grayscale: {
    black: BrandColors.ink,
    darkGrey: BrandColors.ink,
    mediumGrey: BrandColors.mutedText,
    lightGrey: BrandColors.soft,
    veryLightGrey: BrandColors.cream,
    white: '#FFFFFF',
  },
})

const display = { fontFamily: BrandFonts.display, fontWeight: 'normal' as const }

const remapped = remapThemeValue(KeyRingTheme) as ITheme

/** Where Tessero differs from "Keyring with its colours swapped". */
export const TesseroOverrides = {
  themeName: TesseroThemeName,
  ColorPalette: TesseroColorPalette,
  TextTheme: {
    // Newsreader for large titles only (24 px and up); its single weight is 400.
    headingOne: { ...display, fontSize: 34 },
    headingTwo: { ...display, fontSize: 30 },
    modalHeadingOne: { ...display, fontSize: 34 },
    headerTitle: { fontFamily: BrandFonts.semiBold, color: BrandColors.cream },
  },
  HomeTheme: { welcomeHeader: { ...display, fontSize: 34 } },
  OnboardingTheme: {
    container: { backgroundColor: BrandColors.cream },
    headerText: { ...display, fontSize: 30, color: BrandColors.ink },
    bodyText: { color: BrandColors.ink },
    pagerDotActive: { color: BrandColors.ink },
    pagerDotInactive: { color: BrandColors.soft },
    pagerNavigationButton: { color: BrandColors.ink, fontFamily: BrandFonts.semiBold },
  },
  TabTheme: {
    tabBarStyle: { backgroundColor: BrandColors.ink },
    tabBarActiveTintColor: BrandColors.cream,
    tabBarInactiveTintColor: BrandColors.muted,
    tabBarSecondaryBackgroundColor: BrandColors.ink,
  },
  ChatTheme: {
    // The other person's bubble: tint with ink text; mine: ink with cream text.
    leftBubble: { backgroundColor: BrandColors.tint },
    rightBubble: { backgroundColor: BrandColors.ink },
    // Timestamps sit inside the bubbles: muted on ink (7.40:1), seam on the tint (mutedText there is only 4.39:1).
    timeStyleRight: { color: BrandColors.muted },
    timeStyleLeft: { color: BrandColors.seam },
  },
  SettingsTheme: { groupBackground: BrandColors.surface },
  PINInputTheme: { focussedCell: { borderColor: BrandColors.orangeText } },
  LoadingTheme: { backgroundColor: BrandColors.ink },
  GradientTheme: {
    headerGradient: {
      // A flat ink header: no gradients in the brand.
      colors: [BrandColors.ink, BrandColors.ink],
      locations: [0, 1],
    },
  },
  Assets: {
    img: {
      logoPrimary: { src: require('@assets/img/tessero-logo.png'), aspectRatio: 256 / 234 },
      // Shown on the ink loading screen, so the cream lockup.
      logoSecondary: { src: require('@assets/img/tessero-logo-light.png'), aspectRatio: 256 / 234 },
    },
    svg: { logo: TesseroLockup as React.FC },
  },
}

export const TesseroTheme: ITheme = deepMerge(remapped, TesseroOverrides)
