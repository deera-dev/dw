import { describeError } from '@/shared/describe-error'
import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormMessage } from '@/shared/ui/form-message'
import type { DraftPocket, MoneyDraft } from './api'
import { useAcceptDraft, usePlanFilling } from './use-money-draft'

const text = messages.plan.draft

function describePocket({ kind, dueDay, usual, amount }: DraftPocket): string {
  if (kind === 'goal') return messages.plan.groups.goal
  if (kind === 'bill') return dueDay ? text.bill(dueDay) : messages.plan.groups.bill
  return usual > 0 && Math.round(usual) !== amount
    ? text.usually(formatNumber(Math.round(usual)))
    : messages.plan.groups.spending
}

function describeNext({ status, isOn, isUndone, hasManyQuestions }: MoneyDraft): string {
  if (!isOn || isUndone) return text.changeable
  if (hasManyQuestions) return text.afterQuestions
  return status === 'ready' ? text.soon : text.later
}

export function DraftPanel({ draft }: { draft: MoneyDraft }) {
  const accept = useAcceptDraft()
  const filling = usePlanFilling()
  const failure = accept.error ?? filling.error
  return (
    <section className="panel mt-4">
      <h2 className="font-bold">{text.title}</h2>
      <p className="text-muted">
        {draft.months > 0 ? text.source(draft.months) : text.sameAsBefore}
      </p>
      {draft.moneyNow === null ? null : (
        <p className="pt-2">{text.moneyNow(formatRupiah(draft.moneyNow))}</p>
      )}
      <ul className="py-2">
        {draft.pockets.map((pocket) => (
          <li
            key={pocket.pocketId ?? pocket.name}
            className="flex items-baseline justify-between gap-3 py-2"
          >
            <span className="min-w-0 break-words">
              <span className="block font-bold">{pocket.name}</span>
              <span className="block text-muted text-sm">{describePocket(pocket)}</span>
            </span>
            <span className="shrink-0 font-bold">{formatNumber(pocket.amount)}</span>
          </li>
        ))}
      </ul>
      <p className={draft.left < 0 ? 'pb-3 text-danger' : 'pb-3 text-muted'}>
        {draft.left < 0
          ? text.tooMuch(formatRupiah(-draft.left))
          : text.left(formatRupiah(draft.left))}
      </p>
      <Button busy={accept.isPending} onClick={() => accept.mutate(undefined)}>
        {text.use}
      </Button>
      <p className="pt-2 text-center text-muted text-sm">{describeNext(draft)}</p>
      {draft.isOn ? null : (
        <Button quiet busy={filling.isPending} onClick={() => filling.mutate(true)}>
          {text.start}
        </Button>
      )}
      <FormMessage
        problem={
          failure ? `${messages.errors.notSaved}. ${describeError(failure)}` : null
        }
      />
    </section>
  )
}
