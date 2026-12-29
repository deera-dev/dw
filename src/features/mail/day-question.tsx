import { useState } from 'react'
import { formatDay } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { FormMessage } from '@/shared/ui/form-message'
import { QuickPicks } from '@/shared/ui/quick-picks'
import type { MailItem } from './api'
import { nameOf } from './mail-items'
import { useAnswerMailItem } from './use-mail'

const text = messages.mail

export function DayQuestion({ item, today }: { item: MailItem; today: string }) {
  const [day, setDay] = useState('')
  const answer = useAnswerMailItem()
  const choices = new Map(
    (item.choices ?? []).map((choice) => [formatDay(choice, today), choice]),
  )
  const ask = item.kind === 'bill' ? text.askDue : text.askDay
  const save = (chosen: string) =>
    answer.mutate({ id: item.id, status: 'open', day: chosen, starts_at: null })

  return (
    <li className="mx-gutter flex flex-col gap-4 border-line bg-card p-4 not-first:border-t first:rounded-t-panel last:rounded-b-panel">
      <p className="font-bold text-lg leading-snug">{ask(nameOf(item))}</p>
      <QuickPicks
        label={text.pickDay}
        options={[...choices.keys()]}
        onPick={(option) => save(choices.get(option) ?? '')}
      />
      <Field
        type="date"
        label={choices.size > 0 ? text.otherDay : messages.calendar.date}
        value={day}
        onChange={(event) => setDay(event.target.value)}
      />
      {day ? (
        <Button busy={answer.isPending} onClick={() => save(day)}>
          {messages.actions.save}
        </Button>
      ) : null}
      <FormMessage problem={answer.isError ? messages.errors.notSaved : null} />
      <button
        type="button"
        onClick={() => answer.mutate({ id: item.id, status: 'removed' })}
        className="press min-h-11 self-center rounded-full px-6 font-bold text-danger"
      >
        {text.remove}
      </button>
    </li>
  )
}
