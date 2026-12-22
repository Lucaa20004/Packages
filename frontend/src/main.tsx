import '@fontsource-variable/inter'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AuthGate } from './auth/AuthGate'
import { ToastProvider } from './components/ToastProvider'
import { I18nProvider } from './i18n/I18nProvider'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <I18nProvider>
        <AuthGate>
          <ToastProvider>
            <App />
          </ToastProvider>
        </AuthGate>
      </I18nProvider>
    </BrowserRouter>
  </StrictMode>,
)
