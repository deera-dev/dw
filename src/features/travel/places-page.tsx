import type { Tables } from '@/lib/database.types'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { ListRow } from '@/shared/ui/list-row'
import { LoadError } from '@/shared/ui/load-error'
import { LoadingRows } from '@/shared/ui/loading-rows'
import { PageAction } from '@/shared/ui/page-action'
import { Sheet } from '@/shared/ui/sheet'
import { useListSearch } from '@/shared/ui/use-list-search'
import { useOverlay } from '@/shared/use-overlay'
import { PlaceForm } from './place-form'
import { usePlaces } from './use-travel'

const NEW_PLACE = 'place-new'
const text = messages.travel

type DreamPlace = Tables<'travel_wishlist'>

const PLACE_LIST = {
  id: 'dream-places',
  label: text.searchPlaces,
  textOf: ({ place_name: name, notes }: DreamPlace) => `${name} ${notes ?? ''}`,
  sorts: [
    {
      value: 'newest',
      label: messages.list.newest,
      compare: (a: DreamPlace, b: DreamPlace) => b.created_at.localeCompare(a.created_at),
    },
    {
      value: 'name',
      label: messages.list.name,
      compare: (a: DreamPlace, b: DreamPlace) =>
        a.place_name.localeCompare(b.place_name, 'id'),
    },
  ],
  filters: [],
}

export function PlacesPage() {
  const { overlay, open, close } = useOverlay()
  const { data: places, isError } = usePlaces()
  const { field, found, isSearching } = useListSearch(places, PLACE_LIST)
  const edited = places?.find(({ id }) => id === overlay)

  return (
    <>
      <div className="flex flex-col gap-4 px-gutter py-4">
        {isError ? <LoadError /> : null}
        {field}
        {found?.length === 0 ? (
          <p className="text-muted">
            {isSearching ? messages.list.nothing : text.noPlaces}
          </p>
        ) : null}
      </div>
      <ul>
        {found?.map((place) => (
          <ListRow
            key={place.id}
            title={place.place_name}
            detail={place.notes}
            onOpen={() => open(place.id)}
          />
        ))}
      </ul>
      {places || isError ? null : <LoadingRows />}
      <PageAction>
        <Button onClick={() => open(NEW_PLACE)}>{text.addPlace}</Button>
      </PageAction>
      <Sheet
        title={edited ? text.editPlace : text.newPlace}
        open={overlay === NEW_PLACE || Boolean(edited)}
        onClose={close}
      >
        <PlaceForm edited={edited} onClose={close} />
      </Sheet>
    </>
  )
}
