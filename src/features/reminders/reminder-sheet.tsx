import { messages } from '@/shared/messages'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'
import { ReminderForm } from './reminder-form'
import { useReminders } from './use-reminders'

export const NEW_REMINDER = 'reminder-new'

export function ReminderSheet({ date }: { date?: string }) {
  const { overlay, close } = useOverlay()
  const { data: reminders } = useReminders()
  const edited = reminders?.find(({ id }) => id === overlay)

  return (
    <Sheet
      title={edited ? messages.calendar.editReminder : messages.calendar.newReminder}
      open={overlay === NEW_REMINDER || Boolean(edited)}
      onClose={close}
    >
      <ReminderForm edited={edited} {...(date ? { date } : {})} onClose={close} />
    </Sheet>
  )
}
