import { useState } from 'react'
import type { Tables } from '@/lib/database.types'
import { messages } from '@/shared/messages'
import { Choices } from '@/shared/ui/choices'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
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
  const [gender, setGender] = useState(profile.gender)
  const updateProfile = useUpdateProfile()

  function save() {
    if (!name.trim()) return text.nameMissing
    return updateProfile.mutateAsync({
      name: name.trim(),
      birth_date: birthDate || null,
      marriage_date: marriageDate || null,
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
      <Choices
        label={text.gender}
        options={GENDERS}
        value={gender}
        onChange={setGender}
      />
    </EntryForm>
  )
}
