import { useId, useState } from 'react'
import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { DetailList } from '@/shared/ui/detail-list'
import { EntryForm } from '@/shared/ui/entry-form'
import { toAmount, toAmountText } from '../amount-text'
import { groupPockets, type MoneyPlan, undivided } from './plan'
import { useSaveAllocations } from './use-plan'

type AmountRowProps = { label: string; value: string; onChange: (text: string) => void }

function AmountRow({ label, value, onChange }: AmountRowProps) {
  const id = useId()
  return (
    <div className="flex items-center justify-between gap-3">
      <label htmlFor={id} className="min-w-0 break-words">
        {label}
      </label>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        value={value}
        onChange={({ target }) => onChange(toAmountText(target.value))}
        className="min-h-11 w-36 shrink-0 rounded-control bg-raised px-3 text-right font-bold"
      />
    </div>
  )
}

function startingTexts({ pockets, isAllocated }: MoneyPlan): Record<string, string> {
  return Object.fromEntries(
    pockets.map(({ id, allocated, previousAllocated }) => [
      id,
      formatNumber(isAllocated ? allocated : previousAllocated),
    ]),
  )
}

export function AllocationForm({
  plan,
  onClose,
}: {
  plan: MoneyPlan
  onClose: () => void
}) {
  const [texts, setTexts] = useState(() => startingTexts(plan))
  const saveAllocations = useSaveAllocations()
  const amounts = Object.fromEntries(
    Object.entries(texts).map(([id, text]) => [id, toAmount(text)]),
  )
  const left = undivided(plan, amounts)

  return (
    <EntryForm
      onSave={() => saveAllocations.mutateAsync({ month: plan.month, amounts })}
      onClose={onClose}
    >
      <div className="sticky -top-4 z-10 -mx-gutter bg-card px-gutter py-2">
        <DetailList
          details={[
            {
              id: 'income',
              label: messages.plan.income,
              value: formatRupiah(plan.income),
            },
          ]}
        />
        <p className="flex items-baseline justify-between gap-4">
          <span className="text-muted">{messages.plan.unassigned}</span>{' '}
          <output className={`font-extrabold text-2xl ${left < 0 ? 'text-danger' : ''}`}>
            {formatRupiah(left)}
          </output>
        </p>
      </div>
      {groupPockets(plan.pockets).map(({ kind, pockets }) => (
        <fieldset key={kind} className="flex flex-col gap-2">
          <legend className="pb-2 font-bold text-muted">
            {messages.plan.groups[kind]}
          </legend>
          {pockets.map(({ id, name }) => (
            <AmountRow
              key={id}
              label={name}
              value={texts[id] ?? ''}
              onChange={(text) => setTexts((current) => ({ ...current, [id]: text }))}
            />
          ))}
        </fieldset>
      ))}
    </EntryForm>
  )
}
