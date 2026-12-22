/** Pure helpers for text, numbers and dates. No React here, so they are easy to test. */

export type Params = Record<string, string | number>

type Tree = { [key: string]: string | Tree }

function lookup(messages: unknown, key: string): unknown {
  let node: unknown = messages
  for (const part of key.split('.')) {
    if (node === null || typeof node !== 'object') return undefined
    node = (node as Tree)[part]
  }
  return node
}

/** Plural forms are objects like { "one": "...", "few": "...", "other": "..." }. */
function isPlural(value: unknown): value is Record<string, string> {
  return value !== null && typeof value === 'object' && 'other' in value && typeof (value as Tree).other === 'string'
}

export function interpolate(text: string, params?: Params, locale?: string): string {
  if (!params) return text
  return text.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name]
    if (value === undefined) return match
    return typeof value === 'number' ? new Intl.NumberFormat(locale).format(value) : value
  })
}

/**
 * Finds a message by its dotted key, picks the plural form from params.count and fills
 * in {placeholders}. Falls back to the English text, then to the key itself.
 */
export function translate(messages: unknown, fallback: unknown, locale: string, key: string, params?: Params): string {
  const value = lookup(messages, key) ?? lookup(fallback, key)
  if (typeof value === 'string') return interpolate(value, params, locale)
  if (isPlural(value)) {
    const count = Number(params?.count ?? 0)
    const form = new Intl.PluralRules(locale).select(count)
    return interpolate(value[form] ?? value.other, params, locale)
  }
  return key
}

export function hasMessage(messages: unknown, key: string): boolean {
  const value = lookup(messages, key)
  return typeof value === 'string' || isPlural(value)
}

/** "85.50" (from the API) -> "€85.50" / "85,50 €". Display only: no arithmetic on it. */
export function formatPrice(amount: string | number, locale: string): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' }).format(Number(amount))
}

export function formatWeight(kg: string | number, locale: string): string {
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(Number(kg))} kg`
}

/**
 * "85.50" -> "85,50" in Romanian and German, for putting back into an input.
 * Money keeps 2 decimals ("12,50"); other amounts drop trailing zeros ("7,5").
 */
export function amountForInput(amount: string | null | undefined, locale: string, money = true): string {
  if (amount === null || amount === undefined || amount === '') return ''
  const decimal = new Intl.NumberFormat(locale).formatToParts(1.5).find((p) => p.type === 'decimal')?.value ?? '.'
  const [whole, fraction = ''] = amount.split('.')
  const trimmed = fraction.replace(/0+$/, '')
  if (trimmed === '') return whole
  return `${whole}${decimal}${money && trimmed.length === 1 ? `${trimmed}0` : trimmed}`
}

/** Short date for lists: "22 Dec, 14:05"; the year is shown when it is not this year. */
export function formatShortDate(iso: string, locale: string, now = new Date()): string {
  const date = new Date(iso)
  const sameYear = date.getFullYear() === now.getFullYear()
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function formatLongDate(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeStyle: 'short' }).format(new Date(iso))
}
