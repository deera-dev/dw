import { type ComponentProps, useId } from 'react'

type FieldProps = ComponentProps<'input'> & { label: string; error?: string | null }

export function Field({ label, error, className = '', ...rest }: FieldProps) {
  const id = useId()
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="font-medium text-muted">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className="min-h-13 w-full rounded-control bg-raised px-4 text-ink"
        {...rest}
      />
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-danger">
          {error}
        </p>
      ) : null}
    </div>
  )
}
