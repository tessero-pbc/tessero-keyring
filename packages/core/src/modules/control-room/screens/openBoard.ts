import { Linking } from 'react-native'

/** The board, at the origin the service's DID document proves. High-risk requests are made there, with a passkey. */
export const openBoard = (origin: string | undefined) => {
  if (origin) void Linking.openURL(origin).catch(() => undefined)
}
