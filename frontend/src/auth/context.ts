import { createContext, useContext } from 'react'

export interface Auth {
  /** false only when running locally, where there is no login. */
  authRequired: boolean
  logout: () => void
}

export const AuthContext = createContext<Auth>({ authRequired: false, logout: () => {} })

export function useAuth(): Auth {
  return useContext(AuthContext)
}
