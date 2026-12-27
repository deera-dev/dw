import type { Reminder } from '@/features/reminders/reminder-values'
import { useAddReminder, useReminders } from '@/features/reminders/use-reminders'
import type { Plan } from '@/features/travel/api'
import { describeError } from '@/shared/describe-error'
import { formatDay } from '@/shared/format'
import { addDays, toDateKey, toIso } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { Button } from '@/shared/ui/button'
import { FormMessage } from '@/shared/ui/form-message'

const EVENING = '19:00'
const text = messages.travel

type TripReminderProps = { plan: Plan }

function isSet(reminders: Reminder[], title: string, startAt: string): boolean {
  return reminders.some(
    (reminder) =>
      reminder.title === title && Date.parse(reminder.start_at) === Date.parse(startAt),
  )
}

export function TripReminder({ plan }: TripReminderProps) {
  const userId = useUserId()
  const { data: reminders } = useReminders()
  const addReminder = useAddReminder()
  if (!plan.planned_date || !reminders) return null

  const day = addDays(plan.planned_date, -1)
  const startAt = toIso(day, EVENING)
  const title = text.prepareTitle(plan.destination)
  if (Date.parse(startAt) <= Date.now()) return null
  if (isSet(reminders, title, startAt)) {
    return <p className="px-gutter pt-4 text-muted">{text.prepareSet}</p>
  }

  return (
    <div className="panel mt-3 flex flex-col gap-3">
      <div>
        <p className="font-bold text-lg">{title}</p>
        <p className="text-muted">
          {text.prepareWhen(formatDay(day, toDateKey(new Date())))}
        </p>
      </div>
      <FormMessage
        problem={
          addReminder.isError
            ? `${messages.errors.notSaved}. ${describeError(addReminder.error)}`
            : null
        }
      />
      <Button
        quiet
        className="bg-raised"
        busy={addReminder.isPending}
        onClick={() =>
          addReminder.mutate({
            title,
            start_at: startAt,
            created_by: userId,
            category: 'umum',
            recurrence: 'sekali',
            is_urgent: true,
          })
        }
      >
        {text.prepareAsk}
      </Button>
    </div>
  )
}
