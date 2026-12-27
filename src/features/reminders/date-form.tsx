import { useState } from 'react'
import { nextYearly, toDateKey, toIso } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
import { IMPORTANT_DATE, type Reminder } from './reminder-values'
import { useAddReminder, useRemoveReminder, useUpdateReminder } from './use-reminders'

const MORNING = '08:00'

export function DateForm({
  edited,
  onClose,
}: {
  edited: Reminder | undefined
  onClose: () => void
}) {
  const userId = useUserId()
  const addReminder = useAddReminder()
  const updateReminder = useUpdateReminder()
  const removeReminder = useRemoveReminder()
  const [title, setTitle] = useState(edited?.title ?? '')
  const [date, setDate] = useState(edited ? toDateKey(new Date(edited.start_at)) : '')

  function save() {
    if (!title.trim()) return messages.calendar.dateTitleMissing
    if (!date) return messages.calendar.dateMissing
    const next = nextYearly(toIso(date, MORNING), toDateKey(new Date()))
    const values = { title: title.trim(), start_at: toIso(next, MORNING) }
    if (edited) return updateReminder.mutateAsync({ id: edited.id, patch: values })
    return addReminder.mutateAsync({
      ...values,
      created_by: userId,
      category: IMPORTANT_DATE,
      recurrence: 'tahunan',
      is_urgent: false,
    })
  }

  return (
    <EntryForm
      onSave={save}
      onClose={onClose}
      removal={
        edited && {
          question: `${messages.calendar.deleteDate} ${edited.title}`,
          remove: () => removeReminder.mutateAsync(edited.id),
        }
      }
    >
      <Field
        label={messages.calendar.dateTitle}
        autoComplete="off"
        value={title}
        onChange={({ target }) => setTitle(target.value)}
      />
      <Field
        type="date"
        label={messages.calendar.date}
        value={date}
        onChange={({ target }) => setDate(target.value)}
      />
    </EntryForm>
  )
}
