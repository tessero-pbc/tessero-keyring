/**
 * The app theme's composed text pairs, measured on the product's own pack.
 *
 * Every other suite reads @keyring/brand as the tests' pack, so a contrast test there measures the tests' colours.
 * Here @keyring/brand is the pack brands/active.json names, the one the app is built with, so a change to that pack's
 * theme.ts has its composed pairs (header, links, tab bar, chat bubbles) checked too.
 */
import { BrandColors } from '@bifold/core'
import { render } from '@testing-library/react-native'
import React from 'react'

import GradientHeaderBackground from '../../src/keyring-theme/components/GradientHeaderBackground'
import { themes } from '../../src/theme'

jest.mock('@keyring/brand', () => {
  const { brand: active } = jest.requireActual('../../../brands/active.json')
  return jest.requireActual(`../../../brands/${active}`)
})

const channel = (value: number) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((at) => channel(parseInt(hex.slice(at, at + 2), 16) / 255))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}
const between = (a: string, b: string, at: number) =>
  '#' +
  [1, 3, 5]
    .map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - at) + parseInt(b.slice(i, i + 2), 16) * at))
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('')

test("CONTROL: the tokens here are the product pack's, not the tests' pack", () => {
  const { brand: active } = jest.requireActual('../../../brands/active.json')
  const product = jest.requireActual(`../../../brands/${active}/theme`).theme
  const tests = jest.requireActual('../../../brands/test/theme').theme
  expect(BrandColors.ink).toBe(product.palette.ink)
  expect(BrandColors.ink).not.toBe(tests.palette.ink)
})

test('the theme text pairs pass AA on the product pack', () => {
  const p = themes[0].ColorPalette
  expect(contrast(p.brand.text, p.brand.primaryBackground)).toBeGreaterThanOrEqual(4.5)
  expect(contrast(p.brand.buttonText, p.brand.primary)).toBeGreaterThanOrEqual(4.5)
  expect(contrast(p.brand.headerText, BrandColors.ink)).toBeGreaterThanOrEqual(4.5)
  expect(contrast(p.brand.link, p.brand.primaryBackground)).toBeGreaterThanOrEqual(4.5)
  expect(contrast(p.notification.infoText, p.notification.info)).toBeGreaterThanOrEqual(4.5)
  expect(contrast(p.brand.tabBarInactive, BrandColors.ink)).toBeGreaterThanOrEqual(4.5)
  const chat = themes[0].ChatTheme as unknown as Record<string, { color?: string; backgroundColor?: string }>
  for (const side of ['Left', 'Right']) {
    const bubble = chat[`${side.toLowerCase()}Bubble`].backgroundColor as string
    expect(contrast(chat[`timeStyle${side}`].color as string, bubble)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(chat[`${side.toLowerCase()}Text`].color as string, bubble)).toBeGreaterThanOrEqual(4.5)
  }
})

test("the header's small words can be read on every part of its gradient, on the product pack", () => {
  const tree = render(<GradientHeaderBackground />)
  const colors = tree.UNSAFE_root.findAll((n) => Array.isArray(n.props.colors))[0].props.colors as string[]
  expect(colors.length).toBeGreaterThan(1)
  const headerText = themes[0].ColorPalette.brand.headerText
  for (let i = 0; i + 1 < colors.length; i++)
    for (let at = 0; at <= 1; at += 0.1)
      expect(contrast(headerText, between(colors[i], colors[i + 1], at))).toBeGreaterThanOrEqual(4.5)
})
