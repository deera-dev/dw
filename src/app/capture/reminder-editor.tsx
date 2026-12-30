import type { ErrandNote, ReminderNote } from '@/features/capture/entry'
import type { NoteLine } from '@/features/capture/note-line'
import { messages } from '@/shared/messages'
import { Field } from '@/shared/ui/field'

type ReminderEditorProps = {
  line: NoteLine
  entry: ReminderNote | ErrandNote
  onChange: (line: NoteLine) => void
}

export function ReminderEditor({ line, entry, onChange }: ReminderEditorProps) {
  const isErrand = entry.kind === 'errand'
  const change = (patch: { title?: string; date?: string; time?: string }) =>
    onChange({ ...line, entry: { ...entry, otherTime: null, ...patch } })

  return (
    <div className="flex flex-col gap-4 py-3">
      <Field
        label={isErrand ? messages.errands.what : messages.calendar.reminderTitle}
        autoComplete="off"
        value={entry.title}
        onChange={({ target }) => change({ title: target.value })}
      />
      <Field
        label={messages.calendar.date}
        type="date"
        required={!isErrand}
        value={entry.date ?? ''}
        onChange={({ target }) => target.value && change({ date: target.value })}
      />
      {entry.date ? (
        <Field
          label={isErrand ? messages.errands.time : messages.calendar.time}
          type="time"
          required={!isErrand}
          value={entry.time ?? ''}
          onChange={({ target }) => target.value && change({ time: target.value })}
        />
      ) : null}
    </div>
  )
}
