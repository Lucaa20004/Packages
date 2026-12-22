import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/context'
import { useI18n } from '../i18n/context'
import { BoxIcon, LogoutIcon, PlusIcon, RouteIcon } from './Icons'
import { LanguageSwitcher } from './LanguageSwitcher'
import { Logo } from './Logo'

function navClass({ isActive }: { isActive: boolean }) {
  return `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-semibold transition ${
    isActive ? 'bg-neutral-100 text-ink' : 'text-neutral-600 hover:bg-neutral-50 hover:text-ink'
  }`
}

function tabClass({ isActive }: { isActive: boolean }) {
  return `flex min-h-12 flex-1 items-center justify-center gap-2 border-b-2 font-semibold transition ${
    isActive ? 'border-brand text-ink' : 'border-transparent text-neutral-600'
  }`
}

export function Layout() {
  const { t } = useI18n()
  const { authRequired, logout } = useAuth()
  const { pathname } = useLocation()
  const onNewPage = pathname === '/new'
  const hubActive = pathname === '/' || pathname.startsWith('/packages')

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-3 focus:text-white"
      >
        {t('app.skipToContent')}
      </a>

      <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link to="/" aria-label={t('app.name')} className="-ml-1 rounded-xl p-1">
            <Logo compact={authRequired} />
          </Link>
          <nav aria-label={t('nav.mainMenu')} className="ml-4 hidden gap-1 md:flex">
            <NavLink to="/" className={() => navClass({ isActive: hubActive })} end>
              <BoxIcon size={18} />
              {t('nav.hub')}
            </NavLink>
            <NavLink to="/routes" className={navClass}>
              <RouteIcon size={18} />
              {t('nav.routes')}
            </NavLink>
          </nav>
          <div className="flex-1" />
          <LanguageSwitcher />
          {authRequired && (
            <button type="button" onClick={logout} className="btn-icon" title={t('login.logout')} aria-label={t('login.logout')}>
              <LogoutIcon size={20} />
            </button>
          )}
          <Link to="/new" className="btn-primary hidden md:inline-flex" aria-current={onNewPage ? 'page' : undefined}>
            <PlusIcon size={20} strokeWidth={2.5} />
            {t('nav.newPackage')}
          </Link>
        </div>
        <nav aria-label={t('nav.mainMenu')} className="flex px-2 md:hidden">
          <NavLink to="/" className={() => tabClass({ isActive: hubActive })} end>
            <BoxIcon size={18} />
            {t('nav.hub')}
          </NavLink>
          <NavLink to="/routes" className={tabClass}>
            <RouteIcon size={18} />
            {t('nav.routes')}
          </NavLink>
        </nav>
      </header>

      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-32 outline-none sm:px-6 md:pt-10 md:pb-16">
        <Outlet />
      </main>

      {!onNewPage && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden">
          <Link to="/new" className="btn-primary min-h-14 w-full text-lg">
            <PlusIcon size={22} strokeWidth={2.5} />
            {t('nav.newPackage')}
          </Link>
        </div>
      )}
    </div>
  )
}
