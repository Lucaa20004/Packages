import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError, errorMessage, type Package, type Route } from '../api'
import { Field } from '../components/Field'
import { ArrowRightIcon, CheckIcon, RouteIcon, SearchIcon, XIcon } from '../components/Icons'
import { ErrorBanner, Spinner } from '../components/States'
import { useI18n } from '../i18n/context'
import { useDebounced, useLoad, useSessionState } from '../lib/hooks'

interface Draft {
  destination: string
  routeId: number | null
  toCityId: number | null
  fromCityId: number | null
  customerName: string
  phone: string
  price: string
  weightKg: string
}

const EMPTY: Draft = {
  destination: '',
  routeId: null,
  toCityId: null,
  fromCityId: null,
  customerName: '',
  phone: '',
  price: '',
  weightKg: '',
}

export const NEW_PACKAGE_DRAFT_KEY = 'pletl.newPackageDraft'
const LAST_FROM_KEY = 'pletl.lastFromCity'

function lastFromCity(): string | null {
  try {
    return localStorage.getItem(LAST_FROM_KEY)
  } catch {
    return null
  }
}

/**
 * Registers a new package, or edits one (`existing`). Destination first: typing a city shows the
 * routes that go there; then the start city is picked from the chosen route.
 * What was typed is kept if saving fails (and, for new packages, across a page reload).
 */
