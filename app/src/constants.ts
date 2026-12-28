export const autoDisableRemoteLoggingIntervalInMinutes = 60
// Remote logging is a developer's tool. A release build gets no endpoint and no switch: the legal texts and the
// store forms say nothing is sent (docs/legal/data-map-and-retention.md, section 6).
export const isRemoteLoggingAvailable = (): boolean => __DEV__
export const hitSlop = { top: 44, bottom: 44, left: 44, right: 44 }

// Reserved AppError status codes (see src/errors/errorRegistry.ts)
export const UNKNOWN_APP_ERROR_STATUS_CODE = 9999
export const FATAL_UNRECOVERABLE_ERROR_STATUS_CODE = 9998
export const appleAppStoreUrl = 'https://apps.apple.com/ca/app/keyring-wallet/id1587380443'
export const googlePlayStoreUrl = 'https://play.google.com/store/apps/details?id=network.tessero.openvti.keyring'
export const appHelpUrl = 'https://keyring.tessero.network/help'

export const KeyRingThemeNames = {
  KeyRing: 'keyring',
} as const
