import type { ReactNode } from 'react'

type CheckRowProps = {
  label: string
  detail?: ReactNode
  checked: boolean
  crossOut?: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
  action?: ReactNode
}

export function CheckLine({
  label,
  detail,
  checked,
  crossOut = false,
  disabled = false,
  onChange,
  action,
}: CheckRowProps) {
  return (
    <div className="flex items-center gap-2 pr-3">
      <label className="flex min-h-15 min-w-0 flex-1 cursor-pointer items-start gap-3.5 py-3 pl-gutter has-disabled:cursor-default">
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={({ target }) => onChange(target.checked)}
          className="mt-0.5 size-6 shrink-0 accent-action"
        />
        <span className="min-w-0 break-words">
          <span
            className={
              checked && crossOut ? 'block text-faint line-through' : 'block font-bold'
            }
          >
            {label}
          </span>{' '}
          {detail ? <span className="block text-faint text-sm">{detail}</span> : null}
        </span>
      </label>
      {action}
    </div>
  )
}

export function CheckRow(props: CheckRowProps) {
  return (
    <li>
      <CheckLine {...props} />
    </li>
  )
}
