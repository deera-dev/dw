import { useState } from 'react'
import { addDays, toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { Choices } from '@/shared/ui/choices'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
import { usePeople } from '@/shared/use-people'
import type { Errand } from './api'
import { useAddErrand, useRemoveErrand, useUpdateErrand } from './use-errands'

const text = messages.errands
const ANYONE = 'anyone'

type When = 'any' | 'today' | 'tomorrow' | 'other'

function whenOf(day: string | null, today: string): When {
  if (!day) return 'any'
  if (day === today) return 'today'
  return day === addDays(today, 1) ? 'tomorrow' : 'other'
}

type ErrandFormProps = { edited: Errand | undefined; onClose: () => void }

export function ErrandForm({ edited, onClose }: ErrandFormProps) {
  const userId = useUserId()
  const people = usePeople()
  const today = toDateKey(new Date())
  const [title, setTitle] = useState(edited?.title ?? '')
  const [chosen, setChosen] = useState<string | null>(
    edited ? (edited.assigned_to ?? ANYONE) : null,
  )
  const [when, setWhen] = useState<When>(whenOf(edited?.due_on ?? null, today))
  const [day, setDay] = useState(edited?.due_on ?? addDays(today, 2))
  const [time, setTime] = useState(edited?.due_time?.slice(0, 5) ?? '')
  const addErrand = useAddErrand()
  const updateErrand = useUpdateErrand()
  const removeErrand = useRemoveErrand()
  const partner = people.find(({ isMe }) => !isMe)
  const assignee = chosen ?? partner?.id ?? ANYONE

  function save() {
    if (!title.trim()) return text.titleMissing
    if (when === 'other' && !day) return messages.calendar.dateMissing
    const days = { any: null, today, tomorrow: addDays(today, 1), other: day }
    const values = {
      title: title.trim(),
      assigned_to: assignee === ANYONE ? null : assignee,
      due_on: days[when],
      due_time: when === 'any' ? null : time || null,
    }
    return edited
      ? updateErrand.mutateAsync({ id: edited.id, patch: values })
      : addErrand.mutateAsync({ ...values, created_by: userId })
  }

  return (
    <EntryForm
      onSave={save}
      onClose={onClose}
      removal={
        edited && {
          question: `${text.remove} ${edited.title}`,
          remove: () => removeErrand.mutateAsync(edited.id),
        }
      }
    >
      <Field
        label={text.what}
        autoComplete="off"
        value={title}
        onChange={({ target }) => setTitle(target.value)}
      />
      <Choices
        label={text.who}
        options={[
          ...people.map(({ id, name }) => ({ value: id, label: name })),
          { value: ANYONE, label: text.anyone },
        ]}
        value={assignee}
        onChange={setChosen}
      />
      <Choices
        label={text.when}
        options={Object.entries(text.days).map(([value, label]) => ({
          value: value as When,
          label,
        }))}
        value={when}
        onChange={setWhen}
      />
      {when === 'other' ? (
        <Field
          type="date"
          label={messages.calendar.date}
          value={day}
          onChange={({ target }) => setDay(target.value)}
        />
      ) : null}
      {when === 'any' ? null : (
        <Field
          type="time"
          label={text.time}
          value={time}
          onChange={({ target }) => setTime(target.value)}
        />
      )}
    </EntryForm>
  )
}
