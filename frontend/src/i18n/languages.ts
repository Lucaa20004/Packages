import de from './de.json'
import en from './en.json'
import ro from './ro.json'

/** The shape every language file must have: the English file is the reference. */
export type Messages = typeof en

/**
 * The available languages. To add one: copy en.json to xx.json, translate the
 * text (keep the {placeholders}), import it above and add a line here.
 * `locale` decides how dates and numbers are written.
 */
export const LANGUAGES = [
  { code: 'en', label: 'EN', name: 'English', locale: 'en-GB', messages: en },
  { code: 'ro', label: 'RO', name: 'Română', locale: 'ro-RO', messages: ro as Messages },
  { code: 'de', label: 'DE', name: 'Deutsch', locale: 'de-DE', messages: de as Messages },
] as const

export type LanguageCode = (typeof LANGUAGES)[number]['code']
export type Language = (typeof LANGUAGES)[number]

export const DEFAULT_LANGUAGE: LanguageCode = 'en'

export function findLanguage(code: string | null | undefined): Language | undefined {
  return LANGUAGES.find((l) => l.code === code)
}
