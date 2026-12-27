import { Chevron } from './chevron'

type PeriodNavProps = {
  label: string
  previous: string
  next: string
  onMove: (step: -1 | 1) => void
}

const ARROW = 'press flex size-11 items-center justify-center rounded-full bg-card'

export function PeriodNav({ label, previous, next, onMove }: PeriodNavProps) {
  return (
    <div className="flex items-center justify-between gap-2 px-gutter pt-4">
      <button
        type="button"
        aria-label={previous}
        onClick={() => onMove(-1)}
        className={ARROW}
      >
        <Chevron back />
      </button>
      <h2 aria-live="polite" className="font-bold text-lg">
        {label}
      </h2>
      <button type="button" aria-label={next} onClick={() => onMove(1)} className={ARROW}>
        <Chevron />
      </button>
    </div>
  )
}
