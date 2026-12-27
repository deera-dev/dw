import { useState } from 'react'
import type { ReminderNote } from '@/features/capture/entry'
import type { NoteLine } from '@/features/capture/note-line'
import { formatClock } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Choices } from '@/shared/ui/choices'
import { Field } from '@/shared/ui/field'
import { OpenEditor } from './open-editor'

type ReminderEditorProps = {
  line: NoteLine
  entry: ReminderNote
  onChange: (line: NoteLine) => void
}

export function ReminderEditor({ line, entry, onChange }: ReminderEditorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [offered] = useState(() =>
    entry.otherTime ? [entry.time, entry.otherTime].sort() : [],
  )
  const change = (patch: Partial<ReminderNote>) =>
    onChange({ ...line, entry: { ...entry, ...patch } })

  if (!isOpen) {
    return (
      <>
        {offered.length > 0 ? (
          <div className="pt-3">
            <Choices
              label={messages.capture.whichTime}
              options={offered.map((time) => ({ value: time, label: formatClock(time) }))}
              value={entry.time}
              onChange={(time) => change({ time })}
            />
          </div>
        ) : null}
        <OpenEditor title={entry.title} onOpen={() => setIsOpen(true)} />
      </>
    )
  }
  return (
    <div className="flex flex-col gap-4 py-3">
      <Field
        label={messages.calendar.reminderTitle}
        autoComplete="off"
        value={entry.title}
        onChange={({ target }) => change({ title: target.value })}
      />
      <Field
        label={messages.calendar.date}
        type="date"
        required
        value={entry.date}
        onChange={({ target }) => target.value && change({ date: target.value })}
      />
      <Field
        label={messages.calendar.time}
        type="time"
        required
        value={entry.time}
        onChange={({ target }) => target.value && change({ time: target.value })}
      />
    </div>
  )
}
