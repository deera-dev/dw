import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { ListRow } from '@/shared/ui/list-row'
import { LoadError } from '@/shared/ui/load-error'
import { PageAction } from '@/shared/ui/page-action'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'
import { PlaceForm } from './place-form'
import { usePlaces } from './use-travel'

const NEW_PLACE = 'place-new'
const text = messages.travel

export function PlacesPage() {
  const { overlay, open, close } = useOverlay()
  const { data: places, isError } = usePlaces()
  const edited = places?.find(({ id }) => id === overlay)

  return (
    <>
      <div className="px-gutter pt-4">
        {isError ? <LoadError /> : null}
        {places?.length === 0 ? <p className="text-muted">{text.noPlaces}</p> : null}
      </div>
      <ul className="divide-y divide-line">
        {places?.map((place) => (
          <ListRow
            key={place.id}
            title={place.place_name}
            detail={place.notes}
            onOpen={() => open(place.id)}
          />
        ))}
      </ul>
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
