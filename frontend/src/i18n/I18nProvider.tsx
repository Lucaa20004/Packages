import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { I18nContext, type I18n } from './context'
import { DEFAULT_LANGUAGE, findLanguage, LANGUAGES, type LanguageCode } from './languages'
import * as fmt from './translate'

const STORAGE_KEY = 'pletl.language'

function initialLanguage(): LanguageCode {
  try {
    const saved = findLanguage(localStorage.getItem(STORAGE_KEY))
    if (saved) return saved.code
  } catch {
    // storage may be blocked; fall through
  }
  for (const preferred of navigator.languages ?? [navigator.language]) {
    const match = findLanguage(preferred?.slice(0, 2).toLowerCase())
    if (match) return match.code
  }
  return DEFAULT_LANGUAGE
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [code, setCode] = useState<LanguageCode>(initialLanguage)
  const language = findLanguage(code) ?? LANGUAGES[0]

  const setLanguage = useCallback((next: LanguageCode) => {
    setCode(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // not remembered, but still switched
    }
  }, [])

  useEffect(() => {
    document.documentElement.lang = language.code
  }, [language.code])

  const value = useMemo<I18n>(() => {
    const { locale, messages } = language
    return {
      language,
      setLanguage,
      t: (key, params) => fmt.translate(messages, LANGUAGES[0].messages, locale, key, params),
      price: (amount) => fmt.formatPrice(amount, locale),
      weight: (kg) => fmt.formatWeight(kg, locale),
      shortDate: (iso) => fmt.formatShortDate(iso, locale),
      longDate: (iso) => fmt.formatLongDate(iso, locale),
      amountForInput: (amount, money) => fmt.amountForInput(amount, locale, money),
    }
  }, [language, setLanguage])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
