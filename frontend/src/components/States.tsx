import type { ReactNode } from 'react'
import { errorMessage } from '../api'
import { useI18n } from '../i18n/context'
import { AlertIcon } from './Icons'

export function Spinner({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block size-5 animate-spin rounded-full border-2 border-current border-r-transparent ${className}`}
    />
  )
}

export function LoadingBlock() {
  const { t } = useI18n()
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-16 text-neutral-600 animate-fade-in">
      <Spinner className="text-brand" />
      <span>{t('common.loading')}</span>
    </div>
  )
}

export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center animate-fade-in">
      <div className="mb-5 grid size-16 place-items-center rounded-2xl bg-brand-soft text-brand">{icon}</div>
      <h2 className="text-xl font-bold tracking-tight">{title}</h2>
      <p className="mt-2 max-w-sm text-neutral-600">{text}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

/** A friendly error with the reason and a retry button. */
export function ErrorState({ title, error, onRetry }: { title: string; error: unknown; onRetry?: () => void }) {
  const { t } = useI18n()
  const message = errorMessage(error)
  return (
    <div role="alert" className="flex flex-col items-center px-6 py-14 text-center animate-fade-in">
      <div className="mb-4 grid size-14 place-items-center rounded-2xl bg-red-50 text-red-700">
        <AlertIcon size={28} />
      </div>
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="mt-2 max-w-md text-neutral-600">{t(message.key, message.params)}</p>
      {onRetry && (
        <button type="button" className="btn-dark mt-6" onClick={onRetry}>
          {t('common.retry')}
        </button>
      )}
    </div>
  )
}

/** Red message box used above forms. */
export function ErrorBanner({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="flex gap-3 rounded-xl bg-red-50 p-4 text-red-800 ring-1 ring-red-200 animate-fade-in">
      <AlertIcon className="mt-0.5 shrink-0" />
      <div>{children}</div>
    </div>
  )
}
