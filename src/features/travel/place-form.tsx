import { useState } from 'react'
import type { Tables } from '@/lib/database.types'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
import { useAddPlace, useDeletePlace, useUpdatePlace } from './use-travel'

const text = messages.travel

type PlaceFormProps = {
  edited: Tables<'travel_wishlist'> | undefined
  onClose: () => void
}

export function PlaceForm({ edited, onClose }: PlaceFormProps) {
  const userId = useUserId()
  const [name, setName] = useState(edited?.place_name ?? '')
  const [notes, setNotes] = useState(edited?.notes ?? '')
  const addPlace = useAddPlace()
  const updatePlace = useUpdatePlace()
  const deletePlace = useDeletePlace()

  function save() {
    if (!name.trim()) return text.placeMissing
    const values = { place_name: name.trim(), notes: notes.trim() || null }
    if (edited) return updatePlace.mutateAsync({ id: edited.id, patch: values })
    return addPlace.mutateAsync({ ...values, created_by: userId })
  }

  return (
    <EntryForm
      onSave={save}
      onClose={onClose}
      removal={
        edited && {
          question: `${text.deletePlace} ${edited.place_name}`,
          remove: () => deletePlace.mutateAsync(edited.id),
        }
      }
    >
      <Field
        label={text.place}
        autoComplete="off"
        value={name}
        onChange={({ target }) => setName(target.value)}
      />
      <Field
        label={text.placeNotes}
        autoComplete="off"
        value={notes}
        onChange={({ target }) => setNotes(target.value)}
      />
    </EntryForm>
  )
}
