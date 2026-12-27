import { useState } from 'react'
import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Choices } from '@/shared/ui/choices'
import { EntryForm } from '@/shared/ui/entry-form'
import type { MoneyPlan, Pocket } from './plan'
import { useMoveMoney } from './use-plan'

const UNASSIGNED = 'unassigned'

type CoverFormProps = { plan: MoneyPlan; pocket: Pocket; onClose: () => void }

export function CoverForm({ plan, pocket, onClose }: CoverFormProps) {
  const [from, setFrom] = useState<string | null>(null)
  const moveMoney = useMoveMoney()
  const missing = -pocket.available
  const sources = [
    { id: UNASSIGNED, name: messages.plan.unassigned, available: plan.unassigned },
    ...plan.pockets,
  ].filter(({ available }) => available >= missing)

  function save() {
    if (!from) return messages.plan.coverMissing
    return moveMoney.mutateAsync({
      month: plan.month,
      from: from === UNASSIGNED ? null : from,
      to: pocket.id,
      amount: missing,
    })
  }

  if (sources.length === 0) return <p>{messages.plan.noCover}</p>
  return (
    <EntryForm onSave={save} onClose={onClose}>
      <Choices
        label={messages.plan.coverFrom(formatRupiah(missing))}
        options={sources.map(({ id, name, available }) => ({
          value: id,
          label: `${name}, ${messages.plan.left(formatNumber(available)).toLowerCase()}`,
        }))}
        value={from}
        onChange={setFrom}
      />
    </EntryForm>
  )
}
