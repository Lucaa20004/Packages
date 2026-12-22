import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useSearchParams } from 'react-router-dom'
import { api, type Package } from '../api'
import { ArrowRightIcon, BoxIcon, PlusIcon, SearchIcon, XIcon } from '../components/Icons'
import { EmptyState, ErrorState, LoadingBlock, Spinner } from '../components/States'
import { useI18n } from '../i18n/context'
import { useDebounced, useLoad } from '../lib/hooks'

export interface HubContext {
  refresh: () => void
}

export function HubPage() {
  const { t } = useI18n()
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  // The box has its own state so fast typing is never lost; the address follows a moment later.
  const [query, setQuery] = useState(() => params.get('q') ?? '')
  const routeParam = params.get('route')
  const routeId = routeParam ? Number(routeParam) : null

  const debouncedQuery = useDebounced(query.trim(), 200)
  useEffect(() => {
    setParams(
      (old) => {
        if ((old.get('q') ?? '') === debouncedQuery) return old
        const next = new URLSearchParams(old)
        if (debouncedQuery) next.set('q', debouncedQuery)
        else next.delete('q')
        return next
      },
      { replace: true },
    )
  }, [debouncedQuery, setParams])
  const packages = useLoad(() => api.listPackages(debouncedQuery, routeId), `${debouncedQuery}|${routeId}`)
  const routes = useLoad(() => api.listRoutes(), 'routes')

  function update(next: { q?: string; route?: string | null }) {
    if (next.q !== undefined) setQuery(next.q)
    const merged = new URLSearchParams(params)
    if (next.q === '') merged.delete('q')
    if (next.route !== undefined) {
      if (next.route) merged.set('route', next.route)
      else merged.delete('route')
    }
    setParams(merged, { replace: true })
  }

  const list = packages.data
  const searching = debouncedQuery !== '' || routeId !== null
  const stale = packages.loading && list !== undefined

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t('hub.title')}</h1>
        {list && (
          <p className="text-neutral-600" aria-live="polite">
            {t('hub.count', { count: list.total })}
          </p>
        )}
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <label htmlFor="hub-search" className="sr-only">
            {t('hub.searchLabel')}
          </label>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-neutral-500" />
          <input
            id="hub-search"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            spellCheck={false}
            className="input min-h-14 pr-14 pl-12 text-[17px] [&::-webkit-search-cancel-button]:hidden"
            placeholder={t('hub.searchPlaceholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {stale ? (
            <Spinner className="absolute top-1/2 right-5 -translate-y-1/2 text-neutral-400" />
          ) : (
            query && (
              <button
                type="button"
                className="btn-icon absolute top-1/2 right-1 -translate-y-1/2"
                aria-label={t('hub.clearSearch')}
                onClick={() => update({ q: '' })}
              >
                <XIcon />
              </button>
            )
          )}
        </div>
        <div className="sm:w-64">
          <label htmlFor="hub-route" className="sr-only">
            {t('hub.routeFilter')}
          </label>
          <select
            id="hub-route"
            className="input min-h-14 cursor-pointer appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2220%22 height=%2220%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23525252%22 stroke-width=%222%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[length:20px] bg-[position:right_1rem_center] bg-no-repeat pr-11"
            value={routeParam ?? ''}
            onChange={(e) => update({ route: e.target.value || null })}
          >
            <option value="">{t('hub.allRoutes')}</option>
            {routes.data?.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <section className="mt-6" aria-busy={packages.loading}>
        {packages.error && !list ? (
          <div className="card">
            <ErrorState title={t('hub.loadError')} error={packages.error} onRetry={packages.reload} />
          </div>
        ) : !list ? (
          <LoadingBlock />
        ) : list.items.length === 0 ? (
          <div className="card">
            {searching ? (
              <EmptyState
                icon={<SearchIcon size={30} />}
                title={t('hub.noResultsTitle')}
                text={debouncedQuery ? t('hub.noResultsText', { query: debouncedQuery }) : t('hub.noResultsRouteText')}
                action={
                  <button type="button" className="btn-ghost" onClick={() => update({ q: '', route: null })}>
                    {t('hub.clearSearch')}
                  </button>
                }
              />
            ) : (
              <EmptyState
                icon={<BoxIcon size={30} />}
                title={t('hub.emptyTitle')}
                text={t('hub.emptyText')}
                action={
                  <Link to="/new" className="btn-primary">
                    <PlusIcon strokeWidth={2.5} />
                    {t('nav.newPackage')}
                  </Link>
                }
              />
            )}
          </div>
        ) : (
          <div className={`transition-opacity duration-200 ${stale ? 'opacity-60' : ''}`}>
            <PackageTable items={list.items} search={location.search} />
            <PackageCards items={list.items} search={location.search} />
            {list.total > list.items.length && (
              <p className="mt-4 text-center text-sm text-neutral-600">
                {t('hub.showingFirst', { shown: list.items.length, total: list.total })}
              </p>
            )}
          </div>
        )}
      </section>

      <Outlet context={{ refresh: packages.reload } satisfies HubContext} />
    </div>
  )
}

