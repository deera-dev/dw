import { useState } from 'react'
import { formatDate, formatRupiah } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { AmountField } from '@/shared/ui/amount-field'
import { Choices } from '@/shared/ui/choices'
import { EntryForm } from '@/shared/ui/entry-form'
import { type Plan, TRIP_CATEGORY } from './api'
import { useAccountNames, useFinishPlan, useTripSpending } from './use-travel'

const text = messages.travel

export function FinishForm({ plan, onClose }: { plan: Plan; onClose: () => void }) {
  const userId = useUserId()
  const { data: accounts = [] } = useAccountNames()
  const finishPlan = useFinishPlan()
  const { data: recorded = 0 } = useTripSpending(plan.planned_date)
  const [typed, setTyped] = useState<string | null>(null)
  const cost = typed ?? (plan.budget && recorded === 0 ? String(plan.budget) : '')
  const [chosen, setChosen] = useState<string | null>(null)
  const accountId = chosen ?? accounts[0]?.id ?? null

  function save() {
    const amount = Number(cost)
    if (!(amount > 0)) return finishPlan.mutateAsync({ plan, expense: null })
    return finishPlan.mutateAsync({
      plan,
      expense: {
        recorded_by: userId,
        type: 'pengeluaran',
        amount,
        category: TRIP_CATEGORY,
        description: plan.destination,
        account_id: accountId,
        transaction_date: toDateKey(new Date()),
      },
    })
  }

  return (
    <EntryForm onSave={save} onClose={onClose}>
      {plan.planned_date && recorded > 0 ? (
        <p className="font-bold">
          {text.alreadyRecorded(formatRupiah(recorded), formatDate(plan.planned_date))}
        </p>
      ) : null}
      <AmountField label={text.finalCost} digits={cost} onChange={setTyped} />
      <p className="text-muted">{text.finalCostHint}</p>
      {cost && accounts.length > 0 ? (
        <Choices
          label={text.paidFrom}
          options={accounts.map(({ id, name }) => ({ value: id, label: name }))}
          value={accountId}
          onChange={setChosen}
        />
      ) : null}
    </EntryForm>
  )
}
