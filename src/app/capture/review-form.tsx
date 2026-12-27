import type { FormEvent } from 'react'
import type { NoteLine } from '@/features/capture/note-line'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormMessage } from '@/shared/ui/form-message'
import { usePeople } from '@/shared/use-people'
import { LineRow } from './line-row'
import { MoneyEditor } from './money-editor'
import { ReminderEditor } from './reminder-editor'
import type { useNoteBox } from './use-note-box'

type Box = ReturnType<typeof useNoteBox>

function LineEditor({ line, box }: { line: NoteLine; box: Box }) {
  const { entry } = line
  if (entry.kind === 'money') {
    return (
      <MoneyEditor
        line={line}
        entry={entry}
        accounts={box.accounts}
        transactions={box.transactions}
        onChange={box.change}
      />
    )
  }
  if (entry.kind === 'reminder') {
    return <ReminderEditor line={line} entry={entry} onChange={box.change} />
  }
  return null
}

export function ReviewForm({ box }: { box: Box }) {
  const me = usePeople().find(({ isMe }) => isMe)

  function submit(event: FormEvent) {
    event.preventDefault()
    box.saveReviewed()
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <p className="break-words text-muted">{box.text}</p>
      <ul className="-mx-gutter divide-y divide-line border-line border-y">
        {box.lines.map((line) => (
          <LineRow
            key={line.id}
            line={line}
            person={me}
            accountName={box.accounts.find(({ id }) => id === line.accountId)?.name}
            onDrop={box.lines.length > 1 ? () => box.drop(line.id) : null}
          >
            <LineEditor line={line} box={box} />
          </LineRow>
        ))}
      </ul>
      {box.leftOver ? (
        <p className="break-words text-muted">
          {messages.capture.leftOver} {box.leftOver}
        </p>
      ) : null}
      <FormMessage problem={box.problem} />
      <div className="flex flex-col gap-1">
        <Button type="submit" busy={box.busy}>
          {box.lines.length > 1 ? messages.capture.saveAll : messages.actions.save}
        </Button>
        <Button quiet onClick={box.closeReview}>
          {messages.actions.cancel}
        </Button>
      </div>
    </form>
  )
}