function Trip({ from, to }: { from: string; to: string }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1.5">
      <span>{from}</span>
      <ArrowRightIcon size={15} className="shrink-0 text-brand" />
      <span className="font-semibold">{to}</span>
    </span>
  )
}

function Code({ code }: { code: string }) {
  return <span className="font-mono text-[15px] font-semibold tracking-wider">{code}</span>
}

/** Computers: a table. Each row is one big link. */
function PackageTable({ items, search }: { items: Package[]; search: string }) {
  const { t, price, shortDate } = useI18n()
  return (
    <div className="card hidden overflow-hidden md:block">
      <table className="w-full text-left">
        <thead className="border-b border-neutral-200 bg-neutral-50 text-sm text-neutral-600">
          <tr>
            <th scope="col" className="px-5 py-3 font-semibold">{t('hub.colCode')}</th>
            <th scope="col" className="px-5 py-3 font-semibold">{t('hub.colCustomer')}</th>
            <th scope="col" className="px-5 py-3 font-semibold">{t('hub.colTrip')}</th>
            <th scope="col" className="px-5 py-3 text-right font-semibold">{t('hub.colPrice')}</th>
            <th scope="col" className="px-5 py-3 text-right font-semibold">{t('hub.colDate')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100">
          {items.map((p) => (
            <tr key={p.id} className="group relative transition-colors hover:bg-brand-soft/50 focus-within:bg-brand-soft/50">
              <td className="px-5 py-4">
                <Link
                  to={{ pathname: `/packages/${p.id}`, search }}
                  className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-lg focus-visible:after:outline-3 focus-visible:after:-outline-offset-3 focus-visible:after:outline-brand"
                  aria-label={t('hub.openPackage', { code: p.code })}
                >
                  <Code code={p.code} />
                </Link>
              </td>
              <td className="px-5 py-4 font-medium">{p.customerName}</td>
              <td className="px-5 py-4 text-neutral-800">
                <Trip from={p.fromCity} to={p.toCity} />
              </td>
              <td className="px-5 py-4 text-right font-semibold tabular-nums whitespace-nowrap">{price(p.price)}</td>
              <td className="px-5 py-4 text-right text-neutral-600 tabular-nums whitespace-nowrap">{shortDate(p.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Phones: tappable cards. */
function PackageCards({ items, search }: { items: Package[]; search: string }) {
  const { t, price, shortDate } = useI18n()
  return (
    <ul className="space-y-3 md:hidden">
      {items.map((p) => (
        <li key={p.id}>
          <Link
            to={{ pathname: `/packages/${p.id}`, search }}
            aria-label={t('hub.openPackage', { code: p.code })}
            className="card block p-4 transition active:scale-[0.99] active:bg-neutral-50"
          >
            <div className="flex items-baseline justify-between gap-3">
              <Code code={p.code} />
              <span className="text-sm text-neutral-600 tabular-nums">{shortDate(p.createdAt)}</span>
            </div>
            <div className="mt-2 text-[17px] font-semibold">{p.customerName}</div>
            <div className="mt-1 flex items-end justify-between gap-3">
              <span className="text-neutral-800">
                <Trip from={p.fromCity} to={p.toCity} />
              </span>
              <span className="text-lg font-bold tabular-nums whitespace-nowrap">{price(p.price)}</span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  )
}
