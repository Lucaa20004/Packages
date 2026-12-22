import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Package } from '../api'
import { CopyButton } from '../components/CopyButton'
import { ArrowLeftIcon, CheckIcon, PlusIcon } from '../components/Icons'
import { useI18n } from '../i18n/context'
import { PackageForm } from './PackageForm'

export function NewPackagePage() {
  const { t } = useI18n()
  const [saved, setSaved] = useState<Package | null>(null)
  const [formKey, setFormKey] = useState(0)

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [saved])

  if (saved) {
    return (
      <Success
        pkg={saved}
        onAnother={() => {
          setSaved(null)
          setFormKey((k) => k + 1)
        }}
      />
    )
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/" className="mb-4 -ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 font-medium text-neutral-600 hover:text-ink md:hidden">
        <ArrowLeftIcon size={18} />
        {t('nav.hub')}
      </Link>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t('form.newTitle')}</h1>
      <p className="mt-2 mb-6 text-neutral-600">{t('form.newSubtitle')}</p>
      <PackageForm key={formKey} onSaved={setSaved} />
    </div>
  )
}

/** Shown after saving: the new code, big, with the next steps. */
function Success({ pkg, onAnother }: { pkg: Package; onAnother: () => void }) {
  const { t, price } = useI18n()
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])

  return (
    <div className="mx-auto max-w-xl pt-2 text-center animate-pop-in sm:pt-8">
      <div className="mx-auto grid size-16 place-items-center rounded-full bg-brand text-white shadow-lg shadow-brand/30">
        <CheckIcon size={34} strokeWidth={3} />
      </div>
      <h1 ref={heading} tabIndex={-1} className="mt-5 text-2xl font-extrabold tracking-tight outline-none sm:text-3xl">
        {t('success.title')}
      </h1>

      <div className="card mt-6 px-4 py-7 sm:px-8">
        <div className="text-sm font-semibold tracking-wide text-neutral-600 uppercase">{t('success.codeLabel')}</div>
        <div
          className="mt-2 font-mono text-[2.1rem] leading-tight font-extrabold tracking-[0.14em] break-all min-[400px]:text-5xl sm:text-6xl"
          aria-live="polite"
        >
          {pkg.code}
        </div>
        <p className="mt-3 text-neutral-600">{t('success.hint')}</p>
        <p className="mt-4 rounded-xl bg-neutral-100 px-4 py-3 font-medium text-neutral-800">
          {t('success.summary', { name: pkg.customerName, from: pkg.fromCity, to: pkg.toCity, price: price(pkg.price) })}
        </p>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <CopyButton text={pkg.code} label={t('success.copyCode')} className="btn-dark" />
        <button type="button" className="btn-primary" onClick={onAnother}>
          <PlusIcon strokeWidth={2.5} />
          {t('success.addAnother')}
        </button>
        <Link to="/" className="btn-ghost">
          {t('success.goToHub')}
        </Link>
      </div>
    </div>
  )
}
