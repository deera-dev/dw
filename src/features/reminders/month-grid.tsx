import { formatDay } from '@/shared/format'
import { monthDays, weekdayColumn } from '@/shared/local-date'
import { messages } from '@/shared/messages'

type MonthGridProps = {
  month: string
  selected: string
  today: string
  countOn: (date: string) => number
  onSelect: (date: string) => void
}

const MARK_REM = 0.4
const MOST_MARKS = 5

export function MonthGrid({ month, selected, today, countOn, onSelect }: MonthGridProps) {
  return (
    <div className="grid grid-cols-7 pt-1">
      {messages.calendar.weekdays.map((day) => (
        <span key={day} aria-hidden className="py-2 text-center text-faint text-sm">
          {day}
        </span>
      ))}
      {monthDays(month).map((date) => {
        const count = countOn(date)
        return (
          <button
            key={date}
            type="button"
            aria-pressed={date === selected}
            aria-current={date === today ? 'date' : undefined}
            aria-label={`${formatDay(date, today)}, ${messages.calendar.count(count)}`}
            style={{ gridColumnStart: weekdayColumn(date) }}
            onClick={() => onSelect(date)}
            className="flex h-13 flex-col items-center justify-center gap-1 rounded-control font-medium aria-[current=date]:font-extrabold aria-pressed:bg-action aria-pressed:text-on-action aria-[current=date]:underline aria-[current=date]:underline-offset-4"
          >
            {Number(date.slice(8))}
            <span
              aria-hidden
              className="h-1.5 rounded-full bg-current"
              style={{ width: `${Math.min(count, MOST_MARKS) * MARK_REM}rem` }}
            />
          </button>
        )
      })}
    </div>
  )
}
