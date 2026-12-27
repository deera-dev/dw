import { type ComponentProps, useId } from 'react'

export function TextArea({
  label,
  ...rest
}: ComponentProps<'textarea'> & { label: string }) {
  const id = useId()
  return (
    <div className="rounded-control bg-raised has-focus-visible:outline-3 has-focus-visible:outline-ink has-focus-visible:outline-offset-2">
      <label htmlFor={id} className="block px-4 pt-2.5 text-muted text-sm">
        {label}
      </label>
      <textarea
        id={id}
        rows={4}
        className="field-sizing-content block min-h-24 w-full resize-none rounded-control bg-transparent px-4 pt-1 pb-3 text-ink outline-none"
        {...rest}
      />
    </div>
  )
}
