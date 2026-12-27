import type { ComponentProps } from 'react'

type ButtonProps = ComponentProps<'button'> & { quiet?: boolean; busy?: boolean }

export function Button({
  quiet = false,
  busy = false,
  disabled = false,
  type = 'button',
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || busy}
      aria-busy={busy}
      className={`press flex min-h-15 w-full items-center justify-center gap-2 rounded-full px-6 py-2 font-bold text-lg leading-tight disabled:opacity-60 ${
        quiet ? 'text-ink' : 'bg-action text-on-action'
      } ${className}`}
      {...rest}
    >
      {busy ? (
        <span
          aria-hidden
          className="size-5 animate-spin rounded-full border-2 border-current border-r-transparent"
        />
      ) : null}
      {children}
    </button>
  )
}
