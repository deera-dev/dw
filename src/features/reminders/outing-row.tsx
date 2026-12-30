import { formatTime } from '@/shared/format'
import { messages } from '@/shared/messages'
import { TRAVEL_CHOICES } from '@/shared/outing'
import { LIST_ITEM } from '@/shared/ui/list-row'
import { type ComingOuting, describeOuting } from './outing'
import { useUpdateReminder } from './use-reminders'

const text = messages.calendar.outing

export function OutingRow({ outing }: { outing: ComingOuting }) {
  const update = useUpdateReminder()
  const { reminder, startsAt } = outing
  const { id, title, place, travel_minutes: minutes } = reminder
  return (
    <li className={`${LIST_ITEM} px-4 py-3`}>
      <p className="flex items-baseline justify-between gap-3 font-bold text-lg leading-snug">
        <span className="min-w-0 break-words">{title}</span>
        <span className="shrink-0 text-base">{formatTime(startsAt)}</span>
      </p>
      {describeOuting(outing).map((line) => (
        <p key={line} className="break-words text-muted">
          {line}
        </p>
      ))}
      {place && !minutes ? (
        <fieldset className="mt-2 min-w-0">
          <legend className="mb-1.5 font-medium">{text.travel}</legend>
          <div className="flex flex-wrap gap-2">
            {TRAVEL_CHOICES.map((count) => (
              <button
                key={count}
                type="button"
                className="pill"
                disabled={update.isPending}
                onClick={() => update.mutate({ id, patch: { travel_minutes: count } })}
              >
                {text.minutes(count)}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}
    </li>
  )
}
