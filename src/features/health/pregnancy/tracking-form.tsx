import { useState } from 'react'
import type { Tables } from '@/lib/database.types'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { isBetween, readDecimal } from '@/shared/read-number'
import { Choices } from '@/shared/ui/choices'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
import { StepField } from '@/shared/ui/step-field'
import { useSavePregnancy } from './use-pregnancy'

type Mode = 'siklus' | 'hamil' | 'off'

const text = messages.pregnancy

const MODES: { value: Mode; label: string }[] = [
  { value: 'siklus', label: text.modes.cycle },
  { value: 'hamil', label: text.modes.pregnancy },
  { value: 'off', label: text.modes.off },
]

type TrackingFormProps = {
  tracked: Tables<'pregnancy_profile'> | undefined
  onClose: () => void
}

export function TrackingForm({ tracked, onClose }: TrackingFormProps) {
  const save = useSavePregnancy(tracked?.id)
  const [mode, setMode] = useState<Mode>(
    tracked?.tracking_mode === 'hamil' ? 'hamil' : 'siklus',
  )
  const [lastPeriod, setLastPeriod] = useState(tracked?.last_period_date ?? '')
  const [pregnantSince, setPregnantSince] = useState(tracked?.pregnancy_start_date ?? '')
  const [length, setLength] = useState(String(tracked?.cycle_length_days ?? 28))
  const today = toDateKey(new Date())

  function submit() {
    if (mode === 'off') return save.mutateAsync({ is_enabled: false })
    const date = mode === 'hamil' ? pregnantSince : lastPeriod
    if (!date || date > today) return text.dateWrong
    const cycleLength = readDecimal(length)
    if (cycleLength === null || !isBetween(cycleLength, 15, 60)) return text.lengthWrong
    return save.mutateAsync({
      is_enabled: true,
      tracking_mode: mode,
      cycle_length_days: Math.round(cycleLength),
      ...(mode === 'hamil' ? { pregnancy_start_date: date } : { last_period_date: date }),
    })
  }

  return (
    <EntryForm onSave={submit} onClose={onClose}>
      <Choices label={text.tracked} options={MODES} value={mode} onChange={setMode} />
      {mode === 'siklus' ? (
        <>
          <Field
            type="date"
            max={today}
            label={text.lastPeriod}
            value={lastPeriod}
            onChange={({ target }) => setLastPeriod(target.value)}
          />
          <StepField
            label={text.cycleLength}
            lowest={15}
            highest={60}
            value={length}
            onChange={setLength}
          />
        </>
      ) : null}
      {mode === 'hamil' ? (
        <Field
          type="date"
          max={today}
          label={text.lastPeriod}
          value={pregnantSince}
          onChange={({ target }) => setPregnantSince(target.value)}
        />
      ) : null}
      {mode === 'off' ? <p className="text-muted">{text.offKeepsData}</p> : null}
    </EntryForm>
  )
}
