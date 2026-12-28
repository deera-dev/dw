import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { DetailList } from '@/shared/ui/detail-list'
import { FormMessage } from '@/shared/ui/form-message'
import type { MailItem } from './api'
import { describeItem, whenOf } from './mail-items'
import { useAnswerMailItem } from './use-mail'

const text = messages.mail

type ItemActionsProps = { item: MailItem; today: string; onDone: () => void }

function detailsOf(item: MailItem, today: string) {
  const { label, amount, place } = item
  const values = {
    amount: amount && formatRupiah(amount),
    when: whenOf(item, today),
    place,
    from: item.kind === 'bill' ? null : label,
  }
  return (Object.keys(values) as (keyof typeof values)[]).flatMap((id) => {
    const value = values[id]
    return value ? [{ id, label: text.details[id], value }] : []
  })
}

export function ItemActions({ item, today, onDone }: ItemActionsProps) {
  const answer = useAnswerMailItem()
  const isOpen = item.status === 'open'
  const settle = { bill: text.paid, order: text.received }[item.kind]
  const change = (status: string) =>
    answer.mutate({ id: item.id, status }, { onSuccess: onDone })

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted">{describeItem(item, today)}</p>
      <DetailList details={detailsOf(item, today)} />
      <FormMessage problem={answer.isError ? messages.errors.notSaved : null} />
      {isOpen && settle ? (
        <Button busy={answer.isPending} onClick={() => change('done')}>
          {settle}
        </Button>
      ) : null}
      {isOpen ? (
        <button
          type="button"
          disabled={answer.isPending}
          onClick={() => change('removed')}
          className="press min-h-11 self-center rounded-full px-6 font-bold text-danger"
        >
          {text.remove}
        </button>
      ) : (
        <Button
          busy={answer.isPending}
          onClick={() => change(item.choices && !item.day ? 'asking' : 'open')}
        >
          {text.restore}
        </Button>
      )}
    </div>
  )
}
