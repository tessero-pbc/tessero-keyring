import { Linking } from 'react-native'

/**
 * The board's own addresses (service `isBoardPath`). Of what the service sends, only an alert's `ref` goes into the
 * URL, and only once the client has found it to be a short hash.
 */
export type BoardPath = '/agents' | '/now' | `/now?item=${string}` | '/queue'

/** One alert's card on "Now", or "Now" itself. */
export const cardPath = (ref: string | undefined): BoardPath => (ref ? `/now?item=${ref}` : '/now')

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
