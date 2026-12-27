import type { Person } from '@/shared/people'
import { personFill } from '@/shared/person-classes'

const LOWEST_BAR = 30
const BAR_RANGE = 70

export type Bar = { id: string; value: number }

export function PersonBars({ person, bars }: { person: Person; bars: Bar[] }) {
  const values = bars.map(({ value }) => value)
  const lowest = Math.min(...values)
  const range = Math.max(...values) - lowest || 1
  return (
    <div aria-hidden className="mt-2 flex h-10 items-end gap-1">
      {bars.map(({ id, value }) => (
        <span
          key={id}
          className={`flex-1 rounded-md ${personFill[person.key]}`}
          style={{ height: `${LOWEST_BAR + ((value - lowest) / range) * BAR_RANGE}%` }}
        />
      ))}
    </div>
  )
}
