import type { BrandTheme } from '../../packages/core/src/brand/BrandConfig'

// Tessero Keyring's colours and fonts, moved unchanged from packages/core/src/brand-tokens.ts on release/tessero
// (the Tessero brand tokens) under the shared token names. The brand guide is docs/brand/README.md.
export const theme: BrandTheme = {
  palette: {
    ink: '#1E1A16', // text, headers and primary fills
    cream: '#FAF7F2', // the light ground
    soft: '#E2DBCE', // dividers on cream
    muted: '#B4A897', // secondary text on ink only (fails on cream: 2.19:1)
    orange: '#E07B4C', // the accent: fills and marks, never small text on cream
    seam: '#3A332C', // borders on ink
  },
  derived: {
    orangeText: '#B4542A', // the accent as text or a link on cream
    mutedText: '#75695B', // secondary text on cream
    tint: '#EFE8DC', // a tint behind ink text: cards, info banners, selected rows (not under mutedText: 4.39:1)
    darkSurface: '#2B2621', // a raised surface on ink
  },
  status: {
    error: '#D21E30',
    successIcon: '#2E8540',
    successText: '#2A7A3B',
  },
  roles: {
    background: '#FAF7F2', // palette.cream
    surface: '#FFFFFF',
    text: '#1E1A16', // palette.ink
    textMuted: '#75695B', // derived.mutedText
    link: '#B4542A', // derived.orangeText
    primary: '#1E1A16', // palette.ink
    onPrimary: '#FAF7F2', // palette.cream
    line: '#E2DBCE', // palette.soft
  },
  fonts: {
    regular: 'IBMPlexSans', // IBM Plex Sans 400: body text
    medium: 'IBMPlexSans-Medm', // IBM Plex Sans 500: labels, buttons
    semiBold: 'IBMPlexSans-SmBld', // IBM Plex Sans 600: titles and emphasis (the brand has no 700)
    display: 'Newsreader16pt-Regular', // Newsreader 400, 16 pt optical cut: large titles only, 24 px and up
  },
}
