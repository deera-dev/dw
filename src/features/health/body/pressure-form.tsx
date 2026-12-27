import { useState } from 'react'
import type { Tables } from '@/lib/database.types'
import { formatMoment } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { isBetween, readDecimal } from '@/shared/read-number'
import { useUserId } from '@/shared/session/session-store'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
import { StepField } from '@/shared/ui/step-field'
import { useAddPressure, useRemoveLog, useUpdatePressure } from '../use-health'

type PressureFormProps = {
  edited: Tables<'blood_pressure_logs'> | undefined
  last: Tables<'blood_pressure_logs'> | undefined
  onClose: () => void
}

export function PressureForm({ edited, last, onClose }: PressureFormProps) {
  const userId = useUserId()
  const known = edited ?? last
  const [systolic, setSystolic] = useState(String(known?.systolic ?? ''))
  const [diastolic, setDiastolic] = useState(String(known?.diastolic ?? ''))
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
      {last && !edited ? (
        <p className="text-muted">
          {messages.health.lastPressure(
            `${last.systolic}/${last.diastolic}`,
            formatMoment(last.recorded_at, toDateKey(new Date())),
          )}
        </p>
      ) : null}
      <StepField
        label={messages.health.systolic}
        lowest={50}
        highest={300}
        value={systolic}
        onChange={setSystolic}
      />
      <StepField
        label={messages.health.diastolic}
        lowest={30}
        highest={200}
        value={diastolic}
        onChange={setDiastolic}
      />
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
