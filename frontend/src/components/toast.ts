import { createContext, useContext } from 'react'

export type ShowToast = (message: string) => void

export const ToastContext = createContext<ShowToast>(() => {})

/** Shows a short confirmation at the bottom of the screen, e.g. "Changes saved". */
export function useToast(): ShowToast {
  return useContext(ToastContext)
}
