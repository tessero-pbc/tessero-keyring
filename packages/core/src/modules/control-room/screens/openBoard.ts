import { Linking } from 'react-native'

/** The board's own addresses (service `isBoardPath`). Nothing the service sends goes into the URL. */
export type BoardPath = '/agents' | '/now' | '/queue'

/**
 * The board, at the origin the service's DID document proves. High-risk requests are made there, with a passkey.
 * False when it could not be opened.
 */
export const openBoard = (origin: string | undefined, path: BoardPath): Promise<boolean> =>
  origin
    ? Linking.openURL(`${origin}${path}`).then(
        () => true,
        () => false
      )
    : Promise.resolve(false)
