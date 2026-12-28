/**
 * The operator details and the figures the legal texts quote, in ONE place.
 *
 * Any value still reading `[…]` is shown to people verbatim until it is supplied. The publication date
 * (December 9, 2026), the transfer mechanism and the liability cap are decided
 * (docs/legal/counsel-review-checklist.md; plan docs/plans/privacy-compliance-plan.md, 5.2 A1, A2, A8, A10).
 * The texts take them as interpolation values (`{{privacyContact}}` and so on), so nothing else in the app
 * repeats them. `unresolvedLegalPlaceholders()` lists what is left.
 */

/** The terms version a person acknowledges. Bump it when the Terms, Privacy Notice or first-run notice change materially. */
export const TERMS_VERSION = '4'

/** Plan 5.2 A2: minimum age. Fallback 16: change this and the first-run notice text together. */
export const MINIMUM_AGE = 18

/** Plan 5.2 A8: the mailbox's message_expiry_seconds (604800). */
export const UNDELIVERED_MESSAGE_DAYS = 7

export const LEGAL_PLACEHOLDERS = {
  operatorDetails: 'Tessero PBC, Inc., a Delaware public benefit corporation headquartered in California',
  privacyContact: 'privacy@tessero.network',
  abuseContact: 'abuse@tessero.network',
  endDate: 'December 31, 2027',
  lastUpdated: 'December 9, 2026',
  tokenRetention: '30 days without activity',
  logRetention: '14 days',
  otaLogRetention: '30 days',
  hostingProvider: 'Amazon Web Services',
  hostingRegion: 'US East (N. Virginia)',
  transferMechanism:
    'Our servers process data in the United States. The service is not directed at people in the EU or UK, so we do not rely on any EU or UK transfer mechanism, and we do not claim Data Privacy Framework certification.',
  liabilityCap: 'US$100',
} as const

export type LegalPlaceholderKey = keyof typeof LEGAL_PLACEHOLDERS

const TOKEN = /\[[^\]]+\]/

/** Placeholders that still read `[…]`. Empty once all have been supplied. */
export const unresolvedLegalPlaceholders = (values: Record<string, string> = LEGAL_PLACEHOLDERS): string[] =>
  Object.entries(values)
    .filter(([, value]) => TOKEN.test(value))
    .map(([key]) => key)

/** Interpolation values for every `Legal.*` string. */
export const legalValues = (): Record<string, unknown> => ({
  ...LEGAL_PLACEHOLDERS,
  version: TERMS_VERSION,
  minimumAge: MINIMUM_AGE,
  undeliveredDays: UNDELIVERED_MESSAGE_DAYS,
  interpolation: { escapeValue: false },
})
