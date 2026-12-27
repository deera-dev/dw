import { type ComponentProps, useId } from 'react'

export function TextArea({
  label,
  ...rest
}: ComponentProps<'textarea'> & { label: string }) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium text-muted">
        {label}
      </label>
      <textarea
        id={id}
        rows={4}
        className="field-sizing-content min-h-28 w-full rounded-control bg-raised px-4 py-3 text-ink"
        {...rest}
      />
    </div>
  )
}
