/**
 * The authority of the control room's private Type URIs (`<ns>/spec/control-room/…`, plan §3.4). NOT DECIDED: this
 * placeholder is the one place to set it. Step 7.22 sends none of these types (sign-in uses the public
 * `trusttasks.org` auth tasks and the status is plain JSON); the signed requests of step 7.23 do.
 */
export const CONTROL_ROOM_TYPE_AUTHORITY = 'https://type-authority.invalid'

export const KEYS_SIGN_DOCUMENT_TYPE = 'https://trusttasks.org/spec/keys/sign-document/0.1'
export const AUTH_CHALLENGE_TYPE = 'https://trusttasks.org/spec/auth/challenge/0.1'
export const AUTH_AUTHENTICATE_TYPE = 'https://trusttasks.org/spec/auth/authenticate/0.5'
export const AUTH_REFRESH_TYPE = 'https://trusttasks.org/spec/auth/refresh/0.2'
