import { useState } from 'react'
import type { Tables } from '@/lib/database.types'
import { formatDecimal, formatMoment } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import type { Person } from '@/shared/people'
import { isBetween, readDecimal } from '@/shared/read-number'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
import { StepField } from '@/shared/ui/step-field'
import {
  useAddWeight,
  useRemoveLog,
  useUpdateHeight,
  useUpdateWeight,
} from '../use-health'

type WeightFormProps = {
  me: Person
  edited: Tables<'weight_logs'> | undefined
  last: Tables<'weight_logs'> | undefined
  onClose: () => void
}

export function WeightForm({ me, edited, last, onClose }: WeightFormProps) {
  const savedHeight = me.profile.height_cm
  const known = edited ?? last
  const [weight, setWeight] = useState(known ? formatDecimal(known.weight_kg) : '')
  const [height, setHeight] = useState('')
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
    if (heightCm) await updateHeight.mutateAsync(heightCm)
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
      {last && !edited ? (
        <p className="text-muted">
          {messages.health.lastWeight(
            formatDecimal(last.weight_kg),
            formatMoment(last.recorded_at, toDateKey(new Date())),
          )}
        </p>
      ) : null}
      <StepField
        label={messages.health.weightField}
        step={0.1}
        lowest={20}
        highest={300}
        value={weight}
        onChange={setWeight}
      />
      {savedHeight ? null : (
        <Field
          label={messages.health.heightField}
          inputMode="decimal"
          autoComplete="off"
          value={height}
          onChange={({ target }) => setHeight(target.value)}
        />
      )}
    </EntryForm>
  )
}
