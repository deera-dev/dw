import { describeError } from '@/shared/describe-error'
import { formatDate } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { Button } from '@/shared/ui/button'
import { DetailList } from '@/shared/ui/detail-list'
import { FormMessage } from '@/shared/ui/form-message'
import { SectionTitle } from '@/shared/ui/section-title'
import { usePeople } from '@/shared/use-people'
import { missingDates, toYearlyRow } from './known-dates'
import type { Reminder } from './reminder-values'
import { useAddReminder } from './use-reminders'

export function KnownDatesPanel({ reminders }: { reminders: Reminder[] }) {
  const userId = useUserId()
  const people = usePeople()
  const addReminder = useAddReminder()
  const missing = missingDates(people, reminders, toDateKey(new Date()))
  if (missing.length === 0) return null

  return (
    <section className="pt-3">
      <div className="px-gutter">
        <SectionTitle title={messages.calendar.known} />
      </div>
      <div className="panel flex flex-col gap-3">
        <DetailList
          details={missing.map(({ title, next }) => ({
            id: title,
            label: title,
            value: formatDate(next),
          }))}
        />
        <FormMessage
          problem={
            addReminder.isError
              ? `${messages.errors.notSaved}. ${describeError(addReminder.error)}`
              : null
          }
        />
        <Button
          busy={addReminder.isPending}
          onClick={() =>
            addReminder.mutate(missing.map((date) => toYearlyRow(date, userId)))
          }
        >
          {messages.calendar.addKnown}
        </Button>
      </div>
    </section>
  )
}
