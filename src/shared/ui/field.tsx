import { type ComponentProps, useId } from 'react'

type FieldProps = ComponentProps<'input'> & { label: string; error?: string | null }

export function Field({ label, error, className = '', ...rest }: FieldProps) {
  const id = useId()
  return (
    <div className={className}>
      <div className="relative">
        <label
          htmlFor={id}
          className="pointer-events-none absolute inset-x-4 top-2.5 truncate text-muted text-sm"
        >
          {label}
        </label>
        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className="min-h-16 w-full rounded-control bg-raised px-4 pt-7 pb-2 font-medium text-ink text-lg"
          {...rest}
        />
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="px-4 pt-1.5 text-danger">
          {error}
        </p>
      ) : null}
    </div>
  )
}
