import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

/** Returns `value` once it has stopped changing for `delay` ms. */
export function useDebounced<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

export interface Loaded<T> {
  data: T | undefined
  error: unknown
  loading: boolean
  reload: () => void
}

/**
 * Loads data and reloads whenever `key` changes. Keeps showing the previous data while
 * reloading, and ignores answers that arrive after a newer request was started.
 */
/** Sent on window when staff log in again after their login expired. */
export const LOGGED_IN_EVENT = 'pletl:logged-in'

export function useLoad<T>(load: () => Promise<T>, key: string): Loaded<T> {
  const [attempt, setAttempt] = useState(0)
  const token = `${key}#${attempt}`
  const [state, setState] = useState<{ token: string | null; data: T | undefined; error: unknown }>({
    token: null,
    data: undefined,
    error: null,
  })
  const loadRef = useRef(load)
  useLayoutEffect(() => {
    loadRef.current = load
  })

  useEffect(() => {
    let current = true
    loadRef.current().then(
      (data) => {
        if (current) setState({ token, data, error: null })
      },
      (error: unknown) => {
        if (current) setState((old) => ({ token, data: old.data, error }))
      },
    )
    return () => {
      current = false
    }
  }, [token])

  const reload = useCallback(() => setAttempt((n) => n + 1), [])

  // After logging in again (the login had expired), load whatever failed because of it.
  const failed = state.token === token && state.error !== null
  useEffect(() => {
    if (!failed) return
    window.addEventListener(LOGGED_IN_EVENT, reload)
    return () => window.removeEventListener(LOGGED_IN_EVENT, reload)
  }, [failed, reload])

  return { data: state.data, error: state.error, loading: state.token !== token, reload }
}

/**
 * Remembers a value in sessionStorage (survives reloads of this tab, not closing it).
 * With storageKey null it is plain state.
 */
export function useSessionState<T>(storageKey: string | null, initial: T): [T, (value: T | ((old: T) => T)) => void, () => void] {
  const [value, setValue] = useState<T>(() => {
    if (!storageKey) return initial
    try {
      const saved = sessionStorage.getItem(storageKey)
      return saved ? { ...initial, ...(JSON.parse(saved) as T) } : initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    if (!storageKey) return
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(value))
    } catch {
      // not saved; the form still works
    }
  }, [storageKey, value])
  const clear = useCallback(() => {
    if (!storageKey) return
    try {
      sessionStorage.removeItem(storageKey)
    } catch {
      // ignore
    }
  }, [storageKey])
  return [value, setValue, clear]
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Older phones or http on the local network: fall back to a hidden text field.
    const field = document.createElement('textarea')
    field.value = text
    field.setAttribute('readonly', '')
    field.style.position = 'fixed'
    field.style.opacity = '0'
    document.body.appendChild(field)
    field.select()
    let ok = false
    try {
      ok = document.execCommand('copy')
    } catch {
      ok = false
    }
    field.remove()
    return ok
  }
}

/** "+40 (721) 123-456" -> "tel:+40721123456" */
export function telHref(phone: string): string {
  const trimmed = phone.trim()
  return `tel:${trimmed.startsWith('+') ? '+' : ''}${trimmed.replace(/\D/g, '')}`
}
