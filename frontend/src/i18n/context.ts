import { createContext, useContext } from 'react'
import type { Language, LanguageCode } from './languages'
import type { Params } from './translate'

export interface I18n {
  language: Language
  setLanguage: (code: LanguageCode) => void
  /** Translate a key such as "hub.title". */
  t: (key: string, params?: Params) => string
  price: (amount: string | number) => string
  weight: (kg: string | number) => string
  shortDate: (iso: string) => string
  longDate: (iso: string) => string
  /** API decimal "85.50" -> text for an input in the current language ("85,50"). */
  amountForInput: (amount: string | null | undefined, money?: boolean) => string
}

export const I18nContext = createContext<I18n | null>(null)

export function useI18n(): I18n {
  const value = useContext(I18nContext)
  if (!value) throw new Error('useI18n must be used inside <I18nProvider>')
  return value
}
