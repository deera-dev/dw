import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { ListRow } from '@/shared/ui/list-row'
import { LoadError } from '@/shared/ui/load-error'
import { PageAction } from '@/shared/ui/page-action'
import { useListSearch } from '@/shared/ui/use-list-search'
import { useOverlay } from '@/shared/use-overlay'
import { NEW_REMINDER, ReminderSheet } from './reminder-sheet'
import { type Category, describeSchedule, IMPORTANT_DATE } from './reminder-values'
import { useReminders } from './use-reminders'

export function RemindersPage() {
  const { open } = useOverlay()
  const { data, isError } = useReminders()
  const reminders = data?.filter(({ category }) => category !== IMPORTANT_DATE)
  const { field, found, isSearching } = useListSearch(
    reminders,
    messages.calendar.searchReminders,
    ({ title }) => title,
  )

  return (
    <>
      <div className="flex flex-col gap-4 px-gutter pt-4">
        {field}
        {isError ? <LoadError /> : null}
        {found?.length === 0 ? (
          <p className="text-muted">
            {isSearching ? messages.calendar.notFound : messages.calendar.noReminders}
          </p>
        ) : null}
      </div>
      <ul className="divide-y divide-line">
        {found?.map((reminder) => (
          <ListRow
            key={reminder.id}
            title={reminder.title}
            detail={describeSchedule(reminder)}
            value={
              <span className="font-medium text-muted text-sm">
                {messages.calendar.categories[reminder.category as Category]}
              </span>
            }
            onOpen={() => open(reminder.id)}
          />
        ))}
      </ul>
      <PageAction>
        <Button onClick={() => open(NEW_REMINDER)}>{messages.actions.addReminder}</Button>
      </PageAction>
      <ReminderSheet />
    </>
  )
}
