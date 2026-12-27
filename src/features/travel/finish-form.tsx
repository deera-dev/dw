import { useState } from 'react'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { AmountField } from '@/shared/ui/amount-field'
import { Choices } from '@/shared/ui/choices'
import { EntryForm } from '@/shared/ui/entry-form'
import type { Plan } from './api'
import { useAccountNames, useFinishPlan } from './use-travel'

const text = messages.travel
const EXPENSE_CATEGORY = 'Jalan-Jalan'

export function FinishForm({ plan, onClose }: { plan: Plan; onClose: () => void }) {
  const userId = useUserId()
  const { data: accounts = [] } = useAccountNames()
  const finishPlan = useFinishPlan()
  const [cost, setCost] = useState(plan.budget ? String(plan.budget) : '')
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
        category: EXPENSE_CATEGORY,
        description: plan.destination,
        account_id: accountId,
        transaction_date: toDateKey(new Date()),
      },
    })
  }

  return (
    <EntryForm onSave={save} onClose={onClose}>
      <AmountField label={text.finalCost} digits={cost} onChange={setCost} />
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
