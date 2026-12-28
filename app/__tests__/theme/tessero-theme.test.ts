import { BrandColors, BrandFonts } from '@bifold/core'

import { themes } from '@/theme'
import { TesseroTheme, fontFor, remapColor } from '@/tessero-theme/theme'

import fs from 'fs'
import path from 'path'

import type { BrandTheme } from '../../../packages/core/src/brand/BrandConfig'

// The guide's colour rules are facts about the product's own pack, the one brands/active.json names. Under jest,
// @keyring/brand (and so BrandColors) is the tests' pack, so the guide's pairs read the active pack's theme directly.
const brandsDir = path.join(__dirname, '..', '..', '..', 'brands')
const activePack = JSON.parse(fs.readFileSync(path.join(brandsDir, 'active.json'), 'utf8')).brand
// eslint-disable-next-line @typescript-eslint/no-var-requires
const packTheme: BrandTheme = require(path.join(brandsDir, activePack, 'theme.ts')).theme
const Pack = { ...packTheme.palette, ...packTheme.derived, ...packTheme.status, ...packTheme.roles }

/** WCAG 2.x relative luminance of a #RRGGBB colour. */
const luminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const collectStrings = (value: unknown, out: string[] = []): string[] => {
  if (typeof value === 'string') out.push(value)
  else if (Array.isArray(value)) value.forEach((v) => collectStrings(v, out))
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => collectStrings(v, out))
  return out
}

describe('Tessero theme', () => {
  it('is the app theme', () => {
    expect(themes[0]).toBe(TesseroTheme)
    expect(TesseroTheme.themeName).toBe('tessero')
  })

  it('keeps no Keyring brand colour', () => {
    const keyring =
      /#(622C62|A349A4|4D7A8B|09465B|2E4953|6E121D|2B6073|F0E6F0|3399FF|010B13)\b|rgba?\(\s*98,\s*44,\s*98/i
    const hits = collectStrings(TesseroTheme).filter((s) => keyring.test(s))
    expect(hits).toEqual([])
  })

  it('uses only the bundled brand fonts', () => {
    const families = new Set<string>()
    const walk = (v: unknown) => {
      if (Array.isArray(v)) v.forEach(walk)
      else if (v && typeof v === 'object') {
        const o = v as Record<string, unknown>
        if (typeof o.fontFamily === 'string') families.add(o.fontFamily)
        Object.values(o).forEach(walk)
      }
    }
    walk(TesseroTheme)
    const brand: string[] = Object.values(BrandFonts)
    expect([...families].filter((f) => !brand.includes(f))).toEqual([])
    expect(families.has(BrandFonts.regular)).toBe(true)
    expect(families.has(BrandFonts.display)).toBe(true)
  })

  it('sets the palette from the brand tokens', () => {
    const { brand, grayscale, semantic } = TesseroTheme.ColorPalette
    expect(brand.primary).toBe(BrandColors.ink)
    expect(brand.primaryBackground).toBe(BrandColors.cream)
    expect(brand.link).toBe(BrandColors.orangeText)
    expect(grayscale.mediumGrey).toBe(BrandColors.mutedText)
    expect(semantic.focus).toBe(BrandColors.orangeText)
    expect(TesseroTheme.GradientTheme?.headerGradient.colors).toEqual([BrandColors.ink, BrandColors.ink])
  })

  // The text/background pairs the guide declares (docs/brand/README.md, "Contrast").
  it.each([
    ['ink on cream', Pack.ink, Pack.cream, 4.5],
    ['ink on white', Pack.ink, '#FFFFFF', 4.5],
    ['ink on tint', Pack.ink, Pack.tint, 4.5],
    ['cream on ink', Pack.cream, Pack.ink, 4.5],
    ['muted on ink', Pack.muted, Pack.ink, 4.5],
    ['orange on ink', Pack.orange, Pack.ink, 4.5],
    ['link on cream', Pack.orangeText, Pack.cream, 4.5],
    ['link on white', Pack.orangeText, '#FFFFFF', 4.5],
    ['muted text on cream', Pack.mutedText, Pack.cream, 4.5],
    ['muted text on white', Pack.mutedText, '#FFFFFF', 4.5],
    ['error on cream', Pack.error, Pack.cream, 4.5],
    ['success text on cream', Pack.successText, Pack.cream, 4.5],
    ['success icon on cream', Pack.successIcon, Pack.cream, 3],
    ['focus ring on cream', Pack.orangeText, Pack.cream, 3],
  ])('%s passes (>= %s)', (_name, fg, bg, min) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(min)
  })

  it('pairs that the guide forbids really fail', () => {
    expect(contrast(Pack.orange, Pack.cream)).toBeLessThan(3)
    expect(contrast(Pack.muted, Pack.cream)).toBeLessThan(3)
    expect(contrast(Pack.cream, Pack.orange)).toBeLessThan(3)
  })

  it('palette text pairs used by the theme pass AA', () => {
    const p = TesseroTheme.ColorPalette
    expect(contrast(p.brand.text, p.brand.primaryBackground)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(p.brand.buttonText, p.brand.primary)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(p.brand.headerText, BrandColors.ink)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(p.brand.link, p.brand.primaryBackground)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(p.notification.infoText, p.notification.info)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(p.brand.tabBarInactive, BrandColors.ink)).toBeGreaterThanOrEqual(4.5)
    const chat = TesseroTheme.ChatTheme as unknown as Record<string, { color?: string; backgroundColor?: string }>
    for (const side of ['Left', 'Right']) {
      const bubble = chat[`${side.toLowerCase()}Bubble`].backgroundColor as string
      expect(contrast(chat[`timeStyle${side}`].color as string, bubble)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(chat[`${side.toLowerCase()}Text`].color as string, bubble)).toBeGreaterThanOrEqual(4.5)
    }
  })
})

describe('remapColor', () => {
  it('maps hex case-insensitively and keeps rgba alpha', () => {
    expect(remapColor('#622c62')).toBe(BrandColors.ink)
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(BrandColors.ink.slice(i, i + 2), 16))
    expect(remapColor('rgba(98, 44, 98, 0.35)')).toBe(`rgba(${r}, ${g}, ${b}, 0.35)`)
    expect(remapColor('#D21E30')).toBe('#D21E30')
    expect(remapColor('center')).toBe('center')
  })
})

describe('fontFor', () => {
  it('picks the Plex face from family and weight', () => {
    expect(fontFor({ fontFamily: 'SourceSans3-Regular', fontWeight: 'bold' })).toBe(BrandFonts.semiBold)
    expect(fontFor({ fontFamily: 'SourceSans3-Bold' })).toBe(BrandFonts.semiBold)
    expect(fontFor({ fontWeight: '500' })).toBe(BrandFonts.medium)
    expect(fontFor({ fontFamily: 'SourceSans3-Regular', fontWeight: 'normal' })).toBe(BrandFonts.regular)
  })
})
