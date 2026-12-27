import { personFill } from '@/shared/person-classes'
import { usePeople } from '@/shared/use-people'
import type { Pocket } from './plan'

function percent(part: number, whole: number): string {
  return whole > 0 ? `${Math.min(Math.max(part / whole, 0), 1) * 100}%` : '0%'
}

export function PocketBar({ pocket }: { pocket: Pocket }) {
  const people = usePeople()
  if (pocket.kind === 'goal') {
    if (!pocket.targetAmount) return null
    return (
      <span aria-hidden className="mt-1.5 flex h-3.5 bg-raised">
        <span
          className="bg-muted"
          style={{ width: percent(pocket.available, pocket.targetAmount) }}
        />
      </span>
    )
  }
  const whole = Math.max(pocket.carried + pocket.allocated, pocket.spent)
  return (
    <span aria-hidden className="mt-1.5 flex h-3.5 bg-raised">
      {people.map((person) => (
        <span
          key={person.id}
          className={personFill[person.key]}
          style={{ width: percent(pocket.spentBy[person.id] ?? 0, whole) }}
        />
      ))}
    </span>
  )
}
