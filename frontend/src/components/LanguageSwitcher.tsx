import { useI18n } from '../i18n/context'
import { LANGUAGES } from '../i18n/languages'

/** EN | RO | DE, always visible in the header. */
export function LanguageSwitcher() {
  const { language, setLanguage, t } = useI18n()
  return (
    <div role="group" aria-label={t('nav.language')} className="flex rounded-xl bg-neutral-100 p-1 ring-1 ring-neutral-200">
      {LANGUAGES.map((l) => {
        const active = l.code === language.code
        return (
          <button
            key={l.code}
            type="button"
            lang={l.code}
            title={l.name}
            aria-label={l.name}
            aria-pressed={active}
            onClick={() => setLanguage(l.code)}
            className={`min-h-10 min-w-10 rounded-lg px-2 text-sm font-bold transition ${
              active ? 'bg-white text-ink shadow-sm ring-1 ring-neutral-200' : 'text-neutral-600 hover:text-ink'
            }`}
          >
            {l.label}
          </button>
        )
      })}
    </div>
  )
}
