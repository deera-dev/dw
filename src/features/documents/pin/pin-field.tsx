import type { ChangeEvent } from 'react'
import { Field } from '@/shared/ui/field'

export const PIN_LENGTH = 6

type PinFieldProps = {
  label: string
  value: string
  isHidden?: boolean
  autoFocus?: boolean
  submitsWhenFull?: boolean
  onChange: (value: string) => void
}

export function PinField({
  label,
  value,
  isHidden = false,
  autoFocus = false,
  submitsWhenFull = false,
  onChange,
}: PinFieldProps) {
  function type({ target }: ChangeEvent<HTMLInputElement>) {
    const digits = target.value.replace(/\D/g, '').slice(0, PIN_LENGTH)
    onChange(digits)
    if (submitsWhenFull && digits.length === PIN_LENGTH) {
      setTimeout(() => target.form?.requestSubmit())
    }
  }

  return (
    <Field
      label={label}
      inputMode="numeric"
      autoComplete="off"
      autoFocus={autoFocus}
      maxLength={PIN_LENGTH}
      value={value}
      {...(isHidden && { style: { WebkitTextSecurity: 'disc' } as object })}
      onChange={type}
    />
  )
}
