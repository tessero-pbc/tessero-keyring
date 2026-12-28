import type { BrandConfig } from '../../packages/core/src/brand/BrandConfig'

import values from './brand.json'
import { theme } from './theme'

// TO CONFIRM before anything reads it: links.storeUrls.ios is the App Store link app/src/constants.ts holds today
// (appleAppStoreUrl), copied unchanged. It appears to be the original app's listing, not Tessero Keyring's; the real
// listing is to be confirmed and set here.
export const brand: BrandConfig = { ...values, theme }
