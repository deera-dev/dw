import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { type JudgedAdvice, shortageOf } from './advice'

const percent = (part: number, whole: number) => `${(part / whole) * 100}%`

export function RoomBar({ advice }: { advice: JudgedAdvice }) {
  const { price } = advice
  const room = Math.max(advice.room, 0)
  const missing = shortageOf(advice)
  const whole = Math.max(price, room)
  const text = messages.assistant
  return (
    <div className="px-gutter">
      <div aria-hidden className="flex h-18 overflow-hidden rounded-control bg-raised">
        <span
          className="bg-ink"
          style={{ width: percent(Math.min(price, room), whole) }}
        />
        <span className="bg-danger" style={{ width: percent(missing, whole) }} />
      </div>
      <p className="flex flex-wrap justify-between gap-x-4 px-1 pt-2 text-muted text-sm">
        <span>
          {missing > 0
            ? text.has(formatNumber(room))
            : `${text.needed} ${formatNumber(price)}`}
        </span>
        <span className={missing > 0 ? 'text-danger' : ''}>
          {missing > 0
            ? text.missing(formatNumber(missing))
            : messages.plan.left(formatNumber(room - price))}
        </span>
      </p>
    </div>
  )
}
