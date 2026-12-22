import { useEffect, useState } from 'react'
import { useI18n } from '../i18n/context'
import { copyText } from '../lib/hooks'
import { CheckIcon, CopyIcon } from './Icons'

/** Copies `text`; the label changes to "Copied" for a moment. */
export function CopyButton({ text, label, className = 'btn-ghost' }: { text: string; label?: string; className?: string }) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1800)
    return () => clearTimeout(timer)
  }, [copied])

  return (
    <button
      type="button"
      className={className}
      onClick={async () => setCopied(await copyText(text))}
      aria-live="polite"
    >
      {copied ? <CheckIcon className="text-brand" /> : <CopyIcon />}
      {copied ? t('common.copied') : (label ?? t('common.copy'))}
    </button>
  )
}
