import { formatDecimal } from '@/shared/format'
import { messages } from '@/shared/messages'
import { readDecimal } from '@/shared/read-number'
import { Field } from './field'
import { useHold } from './use-hold'

type StepFieldProps = {
  label: string
  value: string
  step?: number
  lowest: number
  highest: number
  onChange: (value: string) => void
}

const BUTTON =
  'press size-14 shrink-0 touch-manipulation select-none rounded-full bg-raised font-bold text-title leading-none disabled:opacity-40'

export function StepField({
  label,
  value,
  step = 1,
  lowest,
  highest,
  onChange,
}: StepFieldProps) {
  const current = readDecimal(value)

  function move(change: number) {
    if (current === null) return
    onChange(formatDecimal(Math.min(highest, Math.max(lowest, current + change))))
  }

  const canGoLower = current !== null && current > lowest
  const canGoHigher = current !== null && current < highest
  const less = useHold(canGoLower, () => move(-step))
  const more = useHold(canGoHigher, () => move(step))

  return (
    <div className="flex items-center gap-2">
      <Field
        className="min-w-0 flex-1"
        label={label}
        inputMode={step < 1 ? 'decimal' : 'numeric'}
        autoComplete="off"
        value={value}
        onChange={({ target }) => onChange(target.value)}
        onClick={({ currentTarget }) => currentTarget.select()}
      />
      <button
        type="button"
        aria-label={messages.actions.less(label)}
        disabled={!canGoLower}
        className={BUTTON}
        {...less}
      >
        <span aria-hidden>−</span>
      </button>
      <button
        type="button"
        aria-label={messages.actions.more(label)}
        disabled={!canGoHigher}
        className={BUTTON}
        {...more}
      >
        <span aria-hidden>+</span>
      </button>
    </div>
  )
}