export function PackageForm({
  existing,
  onSaved,
  onCancel,
}: {
  existing?: Package
  onSaved: (saved: Package) => void
  onCancel?: () => void
}) {
  const { t, amountForInput } = useI18n()
  const [draft, setDraft, clearDraft] = useSessionState<Draft>(
    existing ? null : NEW_PACKAGE_DRAFT_KEY,
    existing
      ? {
          destination: existing.toCity,
          routeId: existing.routeId,
          toCityId: existing.toCityId,
          fromCityId: existing.fromCityId,
          customerName: existing.customerName,
          phone: existing.phone,
          price: amountForInput(existing.price),
          weightKg: amountForInput(existing.weightKg, false),
        }
      : EMPTY,
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const fieldErrors = error instanceof ApiError ? error.fieldErrors : {}

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }))

  // --- Route search -------------------------------------------------------
  const destination = useDebounced(draft.destination.trim(), 150)
  const search = useLoad(
    () => (destination ? api.listRoutes(destination) : Promise.resolve([] as Route[])).then((routes) => ({ destination, routes })),
    destination,
  )
  const current = search.data && search.data.destination === destination ? search.data : undefined
  const results = current?.routes
  const route = results?.find((r) => r.id === draft.routeId) ?? null
  const searching = draft.destination.trim() !== '' && (draft.destination.trim() !== destination || !current)

  // Keep the selection consistent with the search results.
  useEffect(() => {
    if (!results) return
    setDraft((d) => {
      let selected = results.find((r) => r.id === d.routeId) ?? null
      if (!selected && results.length === 1) selected = results[0]
      if (!selected) {
        return d.routeId === null && d.toCityId === null && d.fromCityId === null ? d : { ...d, routeId: null, toCityId: null, fromCityId: null }
      }
      const toCityId = selected.matchedCityIds.includes(d.toCityId ?? -1) ? d.toCityId : selected.matchedCityIds[0]
      let fromCityId = d.fromCityId
      const onRoute = (id: number | null) => id !== null && selected.cities.some((c) => c.id === id)
      if (!onRoute(fromCityId) || fromCityId === toCityId) {
        const remembered = lastFromCity()
        fromCityId = selected.cities.find((c) => c.name === remembered && c.id !== toCityId)?.id ?? null
      }
      if (d.routeId === selected.id && d.toCityId === toCityId && d.fromCityId === fromCityId) return d
      return { ...d, routeId: selected.id, toCityId, fromCityId }
    })
  }, [results, setDraft])

  function chooseRoute(r: Route) {
    setDraft((d) => {
      const toCityId = r.matchedCityIds[0] ?? null
      const remembered = lastFromCity()
      const keepFrom = r.cities.some((c) => c.id === d.fromCityId) && d.fromCityId !== toCityId
      const fromCityId = keepFrom ? d.fromCityId : (r.cities.find((c) => c.name === remembered && c.id !== toCityId)?.id ?? null)
      return { ...d, routeId: r.id, toCityId, fromCityId }
    })
  }

  // --- Saving ---------------------------------------------------------------
  const formRef = useRef<HTMLFormElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError(null)
    const input = {
      customerName: draft.customerName,
      phone: draft.phone,
      routeId: draft.routeId,
      fromCityId: draft.fromCityId,
      toCityId: draft.toCityId,
      price: draft.price,
      weightKg: draft.weightKg,
    }
    try {
      const saved = existing ? await api.updatePackage(existing.id, input) : await api.createPackage(input)
      try {
        localStorage.setItem(LAST_FROM_KEY, saved.fromCity)
      } catch {
        // not remembered; no harm
      }
      clearDraft()
      onSaved(saved)
    } catch (err) {
      setError(err)
      setSaving(false)
      if (err instanceof ApiError && (err.fieldErrors.routeId || err.code === 'route.notFound')) search.reload()
      // Bring the first problem into view.
      requestAnimationFrame(() => {
        const target = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]')
        ;(target ?? formRef.current?.querySelector<HTMLElement>('[role="alert"]'))?.focus({ preventScroll: true })
        ;(target ?? formRef.current?.querySelector<HTMLElement>('[role="alert"]'))?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      })
    }
  }

  const routeError = fieldErrors.routeId
  const toError = fieldErrors.toCityId
  const fromError = fieldErrors.fromCityId
  const errText = (code?: string, params?: Record<string, string | number>) => (code ? t(`errors.${code}`, params) : undefined)
  const toCity = route?.cities.find((c) => c.id === draft.toCityId)
  const matchedOnRoute = route?.cities.filter((c) => route.matchedCityIds.includes(c.id)) ?? []

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="space-y-5">
      {error !== null && (
        <div tabIndex={-1} className="outline-none">
          <ErrorBanner>
            {error instanceof ApiError && error.code === 'validation'
              ? t('form.fixErrors')
              : t(errorMessage(error).key, errorMessage(error).params)}
          </ErrorBanner>
        </div>
      )}

      {/* 1. Destination and route */}
      <section className="card p-4 sm:p-6">
        <Field label={<span className="text-base">{t('form.destination')}</span>} hint={!draft.destination ? t('form.destinationHint') : undefined} error={errText(routeError)}>
          {(props) => (
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-neutral-500" />
              <input
                {...props}
                autoFocus={!existing}
                type="text"
                enterKeyHint="next"
                autoComplete="off"
                autoCapitalize="words"
                spellCheck={false}
                className="input min-h-14 pr-12 pl-12 text-lg font-medium"
                placeholder={t('form.destinationPlaceholder')}
                value={draft.destination}
                onChange={(e) => set('destination', e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.preventDefault()
                }}
              />
              {searching ? (
                <Spinner className="absolute top-1/2 right-4 -translate-y-1/2 text-neutral-400" />
              ) : (
                draft.destination && (
                  <button type="button" className="btn-icon absolute top-1/2 right-1 -translate-y-1/2" aria-label={t('common.clear')} onClick={() => set('destination', '')}>
                    <XIcon size={18} />
                  </button>
                )
              )}
            </div>
          )}
        </Field>

        <div aria-live="polite">
          {search.error !== null && destination && !current ? (
            <div className="mt-4">
              <ErrorBanner>
                {t('form.routesLoadError')} {t(errorMessage(search.error).key)}{' '}
                <button type="button" className="font-semibold underline" onClick={search.reload}>
                  {t('common.retry')}
                </button>
              </ErrorBanner>
            </div>
          ) : results && destination && results.length === 0 ? (
            <div className="mt-4 rounded-xl bg-neutral-100 p-4 animate-fade-in">
              <p className="font-semibold">{t('form.noRouteTitle', { city: destination })}</p>
              <p className="mt-1 text-neutral-600">{t('form.noRouteText')}</p>
              <Link to="/routes" className="btn-dark mt-3">
                <RouteIcon size={18} />
                {t('form.goToRoutes')}
              </Link>
            </div>
          ) : results && results.length > 0 ? (
            <div className="mt-5 animate-fade-in">
              <p className="mb-2 text-sm font-semibold text-neutral-700">
                {results.length > 1 ? t('form.chooseRoute') + ' · ' : ''}
                {t('form.routesFound', { count: results.length, city: destination })}
              </p>
              <div role="radiogroup" aria-label={t('form.chooseRoute')} className="space-y-2" data-invalid={Boolean(routeError)}>
                {results.map((r) => (
                  <RouteOption key={r.id} route={r} selected={r.id === draft.routeId} toCityId={r.id === draft.routeId ? draft.toCityId : null} onSelect={() => chooseRoute(r)} />
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {route && matchedOnRoute.length > 1 && (
          <fieldset className="mt-5" data-invalid={Boolean(toError)}>
            <legend className="label">{t('form.chooseTo')}</legend>
            <div role="radiogroup" className="flex flex-wrap gap-2">
              {matchedOnRoute.map((c) => (
                <button key={c.id} type="button" role="radio" aria-checked={c.id === draft.toCityId} className="chip" onClick={() => set('toCityId', c.id)}>
                  {c.name}
                </button>
              ))}
            </div>
          </fieldset>
        )}
        {toError && !route && <p className="mt-2 text-sm font-medium text-red-700">{errText(toError)}</p>}
      </section>

      {/* 2. Start city */}
      {route && (
        <section className="card p-4 animate-fade-in sm:p-6" aria-labelledby="from-label">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h3 id="from-label" className="text-base font-semibold">
              {t('form.chooseFrom')}
            </h3>
            {toCity && (
              <span className="inline-flex items-center gap-1.5 text-sm text-neutral-600">
                {t('form.to')}
                <ArrowRightIcon size={14} className="text-brand" />
                <strong className="text-ink">{toCity.name}</strong>
              </span>
            )}
          </div>
          <div role="radiogroup" aria-labelledby="from-label" className="flex flex-wrap gap-2" data-invalid={Boolean(fromError)} tabIndex={fromError ? -1 : undefined}>
            {route.cities
              .filter((c) => c.id !== draft.toCityId)
              .map((c) => (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={c.id === draft.fromCityId}
                  className="chip"
                  onClick={() => {
                    set('fromCityId', c.id)
                    if (!draft.customerName) nameRef.current?.focus()
                  }}
                >
                  {c.id === draft.fromCityId && <CheckIcon size={16} strokeWidth={3} />}
                  {c.name}
                </button>
              ))}
          </div>
          {(fromError || toError) && <p className="mt-2 text-sm font-medium text-red-700">{errText(fromError ?? toError)}</p>}
        </section>
      )}

      {/* 3. Customer, price, weight */}
      <section className="card space-y-4 p-4 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('form.customerName')} error={errText(fieldErrors.customerName)}>
            {(props) => (
              <input
                {...props}
                ref={nameRef}
                type="text"
                autoComplete="off"
                autoCapitalize="words"
                enterKeyHint="next"
                className="input"
                value={draft.customerName}
                onChange={(e) => set('customerName', e.target.value)}
              />
            )}
          </Field>
          <Field label={t('form.phone')} error={errText(fieldErrors.phone)}>
            {(props) => (
              <input
                {...props}
                type="tel"
                inputMode="tel"
                autoComplete="off"
                enterKeyHint="next"
                className="input tabular-nums"
                placeholder={t('form.phonePlaceholder')}
                value={draft.phone}
                onChange={(e) => set('phone', e.target.value)}
              />
            )}
          </Field>
        </div>
        <div className="grid grid-cols-[3fr_2fr] gap-4">
          <Field label={t('form.price')} error={errText(fieldErrors.price)}>
            {(props) => (
              <div className="relative">
                <input
                  {...props}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  enterKeyHint="next"
                  className="input pr-10 text-lg font-semibold tabular-nums"
                  placeholder={t('form.pricePlaceholder')}
                  value={draft.price}
                  onChange={(e) => set('price', e.target.value)}
                />
                <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 font-semibold text-neutral-500">€</span>
              </div>
            )}
          </Field>
          <Field label={t('form.weight')} optional={t('common.optional')} error={errText(fieldErrors.weightKg)}>
            {(props) => (
              <div className="relative">
                <input
                  {...props}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  enterKeyHint="done"
                  className="input pr-11 tabular-nums"
                  value={draft.weightKg}
                  onChange={(e) => set('weightKg', e.target.value)}
                />
                <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-neutral-500">kg</span>
              </div>
            )}
          </Field>
        </div>
      </section>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {onCancel && (
          <button type="button" className="btn-ghost" onClick={onCancel}>
            {t('common.cancel')}
          </button>
        )}
        <button type="submit" className="btn-primary min-h-14 text-lg sm:min-w-56" disabled={saving}>
          {saving ? (
            <>
              <Spinner /> {t('common.saving')}
            </>
          ) : existing ? (
            t('form.submitEdit')
          ) : (
            t('form.submit')
          )}
        </button>
      </div>
    </form>
  )
}

/** One route in the search results: its name and all its cities, with the match highlighted. */
function RouteOption({ route, selected, toCityId, onSelect }: { route: Route; selected: boolean; toCityId: number | null; onSelect: () => void }) {
  const { t } = useI18n()
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`block w-full rounded-xl p-4 text-left transition ${
        selected ? 'bg-brand-soft/60 ring-2 ring-brand' : 'bg-white ring-1 ring-neutral-300 hover:ring-neutral-500'
      }`}
    >
      <span className="flex items-center justify-between gap-3">
        <span className="font-bold">{route.name}</span>
        <span
          className={`grid size-6 shrink-0 place-items-center rounded-full transition ${selected ? 'bg-brand text-white' : 'ring-2 ring-neutral-300'}`}
          aria-hidden="true"
        >
          {selected && <CheckIcon size={14} strokeWidth={3} />}
        </span>
      </span>
      {selected && <span className="sr-only">{t('form.selected')}</span>}
      <span className="mt-2 flex flex-wrap items-center gap-x-1 gap-y-1 text-[15px] leading-6 text-neutral-700">
        {route.cities.map((c, i) => {
          const matched = route.matchedCityIds.includes(c.id)
          const isTo = selected ? c.id === toCityId : matched
          return (
            <Fragment key={c.id}>
              {i > 0 && <span className="text-neutral-400" aria-hidden="true">›</span>}
              <span className={matched ? `rounded-md px-1.5 font-bold ${isTo ? 'bg-brand text-white' : 'bg-brand-soft text-brand-strong'}` : ''}>{c.name}</span>
            </Fragment>
          )
        })}
      </span>
    </button>
  )
}
