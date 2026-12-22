import { useId, type ReactNode } from 'react'

/**
 * A labelled form field with an optional hint and error. The child receives the ids it needs:
 * <Field label="Name">{(props) => <input {...props} />}</Field>
 */
export function Field({
  label,
  hint,
  error,
  optional,
  children,
}: {
  label: ReactNode
  hint?: ReactNode
  error?: string
  optional?: string
  children: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode
}) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
        {optional && <span className="ml-1.5 font-normal text-neutral-500">({optional})</span>}
      </label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': describedBy })}
      {error && (
        <p id={errorId} className="mt-1.5 text-sm font-medium text-red-700 animate-fade-in">
          {error}
        </p>
      )}
      {hint && !error && (
        <p id={hintId} className="mt-1.5 text-sm text-neutral-500">
          {hint}
        </p>
      )}
    </div>
  )
}
