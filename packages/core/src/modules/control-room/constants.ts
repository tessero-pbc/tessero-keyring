/**
 * The authority of the private Type URIs the service accepts (plan §3.4). The service's build uses this one for now
 * (`src/ns.ts` there); a later change of authority changes this line and that one together.
 */
export const CONTROL_ROOM_TYPE_AUTHORITY = 'https://tessero.network'

/** The only signed requests sent from the phone: neither is high-risk (plan §3.5). */
export const AGENT_PAUSE_TYPE = `${CONTROL_ROOM_TYPE_AUTHORITY}/spec/agent-runs/pause/0.1`
export const AGENT_RESUME_TYPE = `${CONTROL_ROOM_TYPE_AUTHORITY}/spec/agent-runs/resume/0.1`

export const KEYS_SIGN_DOCUMENT_TYPE = 'https://trusttasks.org/spec/keys/sign-document/0.1'
export const AUTH_CHALLENGE_TYPE = 'https://trusttasks.org/spec/auth/challenge/0.1'
export const AUTH_AUTHENTICATE_TYPE = 'https://trusttasks.org/spec/auth/authenticate/0.5'
export const AUTH_REFRESH_TYPE = 'https://trusttasks.org/spec/auth/refresh/0.2'
