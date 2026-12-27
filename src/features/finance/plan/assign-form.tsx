import { useState } from 'react'
import { messages } from '@/shared/messages'
import { Choices } from '@/shared/ui/choices'
import { EntryForm } from '@/shared/ui/entry-form'
import type { MoneyPlan } from './plan'
import { useAssignCategory } from './use-plan'

type AssignFormProps = { plan: MoneyPlan; category: string; onClose: () => void }

export function AssignForm({ plan, category, onClose }: AssignFormProps) {
  const [pocketId, setPocketId] = useState<string | null>(null)
  const assignCategory = useAssignCategory()

  function save() {
    if (!pocketId) return messages.plan.coverMissing
    return assignCategory.mutateAsync({ category, pocketId })
  }

  return (
    <EntryForm onSave={save} onClose={onClose}>
      <Choices
        label={messages.plan.pocket}
        options={plan.pockets.map(({ id, name }) => ({ value: id, label: name }))}
        value={pocketId}
        onChange={setPocketId}
      />
    </EntryForm>
  )
}
