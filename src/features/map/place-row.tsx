import { messages } from '@/shared/messages'
import { LIST_ITEM, ROW } from '@/shared/ui/list-row'
import type { Place } from './api'
import { mapsAddress } from './maps-link'
import type { PlaceCategory } from './place-form'

const text = messages.map

export function PlaceRow({ place, onOpen }: { place: Place; onOpen: () => void }) {
  return (
    <li className={`${LIST_ITEM} flex items-center gap-2 pr-4`}>
      <button
        type="button"
        onClick={onOpen}
        className={`${ROW} min-w-0 flex-1 active:bg-raised`}
      >
        <span className="min-w-0">
          <span className="block break-words font-bold text-lg leading-snug">
            {place.name}
          </span>{' '}
          <span className="line-clamp-2 text-faint text-sm">
            {[text.categories[place.category as PlaceCategory], place.notes]
              .filter(Boolean)
              .join(', ')}
          </span>
        </span>
      </button>
      <a
        href={mapsAddress(place)}
        target="_blank"
        rel="noreferrer"
        aria-label={text.routeTo(place.name)}
        className="pill"
      >
        {text.route}
      </a>
    </li>
  )
}
