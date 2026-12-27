import { useEffect, useMemo, useState } from 'react'
import { messages } from '@/shared/messages'
import type { Person } from '@/shared/people'
import { BackTitle } from '@/shared/ui/back-title'
import { Button } from '@/shared/ui/button'
import { Choices } from '@/shared/ui/choices'
import { LoadError } from '@/shared/ui/load-error'
import { PageAction } from '@/shared/ui/page-action'
import { SectionTitle } from '@/shared/ui/section-title'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'
import { usePeople } from '@/shared/use-people'
import type { Location, Place } from './api'
import { hasGoogleMaps } from './google-maps'
import { MapView, type Mark } from './map-view'
import { PLACE_CATEGORIES, type PlaceCategory, PlaceForm } from './place-form'
import { PlaceRow } from './place-row'
import { useLocations, usePlaces } from './use-map'
import { knownLocation } from './whereabouts'
import { WhereaboutsSection } from './whereabouts-section'

const NEW_PLACE = 'saved-place-new'
const CLOCK_MS = 30_000
const text = messages.map

function useNow(): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), CLOCK_MS)
    return () => clearInterval(timer)
  }, [])
  return now
}

function toMarks(places: Place[], people: Person[], locations: Location[]): Mark[] {
  return [
    ...places.map(({ id, name, latitude, longitude }) => ({
      id,
      label: name,
      latitude,
      longitude,
      kind: 'place' as const,
    })),
    ...people.flatMap(({ id, name, key }) => {
      const known = knownLocation(
        locations.find((row) => row.is_sharing && row.profile_id === id),
      )
      if (!known) return []
      const { latitude, longitude } = known
      return [{ id, label: name, latitude, longitude, kind: key }]
    }),
  ]
}

const NO_LOCATIONS: Location[] = []

export function MapPage() {
  const { overlay, open, close } = useOverlay()
  const people = usePeople()
  const now = useNow()
  const { data: locations = NO_LOCATIONS, isError: locationsFailed } = useLocations()
  const { data: places, isError: placesFailed } = usePlaces()
  const [category, setCategory] = useState<PlaceCategory | 'all'>('all')
  const shown = useMemo(
    () => places?.filter((place) => category === 'all' || place.category === category),
    [places, category],
  )
  const edited = places?.find(({ id }) => id === overlay)
  const me = people.find((person) => person.isMe)
  const near = knownLocation(locations.find(({ profile_id: id }) => id === me?.id))

  const marks = useMemo(
    () => toMarks(shown ?? [], people, locations),
    [shown, people, locations],
  )

  return (
    <>
      <BackTitle title={messages.menu.map} to="/menu" />
      {locationsFailed || placesFailed ? (
        <div className="px-gutter">
          <LoadError />
        </div>
      ) : null}
      <WhereaboutsSection
        people={people}
        locations={locations}
        places={places ?? []}
        now={now}
      />
      {hasGoogleMaps ? <MapView marks={marks} onOpen={open} /> : null}
      <div className="flex flex-col gap-3 px-gutter">
        <SectionTitle title={text.savedPlaces} />
        {places && places.length > 0 ? (
          <Choices
            label={text.show}
            options={[{ value: 'all', label: text.all }, ...PLACE_CATEGORIES]}
            value={category}
            onChange={setCategory}
          />
        ) : null}
        {shown?.length === 0 ? <p className="text-muted">{text.noPlaces}</p> : null}
      </div>
      <ul className="divide-y divide-line">
        {shown?.map((place) => (
          <PlaceRow key={place.id} place={place} onOpen={() => open(place.id)} />
        ))}
      </ul>
      <PageAction>
        <Button onClick={() => open(NEW_PLACE)}>{messages.actions.addPlace}</Button>
      </PageAction>
      <Sheet
        title={edited ? text.editPlace : messages.actions.addPlace}
        open={overlay === NEW_PLACE || Boolean(edited)}
        onClose={close}
      >
        <PlaceForm edited={edited} near={near} onClose={close} />
      </Sheet>
    </>
  )
}
