import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useI18n } from '../i18n/context'
import { XIcon } from './Icons'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

let openCount = 0

/** Shared behaviour: Esc closes, focus moves in and back, Tab stays inside, page does not scroll. */
function useOverlay(panel: React.RefObject<HTMLElement | null>, onClose: () => void) {
  const closeRef = useRef(onClose)
  useLayoutEffect(() => {
    closeRef.current = onClose
  })

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    openCount += 1
    document.body.style.overflow = 'hidden'

    const node = panel.current
    const first = node?.querySelector<HTMLElement>('[data-autofocus]') ?? node?.querySelector<HTMLElement>(FOCUSABLE)
    ;(first ?? node)?.focus({ preventScroll: true })

    function onKey(event: KeyboardEvent) {
      if (!node) return
      // Only the top-most overlay reacts (a confirm dialog can open above a sheet).
      const overlays = document.querySelectorAll('[data-overlay]')
      if (overlays[overlays.length - 1] !== node.closest('[data-overlay]')) return
      if (event.key === 'Escape') {
        event.stopPropagation()
        closeRef.current()
        return
      }
      if (event.key === 'Tab') {
        const items = [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null)
        if (items.length === 0) return
        const firstItem = items[0]
        const lastItem = items[items.length - 1]
        if (event.shiftKey && document.activeElement === firstItem) {
          event.preventDefault()
          lastItem.focus()
        } else if (!event.shiftKey && document.activeElement === lastItem) {
          event.preventDefault()
          firstItem.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      openCount -= 1
      if (openCount === 0) document.body.style.overflow = ''
      previous?.focus?.({ preventScroll: true })
    }
  }, [panel])
}

/**
 * A panel that slides in from the right on computers and covers the screen on phones.
 * Used for package details and the route editor.
 */
export function Sheet({ title, onClose, children, footer }: { title: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const { t } = useI18n()
  const panel = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useOverlay(panel, onClose)

  return createPortal(
    <div data-overlay className="fixed inset-0 z-40 flex justify-end">
      <div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px] animate-fade-in" onClick={onClose} aria-hidden="true" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative flex h-full w-full flex-col bg-neutral-50 shadow-2xl outline-none animate-sheet-in sm:max-w-lg sm:animate-drawer-in sm:rounded-l-3xl"
      >
        <header className="flex items-center gap-3 border-b border-neutral-200 bg-white px-4 py-3 sm:rounded-tl-3xl sm:px-6">
          <h2 id={titleId} className="min-w-0 flex-1 truncate text-lg font-bold tracking-tight">
            {title}
          </h2>
          <button type="button" className="btn-icon -mr-2" onClick={onClose} aria-label={t('common.close')}>
            <XIcon size={22} />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6">{children}</div>
        {footer && (
          <footer className="border-t border-neutral-200 bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:rounded-bl-3xl sm:px-6">
            {footer}
          </footer>
        )}
      </div>
    </div>,
    document.body,
  )
}

/** "Are you sure?" dialog. The safe choice (cancel) has focus first. */
export function ConfirmDialog({
  title,
  text,
  confirmLabel,
  busy,
  error,
  onConfirm,
  onCancel,
  danger = true,
  blocked = false,
}: {
  title: string
  text: ReactNode
  confirmLabel: string
  busy?: boolean
  error?: ReactNode
  onConfirm: () => void
  onCancel: () => void
  danger?: boolean
  /** Only explain why it cannot be done: no confirm button. */
  blocked?: boolean
}) {
  const { t } = useI18n()
  const panel = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const textId = useId()
  useOverlay(panel, onCancel)

  return createPortal(
    <div data-overlay className="fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-ink/50 animate-fade-in" onClick={onCancel} aria-hidden="true" />
      <div
        ref={panel}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={textId}
        className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl animate-pop-in"
      >
        <h2 id={titleId} className="text-xl font-bold tracking-tight">
          {title}
        </h2>
        <div id={textId} className="mt-2 text-neutral-700">
          {text}
        </div>
        {error && <div className="mt-4">{error}</div>}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn-ghost" onClick={onCancel} data-autofocus>
            {blocked || error ? t('common.close') : t('common.cancel')}
          </button>
          {!error && !blocked && (
            <button type="button" className={danger ? 'btn-danger' : 'btn-dark'} onClick={onConfirm} disabled={busy}>
              {busy ? t('common.deleting') : confirmLabel}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
