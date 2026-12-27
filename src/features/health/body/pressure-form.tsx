import { useState } from 'react'
import type { Tables } from '@/lib/database.types'
import { messages } from '@/shared/messages'
import { isBetween, readDecimal } from '@/shared/read-number'
import { useUserId } from '@/shared/session/session-store'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
import { useAddPressure, useRemoveLog, useUpdatePressure } from '../use-health'

type PressureFormProps = {
  edited: Tables<'blood_pressure_logs'> | undefined
  onClose: () => void
}

export function PressureForm({ edited, onClose }: PressureFormProps) {
  const userId = useUserId()
  const [systolic, setSystolic] = useState(String(edited?.systolic ?? ''))
  const [diastolic, setDiastolic] = useState(String(edited?.diastolic ?? ''))
  const [pulse, setPulse] = useState(String(edited?.pulse ?? ''))
  const addPressure = useAddPressure()
  const updatePressure = useUpdatePressure()
  const removeLog = useRemoveLog('blood_pressure_logs')

  function save() {
    const upper = readDecimal(systolic)
    const lower = readDecimal(diastolic)
    const beats = readDecimal(pulse)
    const isReading =
      isBetween(upper, 50, 300) &&
      isBetween(lower, 30, 200) &&
      (upper ?? 0) > (lower ?? 0)
    if (upper === null || lower === null || !isReading) {
      return messages.health.pressureWrong
    }
    if (pulse.trim() && !isBetween(beats, 30, 250)) return messages.health.pulseWrong
    const values = {
      systolic: Math.round(upper),
      diastolic: Math.round(lower),
      pulse: beats === null ? null : Math.round(beats),
    }
    if (edited) return updatePressure.mutateAsync({ id: edited.id, patch: values })
    return addPressure.mutateAsync({ ...values, created_by: userId })
  }

  return (
    <EntryForm
      onSave={save}
      onClose={onClose}
      removal={
        edited && {
          question: `${messages.health.deleteLog} ${edited.systolic}/${edited.diastolic}`,
          remove: () => removeLog.mutateAsync(edited.id),
        }
      }
    >
      <div className="flex gap-3">
        <Field
          className="flex-1"
          label={messages.health.systolic}
          inputMode="numeric"
          autoComplete="off"
          value={systolic}
          onChange={({ target }) => setSystolic(target.value)}
        />
        <Field
          className="flex-1"
          label={messages.health.diastolic}
          inputMode="numeric"
          autoComplete="off"
          value={diastolic}
          onChange={({ target }) => setDiastolic(target.value)}
        />
      </div>
      <Field
        label={messages.health.pulse}
        inputMode="numeric"
        autoComplete="off"
        value={pulse}
        onChange={({ target }) => setPulse(target.value)}
      />
    </EntryForm>
  )
}
