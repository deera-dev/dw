import { useState } from 'react'
import type { Tables } from '@/lib/database.types'
import { messages } from '@/shared/messages'
import { isBetween, readDecimal } from '@/shared/read-number'
import { AmountField } from '@/shared/ui/amount-field'
import { Choices } from '@/shared/ui/choices'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
import { useUpdateProfile } from './use-settings'

const text = messages.settings

type FormProps = { profile: Tables<'profiles'>; onClose: () => void }

export function TargetsForm({ profile, onClose }: FormProps) {
  const [glasses, setGlasses] = useState(String(profile.daily_water_target_glasses))
  const [minutes, setMinutes] = useState(String(profile.weekly_exercise_target_minutes))
  const [smokes, setSmokes] = useState(profile.is_smoker)
  const [price, setPrice] = useState(String(profile.cigarette_pack_price || ''))
  const [perPack, setPerPack] = useState(String(profile.cigarettes_per_pack))
  const updateProfile = useUpdateProfile()

  function save() {
    const glassTarget = readDecimal(glasses)
    const minuteTarget = readDecimal(minutes)
    const packSize = readDecimal(perPack)
    if (!isBetween(glassTarget, 1, 30)) return text.glassesWrong
    if (!isBetween(minuteTarget, 1, 5000)) return text.minutesWrong
    if (smokes && !isBetween(packSize, 1, 100)) return text.packWrong
    return updateProfile.mutateAsync({
      daily_water_target_glasses: Math.round(glassTarget ?? 0),
      weekly_exercise_target_minutes: Math.round(minuteTarget ?? 0),
      is_smoker: smokes,
      ...(smokes && {
        cigarette_pack_price: Number(price) || 0,
        cigarettes_per_pack: Math.round(packSize ?? 0),
      }),
    })
  }

  return (
    <EntryForm onSave={save} onClose={onClose}>
      <Field
        label={text.glasses}
        inputMode="numeric"
        autoComplete="off"
        value={glasses}
        onChange={({ target }) => setGlasses(target.value)}
      />
      <Field
        label={text.minutes}
        inputMode="numeric"
        autoComplete="off"
        value={minutes}
        onChange={({ target }) => setMinutes(target.value)}
      />
      <Choices
        label={text.smoking}
        options={[
          { value: 'no', label: text.smokesNot },
          { value: 'yes', label: text.smokes },
        ]}
        value={smokes ? 'yes' : 'no'}
        onChange={(value) => setSmokes(value === 'yes')}
      />
      {smokes ? (
        <>
          <AmountField label={text.packPrice} digits={price} onChange={setPrice} />
          <Field
            label={text.perPack}
            inputMode="numeric"
            autoComplete="off"
            value={perPack}
            onChange={({ target }) => setPerPack(target.value)}
          />
        </>
      ) : null}
    </EntryForm>
  )
}
