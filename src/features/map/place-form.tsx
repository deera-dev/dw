import { useState } from 'react'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { Choices } from '@/shared/ui/choices'
import { EntryForm } from '@/shared/ui/entry-form'
import { Field } from '@/shared/ui/field'
import type { Place, Point } from './api'
import { SpotField } from './spot-field'
import { useAddPlace, useDeletePlace, useUpdatePlace } from './use-map'

const text = messages.map

export type PlaceCategory = keyof typeof text.categories

export const PLACE_CATEGORIES = Object.entries(text.categories).map(([value, label]) => ({
  value: value as PlaceCategory,
  label,
}))

type PlaceFormProps = {
  edited: Place | undefined
  near: Point | null
  onClose: () => void
}

export function PlaceForm({ edited, near, onClose }: PlaceFormProps) {
  const userId = useUserId()
  const [name, setName] = useState(edited?.name ?? '')
  const [spot, setSpot] = useState<Point | null>(edited ?? null)
  const [category, setCategory] = useState(
    (edited?.category ?? 'resto_cafe') as PlaceCategory,
  )
  const [notes, setNotes] = useState(edited?.notes ?? '')
  const addPlace = useAddPlace()
  const updatePlace = useUpdatePlace()
  const deletePlace = useDeletePlace()

  function pick({ latitude, longitude }: Point, foundName: string) {
    setSpot({ latitude, longitude })
    if (foundName) setName(foundName)
  }

  function save() {
    if (!spot) return text.spotMissing
    if (!name.trim()) return text.nameMissing
    const values = {
      name: name.trim(),
      category,
      notes: notes.trim() || null,
      latitude: spot.latitude,
      longitude: spot.longitude,
    }
    if (edited) return updatePlace.mutateAsync({ id: edited.id, patch: values })
    return addPlace.mutateAsync({ ...values, created_by: userId })
  }

  return (
    <EntryForm
      onSave={save}
      onClose={onClose}
      removal={
        edited && {
          question: `${text.deletePlace} ${edited.name}`,
          remove: () => deletePlace.mutateAsync(edited.id),
        }
      }
    >
      <SpotField near={near} onPick={pick} />
      <p role="status" className={spot ? 'font-bold' : 'text-muted'}>
        {spot ? text.spotChosen : text.spotMissing}
      </p>
      <Field
        label={text.name}
        autoComplete="off"
        value={name}
        onChange={({ target }) => setName(target.value)}
      />
      <Choices
        label={text.category}
        options={PLACE_CATEGORIES}
        value={category}
        onChange={setCategory}
      />
      <Field
        label={text.notes}
        autoComplete="off"
        value={notes}
        onChange={({ target }) => setNotes(target.value)}
      />
    </EntryForm>
  )
}
