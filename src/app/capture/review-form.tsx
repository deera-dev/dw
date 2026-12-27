import type { FormEvent } from 'react'
import { type NoteLine, pictureOf } from '@/features/capture/note-line'
import type { Account } from '@/features/finance/account-balance'
import { useAccounts } from '@/features/finance/use-finance'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormMessage } from '@/shared/ui/form-message'
import { goToNextField } from '@/shared/ui/next-field'
import { SaveBar } from '@/shared/ui/save-bar'
import { usePeople } from '@/shared/use-people'
import { LineQuestions } from './line-questions'
import { LineRow } from './line-row'
import { MoneyEditor } from './money-editor'
import { OpenEditor } from './open-editor'
import { ReadingEditor } from './reading-editor'
import { ReceiptItems } from './receipt-items'
import { ReminderEditor } from './reminder-editor'
import type { LineBox } from './use-lines'

type LineProps = { line: NoteLine; accounts: Account[]; box: LineBox }

function LineEditor({ line, accounts, box }: LineProps) {
  const { entry } = line
  if (entry.kind === 'money') {
    return (
      <>
        <MoneyEditor
          line={line}
          entry={entry}
          accounts={accounts}
          onChange={box.change}
        />
        <ReceiptItems line={line} onChange={box.change} />
      </>
    )
  }
  if (entry.kind === 'pressure' || entry.kind === 'weight') {
    return <ReadingEditor line={line} measure={entry} onChange={box.change} />
  }
  if (entry.kind !== 'reminder') return null
  return <ReminderEditor line={line} entry={entry} onChange={box.change} />
}

function LineBody({ line, accounts, box }: LineProps) {
  if (box.isEdited(line.id)) {
    return <LineEditor line={line} accounts={accounts} box={box} />
  }
  const { entry } = line
  const isEditable = entry.kind === 'money' || entry.kind === 'reminder'
  const startEditing = () => box.startEditing(line.id)
  return (
    <>
      <LineQuestions
        line={line}
        accounts={accounts}
        onAnswer={box.answer}
        onDrop={() => box.drop(line.id)}
        onOther={startEditing}
      />
      {isEditable ? (
        <OpenEditor
          title={entry.kind === 'money' ? entry.label : entry.title}
          onOpen={startEditing}
        />
      ) : null}
    </>
  )
}

type ReviewFormProps = {
  box: LineBox
  intro: string | null
  pictures?: Record<string, string>
  isInline?: boolean
}

export function ReviewForm({
  box,
  intro,
  pictures = {},
  isInline = false,
}: ReviewFormProps) {
  const { lines } = box
  const people = usePeople()
  const ownerOf = ({ reading }: NoteLine) =>
    people.find(({ id }) => id === reading?.ownerId) ?? people.find(({ isMe }) => isMe)
  const { data: accounts = [] } = useAccounts()
  const nameOf = (accountId: string | null) =>
    accounts.find(({ id }) => id === accountId)?.name

  function submit(event: FormEvent) {
    event.preventDefault()
    box.saveReviewed()
  }

  function urlOf(index: number): string | undefined {
    const [before, line] = [lines[index - 1], lines[index]]
    const picture = line && pictureOf(line)
    const isFirst = !before || picture !== pictureOf(before)
    return picture && isFirst ? pictures[picture] : undefined
  }

  const canDrop = lines.length > 1 || !(box.isChanging || isInline)
  const save = (
    <>
      <FormMessage problem={box.problem} />
      {box.isReady ? (
        <Button type="submit" busy={box.busy}>
          {messages.actions.save}
        </Button>
      ) : null}
    </>
  )

  return (
    <form
      onSubmit={submit}
      onKeyDown={goToNextField}
      noValidate
      className="flex flex-col gap-4"
    >
      {intro ? <p className="break-words text-muted">{intro}</p> : null}
      <ul
        className={`-mx-gutter divide-y divide-line border-line ${isInline ? '' : 'border-y'}`}
      >
        {lines.map((line, index) => (
          <LineRow
            key={line.id}
            line={line}
            person={ownerOf(line)}
            pictureUrl={urlOf(index)}
            accountName={nameOf(line.accountId)}
            toAccountName={nameOf(line.toAccountId)}
            onDrop={canDrop ? () => box.drop(line.id) : null}
          >
            <LineBody line={line} accounts={accounts} box={box} />
          </LineRow>
        ))}
      </ul>
      {box.isReady && !isInline ? <SaveBar>{save}</SaveBar> : save}
    </form>
  )
}
