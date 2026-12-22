import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { CheckIcon } from './Icons'
import { ToastContext } from './toast'

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null)

  const show = useCallback((message: string) => setToast({ id: Date.now(), message }), [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 3200)
    return () => clearTimeout(timer)
  }, [toast])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex justify-center px-4 sm:bottom-8"
      >
        {toast && (
          <div
            key={toast.id}
            className="flex items-center gap-2.5 rounded-full bg-ink py-3 pl-4 pr-5 font-medium text-white shadow-xl animate-sheet-in"
          >
            <span className="grid size-6 place-items-center rounded-full bg-brand">
              <CheckIcon size={15} strokeWidth={3} />
            </span>
            {toast.message}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}
