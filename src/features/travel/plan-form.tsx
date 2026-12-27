import { useState } from 'react'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { AmountField } from '@/shared/ui/amount-field'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
import { QuickPicks } from '@/shared/ui/quick-picks'
import type { Plan } from './api'
import {
  useAddPlan,
  useDeletePlan,
  usePlaces,
  usePlans,
  useUpdatePlan,
} from './use-travel'

const text = messages.travel
const MOST_DREAMS = 8

type PlanFormProps = {
  plan?: Plan
  onClose: () => void
  onRemoved?: () => void
}

export function PlanForm({ plan, onClose, onRemoved }: PlanFormProps) {
  const userId = useUserId()
  const [destination, setDestination] = useState(plan?.destination ?? '')
  const [date, setDate] = useState(plan?.planned_date ?? '')
  const [budget, setBudget] = useState(plan?.budget ? String(plan.budget) : '')
  const { data: places = [] } = usePlaces()
  const { data: plans = [] } = usePlans()
  const dreams = places
    .map(({ place_name: name }) => name)
    .filter((name) => !plans.some((each) => each.destination === name))
  const addPlan = useAddPlan()
  const updatePlan = useUpdatePlan()
  const deletePlan = useDeletePlan()

  function save() {
    if (!destination.trim()) return text.destinationMissing
    const values = {
      destination: destination.trim(),
      planned_date: date || null,
      budget: budget ? Number(budget) : null,
    }
    if (plan) return updatePlan.mutateAsync({ id: plan.id, patch: values })
    return addPlan.mutateAsync({ ...values, created_by: userId })
  }

  return (
    <EntryForm
      onSave={save}
      onClose={onClose}
      onRemoved={onRemoved}
      removal={
        plan && {
          question: `${text.deletePlan} ${plan.destination}`,
          remove: () => deletePlan.mutateAsync(plan.id),
        }
      }
    >
      <Field
        label={text.destination}
        autoComplete="off"
        value={destination}
        onChange={({ target }) => setDestination(target.value)}
      />
      <QuickPicks
        label={text.dreamPlaces}
        options={destination ? [] : [...new Set(dreams)].slice(0, MOST_DREAMS)}
        onPick={setDestination}
      />
      <Field
        type="date"
        label={text.date}
        value={date}
        onChange={({ target }) => setDate(target.value)}
      />
      <AmountField label={text.budget} digits={budget} onChange={setBudget} />
    </EntryForm>
  )
}
