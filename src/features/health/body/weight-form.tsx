import { useState } from 'react'
import type { Tables } from '@/lib/database.types'
import { formatDecimal } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { Person } from '@/shared/people'
import { isBetween, readDecimal } from '@/shared/read-number'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
import {
  useAddWeight,
  useRemoveLog,
  useUpdateHeight,
  useUpdateWeight,
} from '../use-health'

type WeightFormProps = {
  me: Person
  edited: Tables<'weight_logs'> | undefined
  onClose: () => void
}

export function WeightForm({ me, edited, onClose }: WeightFormProps) {
  const savedHeight = me.profile.height_cm
  const [weight, setWeight] = useState(edited ? formatDecimal(edited.weight_kg) : '')
  const [height, setHeight] = useState(savedHeight ? formatDecimal(savedHeight) : '')
  const addWeight = useAddWeight()
  const updateWeight = useUpdateWeight()
  const updateHeight = useUpdateHeight(me.id)
  const removeLog = useRemoveLog('weight_logs')

  function save() {
    const weightKg = readDecimal(weight)
    const heightCm = readDecimal(height)
    if (weightKg === null || !isBetween(weightKg, 20, 300)) {
      return messages.health.weightWrong
    }
    if (height.trim() && !isBetween(heightCm, 50, 250)) return messages.health.heightWrong
    return saveBoth(weightKg, heightCm)
  }

  async function saveBoth(weightKg: number, heightCm: number | null) {
    if (heightCm && heightCm !== savedHeight) await updateHeight.mutateAsync(heightCm)
    if (edited) {
      await updateWeight.mutateAsync({ id: edited.id, patch: { weight_kg: weightKg } })
    } else {
      await addWeight.mutateAsync({ created_by: me.id, weight_kg: weightKg })
    }
  }

  return (
    <EntryForm
      onSave={save}
      onClose={onClose}
      removal={
        edited && {
          question: `${messages.health.deleteLog} ${messages.home.kilograms(formatDecimal(edited.weight_kg))}`,
          remove: () => removeLog.mutateAsync(edited.id),
        }
      }
    >
      <Field
        label={messages.health.weightField}
        inputMode="decimal"
        autoComplete="off"
        value={weight}
        onChange={({ target }) => setWeight(target.value)}
      />
      <Field
        label={messages.health.heightField}
        inputMode="decimal"
        autoComplete="off"
        value={height}
        onChange={({ target }) => setHeight(target.value)}
      />
    </EntryForm>
  )
}
