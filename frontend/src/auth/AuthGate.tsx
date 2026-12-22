import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, ApiError, setUnauthorizedHandler } from '../api'
import { LoadingBlock } from '../components/States'
import { LOGGED_IN_EVENT } from '../lib/hooks'
import { LoginPage } from '../pages/LoginPage'
import { AuthContext, type Auth } from './context'

type State =
  | { kind: 'checking' }
  | { kind: 'in'; authRequired: boolean }
  /** expired = the login ran out while the app was open: the app stays underneath, so nothing typed is lost. */
  | { kind: 'out'; expired: boolean }
  | { kind: 'error'; error: unknown }

/** Shows the staff login until the backend accepts the password; nothing else loads before that. */
export function AuthGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ kind: 'checking' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    api.me().then(
      (me) => active && setState({ kind: 'in', authRequired: me.authRequired }),
      (error: unknown) => {
        if (!active) return
        if (error instanceof ApiError && error.status === 401) setState({ kind: 'out', expired: false })
        else setState({ kind: 'error', error })
      },
    )
    return () => {
      active = false
    }
  }, [attempt])

  useEffect(() => {
    setUnauthorizedHandler(() => setState((s) => (s.kind === 'in' ? { kind: 'out', expired: true } : s)))
    return () => setUnauthorizedHandler(null)
  }, [])

  const logout = useCallback(() => {
    // Drafts may hold customer details: forget them on this device.
    try {
      sessionStorage.clear()
    } catch {
      // storage blocked: nothing saved anyway
    }
    api.logout().catch(() => {})
    setState({ kind: 'out', expired: false })
  }, [])

  const authRequired = state.kind === 'in' ? state.authRequired : true
  const value = useMemo<Auth>(() => ({ authRequired, logout }), [authRequired, logout])

  if (state.kind === 'checking') {
    return (
      <div className="grid min-h-dvh place-items-center">
        <LoadingBlock />
      </div>
    )
  }
  if (state.kind === 'error') {
    return <LoginPage error={state.error} onRetry={() => setAttempt((a) => a + 1)} onLoggedIn={() => setState({ kind: 'in', authRequired: true })} />
  }
  const loggedIn = () => {
    setState({ kind: 'in', authRequired: true })
    window.dispatchEvent(new Event(LOGGED_IN_EVENT))
  }
  if (state.kind === 'out' && !state.expired) {
    return <LoginPage onLoggedIn={loggedIn} />
  }
  return (
    <AuthContext.Provider value={value}>
      <div inert={state.kind === 'out'} aria-hidden={state.kind === 'out' || undefined}>
        {children}
      </div>
      {state.kind === 'out' && <LoginPage overlay onLoggedIn={loggedIn} />}
    </AuthContext.Provider>
  )
}
