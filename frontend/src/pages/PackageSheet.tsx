import { useState, type ReactNode } from 'react'
import { useLocation, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { api, errorMessage, type Package } from '../api'
import { CopyButton } from '../components/CopyButton'
import { ArrowRightIcon, PencilIcon, PhoneIcon, TrashIcon } from '../components/Icons'
import { ConfirmDialog, Sheet } from '../components/Overlay'
import { ErrorBanner, ErrorState, LoadingBlock } from '../components/States'
import { useToast } from '../components/toast'
import { useI18n } from '../i18n/context'
import { telHref, useLoad } from '../lib/hooks'
import type { HubContext } from './HubPage'
import { PackageForm } from './PackageForm'

/** Package details over the hub: view, edit, delete. Address: /packages/:id */
export function PackageSheet() {
  const { t } = useI18n()
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { refresh } = useOutletContext<HubContext>()
  const toast = useToast()
  const pkg = useLoad(() => api.getPackage(Number(id)), String(id))
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<unknown>(null)

  const close = () => navigate({ pathname: '/', search: location.search })

  async function remove(p: Package) {
    setDeleting(true)
    try {
      await api.deletePackage(p.id)
      toast(t('details.deleted', { code: p.code }))
      refresh()
      close()
    } catch (error) {
      setDeleteError(error)
      setDeleting(false)
    }
  }

  const data = pkg.data
  const title = data ? (editing ? t('details.editTitle', { code: data.code }) : t('details.title', { code: data.code })) : t('common.loading')

  return (
    <Sheet
      title={title}
      onClose={editing ? () => setEditing(false) : close}
      footer={
        data && !editing ? (
          <div className="flex gap-3">
            <button type="button" className="btn-dark flex-1" onClick={() => setEditing(true)}>
              <PencilIcon size={18} />
              {t('common.edit')}
            </button>
            <button
              type="button"
              className="btn-ghost text-red-700 ring-red-200 hover:bg-red-50 hover:ring-red-300"
              onClick={() => {
                setDeleteError(null)
                setConfirming(true)
              }}
            >
              <TrashIcon size={18} />
              {t('common.delete')}
            </button>
          </div>
        ) : undefined
      }
    >
      {pkg.error && !data ? (
        <ErrorState title={t('details.loadError')} error={pkg.error} onRetry={pkg.reload} />
      ) : !data ? (
        <LoadingBlock />
      ) : editing ? (
        <PackageForm
          existing={data}
          onCancel={() => setEditing(false)}
          onSaved={() => {
            toast(t('details.saved'))
            setEditing(false)
            pkg.reload()
            refresh()
          }}
        />
      ) : (
        <Details pkg={data} />
      )}

      {confirming && data && (
        <ConfirmDialog
          title={t('details.deleteTitle')}
          text={t('details.deleteText', { code: data.code, name: data.customerName })}
          confirmLabel={t('details.deleteConfirm')}
          busy={deleting}
          error={
            deleteError ? <ErrorBanner>{t(errorMessage(deleteError).key, errorMessage(deleteError).params)}</ErrorBanner> : undefined
          }
          onConfirm={() => remove(data)}
          onCancel={() => setConfirming(false)}
        />
      )}
    </Sheet>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3.5">
      <dt className="text-neutral-600">{label}</dt>
      <dd className="text-right font-semibold">{children}</dd>
    </div>
  )
}

function Details({ pkg }: { pkg: Package }) {
  const { t, price, weight, longDate } = useI18n()
  return (
    <div className="space-y-5">
      <div className="card p-5 text-center">
        <div className="text-sm font-medium text-neutral-600">{t('details.code')}</div>
        <div className="mt-1 font-mono text-3xl font-bold tracking-[0.12em] break-all sm:text-4xl">{pkg.code}</div>
        <CopyButton text={pkg.code} label={t('details.copyCode')} className="btn-ghost mt-4 w-full sm:w-auto" />
        {pkg.sample && (
          <div className="mt-3 inline-block rounded-full bg-neutral-100 px-3 py-1 text-xs font-semibold text-neutral-600">
            {t('details.sample')}
          </div>
        )}
      </div>

      <div className="card p-5">
        <div className="text-sm font-medium text-neutral-600">{t('details.customer')}</div>
        <div className="mt-1 text-xl font-bold">{pkg.customerName}</div>
        <a
          href={telHref(pkg.phone)}
          className="mt-3 flex min-h-12 items-center justify-between gap-3 rounded-xl bg-neutral-100 px-4 font-semibold transition hover:bg-neutral-200"
        >
          <span className="tabular-nums">{pkg.phone}</span>
          <span className="inline-flex items-center gap-2 text-brand">
            <PhoneIcon size={18} />
            {t('details.call')}
          </span>
        </a>
      </div>

      <div className="card px-5 py-1">
        <dl className="divide-y divide-neutral-100">
          <div className="flex items-center gap-3 py-4">
            <div className="min-w-0 flex-1">
              <dt className="text-sm text-neutral-600">{t('details.from')}</dt>
              <dd className="text-lg font-bold">{pkg.fromCity}</dd>
            </div>
            <ArrowRightIcon className="shrink-0 text-brand" />
            <div className="min-w-0 flex-1 text-right">
              <dt className="text-sm text-neutral-600">{t('details.to')}</dt>
              <dd className="text-lg font-bold">{pkg.toCity}</dd>
            </div>
          </div>
          <Row label={t('details.route')}>{pkg.routeName}</Row>
          <Row label={t('details.price')}>
            <span className="text-lg tabular-nums">{price(pkg.price)}</span>
          </Row>
          <Row label={t('details.weight')}>
            {pkg.weightKg ? <span className="tabular-nums">{weight(pkg.weightKg)}</span> : <span className="font-normal text-neutral-500">{t('details.noWeight')}</span>}
          </Row>
          <Row label={t('details.registered')}>{longDate(pkg.createdAt)}</Row>
        </dl>
      </div>
    </div>
  )
}
