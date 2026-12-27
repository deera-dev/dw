import { messages } from '@/shared/messages'
import { Field } from '@/shared/ui/field'
import type { TimeEntry } from './reminder-values'

type TimesFieldProps = {
  times: TimeEntry[]
  canAdd: boolean
  onChange: (times: TimeEntry[]) => void
}

const SMALL_BUTTON = 'press min-h-13 rounded-control bg-raised px-4 font-bold'

export function TimesField({ times, canAdd, onChange }: TimesFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      {times.map(({ id, clock }, index) => (
        <div key={id} className="flex items-end gap-2">
          <Field
            type="time"
            className="flex-1"
            label={
              times.length > 1
                ? messages.calendar.numberedTime(index + 1)
                : messages.calendar.time
            }
            value={clock}
            onChange={({ target }) =>
              onChange(times.with(index, { id, clock: target.value }))
            }
          />
          {times.length > 1 ? (
            <button
              type="button"
              aria-label={messages.calendar.removeTime(index + 1)}
              className={SMALL_BUTTON}
              onClick={() => onChange(times.toSpliced(index, 1))}
            >
              {messages.actions.remove}
            </button>
          ) : null}
        </div>
      ))}
      {canAdd ? (
        <button
          type="button"
          className={SMALL_BUTTON}
          onClick={() =>
            onChange([...times, { id: (times.at(-1)?.id ?? 0) + 1, clock: '' }])
          }
        >
          {messages.calendar.addTime}
        </button>
      ) : null}
    </div>
  )
}
