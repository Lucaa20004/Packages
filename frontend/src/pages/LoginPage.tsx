import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api, ApiError, errorMessage } from '../api'
import { Field } from '../components/Field'
import { LockIcon } from '../components/Icons'
import { LanguageSwitcher } from '../components/LanguageSwitcher'
import { Logo } from '../components/Logo'
import { Spinner } from '../components/States'
import { useI18n } from '../i18n/context'

/**
 * Staff login: one shared password. As an overlay it appears over the open app when the login
 * has expired, so whatever was typed underneath stays there.
 */
export function LoginPage({
  overlay = false,
  error: startError,
  onRetry,
  onLoggedIn,
}: {
  overlay?: boolean
  error?: unknown
  onRetry?: () => void
  onLoggedIn: () => void
}) {
  const { t } = useI18n()
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(startError ?? null)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    input.current?.focus()
  }, [])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    if (!password) {
      setError(new ApiError(400, 'auth.passwordRequired'))
      input.current?.focus()
      return
    }
    setBusy(true)
    setError(null)
    try {
      await api.login(password)
      onLoggedIn()
    } catch (e) {
      setError(e)
      setBusy(false)
      input.current?.select()
    }
  }

  const message = error ? errorMessage(error) : null
  const wrongPassword = error instanceof ApiError && error.fieldErrors.password !== undefined

  return (
    <div
      className={`flex min-h-dvh flex-col bg-neutral-50 ${overlay ? 'fixed inset-0 z-[80] overflow-y-auto animate-fade-in' : ''}`}
      role={overlay ? 'dialog' : undefined}
      aria-modal={overlay || undefined}
      aria-labelledby="login-title"
    >
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Logo />
        <div className="flex-1" />
        <LanguageSwitcher />
      </header>

      <main className="flex flex-1 items-start justify-center px-4 pt-6 pb-16 sm:items-center sm:pt-0">
        <form onSubmit={submit} noValidate className="card w-full max-w-sm p-6 sm:p-8">
          <div className="mb-5 grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand">
            <LockIcon size={24} />
          </div>
          <h1 id="login-title" className="text-2xl font-extrabold tracking-tight text-ink">
            {overlay ? t('login.expiredTitle') : t('login.title')}
          </h1>
          <p className="mt-2 text-neutral-600">{overlay ? t('login.expiredText') : t('login.text')}</p>

          {/* Lets password managers remember the shared staff password. */}
          <input type="text" name="username" autoComplete="username" value="Pletl staff" readOnly hidden />

          <div className="mt-6">
            <Field label={t('login.password')} error={wrongPassword && message ? t(message.key, message.params) : undefined}>
              {(props) => (
                <div className="relative">
                  <input
                    {...props}
                    ref={input}
                    type={show ? 'text' : 'password'}
                    name="password"
                    autoComplete="current-password"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="go"
                    className="input pr-24"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShow((s) => !s)}
                    aria-pressed={show}
                    className="absolute inset-y-1 right-1 min-w-11 rounded-lg px-3 text-sm font-semibold text-neutral-600 hover:bg-neutral-100 hover:text-ink"
                  >
                    {show ? t('login.hide') : t('login.show')}
                  </button>
                </div>
              )}
            </Field>
          </div>

          {message && !wrongPassword && (
            <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800 ring-1 ring-red-200">
              {t(message.key, message.params)}
            </p>
          )}

          <button type="submit" className="btn-primary mt-6 w-full" disabled={busy}>
            {busy ? (
              <>
                <Spinner />
                {t('login.loggingIn')}
              </>
            ) : (
              t('login.submit')
            )}
          </button>
          {onRetry && message && !wrongPassword && (
            <button type="button" className="btn-ghost mt-2 w-full" onClick={onRetry}>
              {t('common.retry')}
            </button>
          )}
          <p className="mt-5 text-sm text-neutral-500">{t('login.help')}</p>
        </form>
      </main>
    </div>
  )
}
