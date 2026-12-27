import { describeError } from '@/shared/describe-error'
import { formatMoment } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import type { Person } from '@/shared/people'
import { FormMessage } from '@/shared/ui/form-message'
import { TwoSides } from '@/shared/ui/two-sides'
import type { Location, Place } from './api'
import { useDeviceSharing } from './device-sharing'
import { formatDistance, formatDurationShort } from './geo'
import { useStopSharing } from './use-map'
import {
  describeWhereabouts,
  distanceBetween,
  knownLocation,
  togetherSince,
} from './whereabouts'

const text = messages.map

type WhereaboutsSectionProps = {
  people: Person[]
  locations: Location[]
  places: Place[]
  now: Date
}

function DistanceLine({ shared, now }: { shared: Location[]; now: Date }) {
  const [first, second] = shared
  if (!first || !second) return null
  const together = togetherSince(first, second)
  return (
    <p className="px-gutter pt-5 pb-4 font-extrabold text-title">
      {together
        ? text.togetherFor(formatDurationShort(now.getTime() - together.getTime()))
        : text.apart(formatDistance(distanceBetween(first, second)))}
    </p>
  )
}

export function WhereaboutsSection({
  people,
  locations,
  places,
  now,
}: WhereaboutsSectionProps) {
  const { isOn, isRefused, turn } = useDeviceSharing()
  const stopSharing = useStopSharing()
  const locationOf = (person: Person) =>
    locations.find(({ profile_id: id }) => id === person.id)
  const shared = people.flatMap((person) => {
    const location = locationOf(person)
    const known = location?.is_sharing ? knownLocation(location) : null
    return known ? [known] : []
  })

  const me = people.find((person) => person.isMe)
  const isVisible = isOn || Boolean(me && locationOf(me)?.is_sharing)

  function toggle() {
    if (!isVisible) {
      turn(true)
      return
    }
    turn(false)
    stopSharing.mutate(undefined, { onError: () => turn(isOn) })
  }

  return (
    <section>
      <DistanceLine shared={shared} now={now} />
      <TwoSides people={people}>
        {(person) => {
          const location = locationOf(person)
          const known = knownLocation(location)
          if (!location?.is_sharing || !known) return <p>{text.notShared}</p>
          return (
            <>
              <p className="font-bold">{describeWhereabouts(known, places, now)}</p>
              <p>
                {text.since(
                  formatDurationShort(now.getTime() - Date.parse(known.arrived_at)),
                )}
              </p>
              <p className="text-sm">
                {text.lastPosition(formatMoment(known.updated_at, toDateKey(now)))}
              </p>
            </>
          )
        }}
      </TwoSides>
      <div className="flex flex-col gap-2 px-gutter py-3">
        <button
          type="button"
          aria-pressed={isVisible}
          disabled={stopSharing.isPending}
          onClick={toggle}
          className="press min-h-13 rounded-control bg-raised font-bold disabled:opacity-60"
        >
          {isVisible ? text.stopSharing : text.share}
        </button>
        <p className="text-faint text-sm">
          {isOn ? text.sharingHint : isVisible ? text.stillVisible : text.shareHint}
        </p>
        <FormMessage
          problem={
            isRefused
              ? text.positionRefused
              : stopSharing.isError
                ? `${messages.errors.notSaved}. ${describeError(stopSharing.error)}`
                : null
          }
        />
      </div>
    </section>
  )
}
