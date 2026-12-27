import { formatDay, formatShortDay } from '@/shared/format'
import { addDays } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { MEAL_TYPES } from './meal-types'

type WeekStripProps = {
  weekStart: string
  selected: string
  today: string
  countOn: (date: string) => number
  onSelect: (date: string) => void
}

export function WeekStrip({
  weekStart,
  selected,
  today,
  countOn,
  onSelect,
}: WeekStripProps) {
  const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index))
  return (
    <ol className="mt-3 flex gap-1 px-gutter">
      {days.map((date) => {
        const count = countOn(date)
        return (
          <li key={date} className="flex-1">
            <button
              type="button"
              aria-pressed={date === selected}
              aria-label={`${formatDay(date, today)}, ${messages.meals.planned(count)}`}
              onClick={() => onSelect(date)}
              className="press relative flex h-20 w-full flex-col items-center justify-center overflow-hidden rounded-control bg-card text-sm aria-pressed:bg-action aria-pressed:text-on-action"
            >
              <span className={date === today ? 'font-bold' : ''}>
                {formatShortDay(date)}
              </span>
              <span className="font-extrabold text-xl">{Number(date.slice(8))}</span>
              <span
                aria-hidden
                className="absolute bottom-0 left-0 h-1.5 bg-faint"
                style={{ width: `${(count / MEAL_TYPES.length) * 100}%` }}
              />
            </button>
          </li>
        )
      })}
    </ol>
  )
}
