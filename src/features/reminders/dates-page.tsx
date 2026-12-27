import { Link } from '@tanstack/react-router'
import { formatDate } from '@/shared/format'
import { daysBetween, nextYearly, toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { ListRow } from '@/shared/ui/list-row'
import { LoadError } from '@/shared/ui/load-error'
import { LoadingRows } from '@/shared/ui/loading-rows'
import { PageAction } from '@/shared/ui/page-action'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'
import { DateForm } from './date-form'
import { KnownDatesPanel } from './known-dates-panel'
import { IMPORTANT_DATE } from './reminder-values'
import { useReminders } from './use-reminders'

const NEW_DATE = 'date-new'
const GIFTS = 'Kado'

export function DatesPage() {
  const { overlay, open, close } = useOverlay()
  const { data: reminders, isError } = useReminders()
  const today = toDateKey(new Date())
  const dates = reminders
    ?.filter(({ category }) => category === IMPORTANT_DATE)
    .map((reminder) => ({ reminder, next: nextYearly(reminder.start_at, today) }))
    .sort((a, b) => a.next.localeCompare(b.next))
  const edited = dates?.find(({ reminder }) => reminder.id === overlay)?.reminder

  return (
    <>
      <div className="px-gutter pt-4">
        {isError ? <LoadError /> : null}
        {dates?.length === 0 ? (
          <p className="text-muted">{messages.calendar.noDates}</p>
        ) : null}
      </div>
      <ul>
        {dates?.map(({ reminder, next }) => (
          <ListRow
            key={reminder.id}
            title={reminder.title}
            detail={formatDate(next)}
            value={messages.calendar.daysLeft(daysBetween(today, next))}
            onOpen={() => open(reminder.id)}
          />
        ))}
      </ul>
      {reminders ? <KnownDatesPanel reminders={reminders} /> : null}
      {dates || isError ? null : <LoadingRows />}
      <PageAction>
        <Button onClick={() => open(NEW_DATE)}>{messages.calendar.addDate}</Button>
      </PageAction>
      <Sheet
        title={edited ? messages.calendar.editDate : messages.calendar.newDate}
        open={overlay === NEW_DATE || Boolean(edited)}
        onClose={close}
      >
        {edited ? (
          <Link
            to="/money/ask"
            search={{ name: messages.calendar.giftFor(edited.title), category: GIFTS }}
            replace
            className="pill mb-4 w-full"
          >
            {messages.calendar.planGift}
          </Link>
        ) : null}
        <DateForm edited={edited} onClose={close} />
      </Sheet>
    </>
  )
}
