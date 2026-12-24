/**
 * Amounts as K5a shows them (agent-payments-plan.md §4 "Amounts", §6.1 B3, D29): from minor units, in the currency's
 * own decimals, with the phone's locale for separators and the code after the number ("4,000 JPY", "40.00 USD",
 * "12.500 KWD"). An asset code that is not an ISO 4217 currency is shown exactly as the request gives it, never rounded.
 *
 * The decimals follow the community's own words (`payment_tasks.rs`, `money_words`): none for the zero-decimal ISO
 * currencies, three for the three-decimal ones, two for every other ISO code.
 *
 * @module trust-tasks/payments/currency
 */

/** ISO 4217 currencies with no minor unit. */
const NO_DECIMALS = new Set([
  'BIF',
  'CLP',
  'DJF',
  'GNF',
  'ISK',
  'JPY',
  'KMF',
  'KRW',
  'PYG',
  'RWF',
  'UGX',
  'VND',
  'VUV',
  'XAF',
  'XOF',
  'XPF',
])

/** ISO 4217 currencies with three decimals. */
const THREE_DECIMALS = new Set(['BHD', 'IQD', 'JOD', 'KWD', 'LYD', 'OMR', 'TND'])

/** Whether a code is an ISO 4217 currency code: three letters. Anything else is an asset code. */
const isIsoCode = (currency: string) => /^[A-Z]{3}$/.test(currency)

/** The currency's own number of decimals, or nothing for an asset code. */
export function decimalsOf(currency: string): number | undefined {
  if (!isIsoCode(currency)) return undefined
  if (NO_DECIMALS.has(currency)) return 0
  if (THREE_DECIMALS.has(currency)) return 3
  return 2
}

/** Group a whole number's digits with the locale's separator. */
function grouped(whole: bigint, locale?: string): string {
  try {
    return new Intl.NumberFormat(locale, { useGrouping: true, maximumFractionDigits: 0 }).format(whole)
  } catch {
    return whole.toString()
  }
}

/** The locale's decimal mark. */
function decimalMark(locale?: string): string {
  try {
    return new Intl.NumberFormat(locale).formatToParts(1.5).find((part) => part.type === 'decimal')?.value ?? '.'
  } catch {
    return '.'
  }
}

/** Minor units as the amount the person reads: exact, never through a float. */
export function formatMinorUnits(amount: number, currency: string, locale?: string): string {
  if (!Number.isSafeInteger(amount) || amount < 0) throw new RangeError('not an amount in minor units')
  const decimals = decimalsOf(currency)
  if (decimals === undefined) return `${amount} ${currency}`
  const scale = BigInt(10) ** BigInt(decimals)
  const minor = BigInt(amount)
  const whole = grouped(minor / scale, locale)
  if (decimals === 0) return `${whole} ${currency}`
  const fraction = (minor % scale).toString().padStart(decimals, '0')
  return `${whole}${decimalMark(locale)}${fraction} ${currency}`
}

/** What a screen reader says: the number and the currency's name, where the platform knows it. */
export function spokenMinorUnits(amount: number, currency: string, locale?: string): string {
  const decimals = decimalsOf(currency)
  if (decimals === undefined) return `${amount} ${currency}`
  const value = Number(BigInt(amount)) / 10 ** decimals
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      currencyDisplay: 'name',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value)
  } catch {
    return formatMinorUnits(amount, currency, locale)
  }
}
