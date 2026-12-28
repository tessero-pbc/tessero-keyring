import { TesseroTheme } from '@/tessero-theme/theme'
import { ITheme } from '@bifold/core'

// The Tessero theme is the only one. App.tsx still asks for the Keyring theme's name by default; ThemeProvider falls
// back to the first theme when the name is not in this list, so that request lands here. See docs/brand/README.md.
export const themes: ITheme[] = [TesseroTheme]
