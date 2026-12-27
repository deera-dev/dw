import { messages } from '@/shared/messages'
import type { Place } from './api'
import { mapsAddress } from './maps-link'
import type { PlaceCategory } from './place-form'

const text = messages.map

export function PlaceRow({ place, onOpen }: { place: Place; onOpen: () => void }) {
  return (
    <li className="flex items-center gap-2 pr-gutter">
      <button
        type="button"
        onClick={onOpen}
        className="min-h-15 min-w-0 flex-1 py-2.5 pl-gutter text-left -outline-offset-3 active:bg-raised"
      >
        <span className="block break-words font-bold">{place.name}</span>{' '}
        <span className="line-clamp-2 text-faint text-sm">
          {[text.categories[place.category as PlaceCategory], place.notes]
            .filter(Boolean)
            .join(', ')}
        </span>
      </button>
      <a
        href={mapsAddress(place)}
        target="_blank"
        rel="noreferrer"
        aria-label={text.routeTo(place.name)}
        className="press flex min-h-11 items-center rounded-control bg-raised px-4 font-bold"
      >
        {text.route}
      </a>
    </li>
  )
}
