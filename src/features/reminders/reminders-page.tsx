import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { ListRow } from '@/shared/ui/list-row'
import { LoadError } from '@/shared/ui/load-error'
import { LoadingRows } from '@/shared/ui/loading-rows'
import { PageAction } from '@/shared/ui/page-action'
import { useListSearch } from '@/shared/ui/use-list-search'
import { useOverlay } from '@/shared/use-overlay'
import { NEW_REMINDER, ReminderSheet } from './reminder-sheet'
import {
  CATEGORIES,
  type Category,
  describeSchedule,
  IMPORTANT_DATE,
  type Reminder,
} from './reminder-values'
import { useReminders } from './use-reminders'

const REMINDER_LIST = {
  id: 'reminders',
  label: messages.calendar.searchReminders,
  textOf: ({ title }: Reminder) => title,
  sorts: [
    {
      value: 'name',
      label: messages.list.name,
      compare: (a: Reminder, b: Reminder) => a.title.localeCompare(b.title, 'id'),
    },
    {
      value: 'newest',
      label: messages.list.newest,
      compare: (a: Reminder, b: Reminder) => b.created_at.localeCompare(a.created_at),
    },
  ],
  filters: [
    {
      id: 'category',
      label: messages.calendar.category,
      options: CATEGORIES.filter((value) => value !== IMPORTANT_DATE).map((value) => ({
        value,
        label: messages.calendar.categories[value],
      })),
      test: ({ category }: Reminder, value: string) => category === value,
    },
  ],
}

export function RemindersPage() {
  const { open } = useOverlay()
  const { data, isError } = useReminders()
  const reminders = data?.filter(({ category }) => category !== IMPORTANT_DATE)
  const { field, found, isSearching } = useListSearch(reminders, REMINDER_LIST)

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
      <ul className="pt-4">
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
      {data || isError ? null : <LoadingRows />}
      <PageAction>
        <Button onClick={() => open(NEW_REMINDER)}>{messages.actions.addReminder}</Button>
      </PageAction>
      <ReminderSheet />
    </>
  )
}
