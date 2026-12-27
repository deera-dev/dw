import { formatNumber } from '@/shared/format'
import { Field } from './field'

type AmountFieldProps = {
  label: string
  digits: string
  onChange: (digits: string) => void
}

export function AmountField({ label, digits, onChange }: AmountFieldProps) {
  return (
    <Field
      label={label}
      inputMode="numeric"
      autoComplete="off"
      value={digits ? formatNumber(Number(digits)) : ''}
      onChange={({ target }) => onChange(target.value.replace(/\D/g, ''))}
    />
  )
}
