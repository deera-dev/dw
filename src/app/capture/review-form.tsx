import type { FormEvent } from 'react'
import type { NoteLine } from '@/features/capture/note-line'
import type { Account } from '@/features/finance/account-balance'
import { useAccounts } from '@/features/finance/use-finance'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormMessage } from '@/shared/ui/form-message'
import { goToNextField } from '@/shared/ui/next-field'
import { SaveBar } from '@/shared/ui/save-bar'
import { usePeople } from '@/shared/use-people'
import { LineRow } from './line-row'
import { MoneyEditor } from './money-editor'
import { ReceiptItems } from './receipt-items'
import { ReminderEditor } from './reminder-editor'
import type { LineBox } from './use-lines'

const text = messages.capture

type EditorProps = { line: NoteLine; accounts: Account[]; box: LineBox }

function LineEditor({ line, accounts, box }: EditorProps) {
  const { entry } = line
  if (entry.kind === 'money') {
    return (
      <MoneyEditor line={line} entry={entry} accounts={accounts} onChange={box.change} />
    )
  }
  if (entry.kind === 'reminder') {
    return <ReminderEditor line={line} entry={entry} onChange={box.change} />
  }
  return null
}

function LineDoubts({ line }: { line: NoteLine }) {
  if (!line.receipt) return null
  const { doubts, twin } = line.receipt
  const warnings = [
    ...(twin ? [text.receipts.twin(twin)] : []),
    ...doubts.map((doubt) => text.receipts.doubts[doubt]),
  ]
  return warnings.map((warning) => (
    <p key={warning} className="pt-1 font-medium text-danger">
      {warning}
    </p>
  ))
}

type ReviewFormProps = {
  box: LineBox
  intro: string | null
  pictures?: Record<string, string>
}

export function ReviewForm({ box, intro, pictures = {} }: ReviewFormProps) {
  const me = usePeople().find(({ isMe }) => isMe)
  const { data: accounts = [] } = useAccounts()
  const nameOf = (accountId: string | null) =>
    accounts.find(({ id }) => id === accountId)?.name

  function submit(event: FormEvent) {
    event.preventDefault()
    box.saveReviewed()
  }

  function pictureOf(index: number): string | undefined {
    const picture = box.lines[index]?.receipt?.picture
    const isFirst = picture !== box.lines[index - 1]?.receipt?.picture
    return picture && isFirst ? pictures[picture] : undefined
  }

  return (
    <form
      onSubmit={submit}
      onKeyDown={goToNextField}
      noValidate
      className="flex flex-col gap-4"
    >
      {intro ? <p className="break-words text-muted">{intro}</p> : null}
      <ul className="-mx-gutter divide-y divide-line border-line border-y">
        {box.lines.map((line, index) => (
          <LineRow
            key={line.id}
            line={line}
            person={me}
            pictureUrl={pictureOf(index)}
            accountName={nameOf(line.accountId)}
            toAccountName={nameOf(line.toAccountId)}
            onDrop={box.lines.length > 1 || line.receipt ? () => box.drop(line.id) : null}
          >
            <LineDoubts line={line} />
            <LineEditor line={line} accounts={accounts} box={box} />
            <ReceiptItems line={line} onChange={box.change} />
          </LineRow>
        ))}
      </ul>
      <SaveBar>
        <FormMessage problem={box.problem} />
        <Button type="submit" busy={box.busy}>
          {box.lines.length > 1 ? text.saveAll : messages.actions.save}
        </Button>
      </SaveBar>
    </form>
  )
}
