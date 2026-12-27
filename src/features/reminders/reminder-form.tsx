import { useState } from 'react'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { Choices } from '@/shared/ui/choices'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
import {
  CATEGORIES,
  emptyValues,
  findProblem,
  RECURRENCES,
  type Reminder,
  type ReminderValues,
  toRow,
  valuesOf,
} from './reminder-values'
import { TimesField } from './times-field'
import { useAddReminder, useRemoveReminder, useUpdateReminder } from './use-reminders'

type ReminderFormProps = {
  edited: Reminder | undefined
  date?: string
  onClose: () => void
}

export function ReminderForm({ edited, date, onClose }: ReminderFormProps) {
  const userId = useUserId()
  const addReminder = useAddReminder()
  const updateReminder = useUpdateReminder()
  const removeReminder = useRemoveReminder()
  const [values, setValues] = useState(() =>
    edited ? valuesOf(edited) : { ...emptyValues(new Date()), ...(date ? { date } : {}) },
  )
  const change = (patch: Partial<ReminderValues>) =>
    setValues((current) => ({ ...current, ...patch }))
  const isDaily = values.recurrence === 'harian'

  function save() {
    const problem = findProblem(values)
    if (problem) return problem
    const row = toRow(values)
    if (edited) return updateReminder.mutateAsync({ id: edited.id, patch: row })
    if (values.recurrence === 'sekali' && Date.parse(row.start_at) < Date.now()) {
      return messages.calendar.alreadyPast
    }
    return addReminder.mutateAsync({ ...row, created_by: userId })
  }

  return (
    <EntryForm
      onSave={save}
      onClose={onClose}
      removal={
        edited && {
          question: `${messages.calendar.deleteReminder} ${edited.title}`,
          remove: () => removeReminder.mutateAsync(edited.id),
        }
      }
    >
      <Field
        label={messages.calendar.reminderTitle}
        autoComplete="off"
        value={values.title}
        onChange={({ target }) => change({ title: target.value })}
      />
      <Choices
        label={messages.calendar.recurrence}
        options={RECURRENCES.map((value) => ({
          value,
          label: messages.calendar.recurrences[value],
        }))}
        value={values.recurrence}
        onChange={(recurrence) => change({ recurrence, times: values.times.slice(0, 1) })}
      />
      <Field
        type="date"
        label={isDaily ? messages.calendar.startDate : messages.calendar.date}
        value={values.date}
        onChange={({ target }) => change({ date: target.value })}
      />
      <TimesField
        times={values.times}
        canAdd={isDaily}
        onChange={(times) => change({ times })}
      />
      <Choices
        label={messages.calendar.howToTell}
        options={[
          { value: 'exact', label: messages.calendar.atTheTime },
          { value: 'digest', label: messages.calendar.inDigest },
        ]}
        value={values.isUrgent ? 'exact' : 'digest'}
        onChange={(value) => change({ isUrgent: value === 'exact' })}
      />
      <Choices
        label={messages.calendar.category}
        options={CATEGORIES.map((value) => ({
          value,
          label: messages.calendar.categories[value],
        }))}
        value={values.category}
        onChange={(category) => change({ category })}
      />
    </EntryForm>
  )
}
