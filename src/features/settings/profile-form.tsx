import { useState } from 'react'
import type { Tables } from '@/lib/database.types'
import { formatDecimal } from '@/shared/format'
import { messages } from '@/shared/messages'
import { isBetween, readDecimal } from '@/shared/read-number'
import { Choices } from '@/shared/ui/choices'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
import { StepField } from '@/shared/ui/step-field'
import { useUpdateProfile } from './use-settings'

const text = messages.settings

const GENDERS = [
  { value: 'pria', label: text.genders.pria },
  { value: 'wanita', label: text.genders.wanita },
]

type FormProps = { profile: Tables<'profiles'>; onClose: () => void }

export function ProfileForm({ profile, onClose }: FormProps) {
  const [name, setName] = useState(profile.name)
  const [birthDate, setBirthDate] = useState(profile.birth_date ?? '')
  const [marriageDate, setMarriageDate] = useState(profile.marriage_date ?? '')
  const [height, setHeight] = useState(
    profile.height_cm ? formatDecimal(profile.height_cm) : '',
  )
  const [gender, setGender] = useState(profile.gender)
  const updateProfile = useUpdateProfile()

  function save() {
    if (!name.trim()) return text.nameMissing
    const heightCm = readDecimal(height)
    if (height.trim() && !isBetween(heightCm, 50, 250)) return messages.health.heightWrong
    return updateProfile.mutateAsync({
      name: name.trim(),
      birth_date: birthDate || null,
      marriage_date: marriageDate || null,
      height_cm: heightCm,
      gender,
    })
  }

  return (
    <EntryForm onSave={save} onClose={onClose}>
      <Field
        label={text.name}
        autoComplete="off"
        value={name}
        onChange={({ target }) => setName(target.value)}
      />
      <Field
        type="date"
        label={text.birthDate}
        value={birthDate}
        onChange={({ target }) => setBirthDate(target.value)}
      />
      <Field
        type="date"
        label={text.marriageDate}
        value={marriageDate}
        onChange={({ target }) => setMarriageDate(target.value)}
      />
      <StepField
        label={messages.health.heightField}
        lowest={50}
        highest={250}
        value={height}
        onChange={setHeight}
      />
      <Choices
        label={text.gender}
        options={GENDERS}
        value={gender}
        onChange={setGender}
      />
    </EntryForm>
  )
}
