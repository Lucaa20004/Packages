import { Fragment, useState } from 'react'
import { api, ApiError, errorMessage, type Route } from '../api'
import { PencilIcon, PlusIcon, RouteIcon, TrashIcon } from '../components/Icons'
import { ConfirmDialog, Sheet } from '../components/Overlay'
import { EmptyState, ErrorBanner, ErrorState, LoadingBlock } from '../components/States'
import { useToast } from '../components/toast'
import { useI18n } from '../i18n/context'
import { useLoad } from '../lib/hooks'
import { RouteEditor } from './RouteEditor'

type Editing = { mode: 'create' } | { mode: 'edit'; route: Route } | null

export function RoutesPage() {
  const { t } = useI18n()
  const toast = useToast()
  const routes = useLoad(() => api.listRoutes(), 'routes')
  const samples = useLoad(() => api.sampleCounts(), 'samples')
  const [editing, setEditing] = useState<Editing>(null)
  const [deleting, setDeleting] = useState<Route | null>(null)
  const [busy, setBusy] = useState(false)
  const [deleteError, setDeleteError] = useState<unknown>(null)
  const [removingSamples, setRemovingSamples] = useState(false)

  function reloadAll() {
    routes.reload()
    samples.reload()
  }

  async function confirmDelete(route: Route) {
    setBusy(true)
    try {
      await api.deleteRoute(route.id)
      toast(t('routes.deleted'))
      setDeleting(null)
      reloadAll()
    } catch (error) {
      setDeleteError(error)
    } finally {
      setBusy(false)
    }
  }

  async function confirmRemoveSamples() {
    setBusy(true)
    try {
      await api.removeSamples()
      toast(t('routes.samplesRemoved'))
      setRemovingSamples(false)
      reloadAll()
    } catch (error) {
      setDeleteError(error)
    } finally {
      setBusy(false)
    }
  }

  const list = routes.data
  const sampleCounts = samples.data

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t('routes.title')}</h1>
          <p className="mt-2 max-w-xl text-neutral-600">{t('routes.subtitle')}</p>
        </div>
        <button type="button" className="btn-dark" onClick={() => setEditing({ mode: 'create' })}>
          <PlusIcon strokeWidth={2.5} />
          {t('routes.newRoute')}
        </button>
      </div>

      <section className="mt-8">
        {routes.error && !list ? (
          <div className="card">
            <ErrorState title={t('routes.loadError')} error={routes.error} onRetry={routes.reload} />
          </div>
        ) : !list ? (
          <LoadingBlock />
        ) : list.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={<RouteIcon size={30} />}
              title={t('routes.emptyTitle')}
              text={t('routes.emptyText')}
              action={
                <button type="button" className="btn-dark" onClick={() => setEditing({ mode: 'create' })}>
                  <PlusIcon strokeWidth={2.5} />
                  {t('routes.newRoute')}
                </button>
              }
            />
          </div>
        ) : (
          <ul className="grid gap-4 lg:grid-cols-2">
            {list.map((route) => (
              <li key={route.id} className="card flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold tracking-tight">
                      {route.name}
                      {route.sample && (
                        <span className="ml-2 inline-block rounded-full bg-neutral-100 px-2.5 py-0.5 align-middle text-xs font-semibold text-neutral-600">
                          {t('routes.sample')}
                        </span>
                      )}
                    </h2>
                    <p className="mt-0.5 text-sm text-neutral-600">
                      {t('routes.cities', { count: route.cities.length })} ·{' '}
                      {route.packageCount > 0 ? t('routes.packages', { count: route.packageCount }) : t('routes.noPackages')}
                    </p>
                  </div>
                  <div className="-mt-1 -mr-2 flex shrink-0">
                    <button type="button" className="btn-icon" onClick={() => setEditing({ mode: 'edit', route })} aria-label={`${t('common.edit')}: ${route.name}`}>
                      <PencilIcon />
                    </button>
                    <button
                      type="button"
                      className="btn-icon hover:bg-red-50 hover:text-red-700"
                      onClick={() => {
                        setDeleteError(null)
                        setDeleting(route)
                      }}
                      aria-label={`${t('common.delete')}: ${route.name}`}
                    >
                      <TrashIcon />
                    </button>
                  </div>
                </div>
                <ol className="mt-4 flex flex-wrap items-center gap-x-1.5 gap-y-1.5 text-[15px] text-neutral-800">
                  {route.cities.map((city, i) => (
                    <Fragment key={city.id}>
                      {i > 0 && (
                        <li aria-hidden="true" className="text-neutral-400">
                          ›
                        </li>
                      )}
                      <li className={i === 0 || i === route.cities.length - 1 ? 'font-semibold' : ''}>{city.name}</li>
                    </Fragment>
                  ))}
                </ol>
              </li>
            ))}
          </ul>
        )}
      </section>

      {sampleCounts && (sampleCounts.routes > 0 || sampleCounts.packages > 0) && (
        <aside className="mt-10 rounded-2xl border border-dashed border-neutral-300 p-5 sm:flex sm:items-center sm:justify-between sm:gap-6">
          <div>
            <h2 className="font-bold">{t('routes.samplesTitle')}</h2>
            <p className="mt-1 text-sm text-neutral-600">{t('routes.samplesText', { routes: sampleCounts.routes, packages: sampleCounts.packages })}</p>
          </div>
          <button
            type="button"
            className="btn-ghost mt-4 shrink-0 sm:mt-0"
            onClick={() => {
              setDeleteError(null)
              setRemovingSamples(true)
            }}
          >
            <TrashIcon size={18} />
            {t('routes.samplesRemove')}
          </button>
        </aside>
      )}

      {editing && (
        <Sheet title={editing.mode === 'edit' ? t('routes.editTitle') : t('routes.createTitle')} onClose={() => setEditing(null)}>
          <RouteEditor
            route={editing.mode === 'edit' ? editing.route : undefined}
            onCancel={() => setEditing(null)}
            onSaved={() => {
              toast(t('routes.saved'))
              setEditing(null)
              reloadAll()
            }}
          />
        </Sheet>
      )}

      {deleting && (
        <ConfirmDialog
          title={deleting.packageCount > 0 ? t('routes.deleteBlockedTitle', { name: deleting.name }) : t('routes.deleteTitle', { name: deleting.name })}
          text={deleting.packageCount > 0 ? t('routes.deleteBlocked', { count: deleting.packageCount }) : t('routes.deleteText')}
          confirmLabel={t('routes.deleteConfirm')}
          busy={busy}
          blocked={deleting.packageCount > 0}
          error={deleteError ? <ErrorBanner>{t(errorMessage(deleteError).key, errorMessage(deleteError).params)}</ErrorBanner> : undefined}
          onConfirm={() => confirmDelete(deleting)}
          onCancel={() => {
            setDeleting(null)
            if (deleteError instanceof ApiError && deleteError.code === 'route.inUse') reloadAll()
          }}
        />
      )}

      {removingSamples && (
        <ConfirmDialog
          title={t('routes.samplesConfirmTitle')}
          text={t('routes.samplesConfirmText')}
          confirmLabel={t('routes.samplesRemove')}
          busy={busy}
          error={deleteError ? <ErrorBanner>{t(errorMessage(deleteError).key)}</ErrorBanner> : undefined}
          onConfirm={confirmRemoveSamples}
          onCancel={() => setRemovingSamples(false)}
        />
      )}
    </div>
  )
}
