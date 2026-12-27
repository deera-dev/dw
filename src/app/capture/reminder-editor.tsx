import type { ReminderNote } from '@/features/capture/entry'
import type { NoteLine } from '@/features/capture/note-line'
import { messages } from '@/shared/messages'
import { Field } from '@/shared/ui/field'

type ReminderEditorProps = {
  line: NoteLine
  entry: ReminderNote
  onChange: (line: NoteLine) => void
}

export function ReminderEditor({ line, entry, onChange }: ReminderEditorProps) {
  const change = (patch: Partial<ReminderNote>) =>
    onChange({ ...line, entry: { ...entry, otherTime: null, ...patch } })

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
