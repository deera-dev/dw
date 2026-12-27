import { useRecentWeights } from '@/features/health/use-health'
import type { Tables } from '@/lib/database.types'
import { formatDecimal } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { Person } from '@/shared/people'
import { personFill } from '@/shared/person-classes'
import { SectionTitle } from '@/shared/ui/section-title'

const LOWEST_BAR = 30
const BAR_RANGE = 70
const SHOWN_LOGS = 6

function PersonWeights({
  person,
  logs,
}: {
  person: Person
  logs: Tables<'weight_logs'>[]
}) {
  const weights = logs.map((log) => log.weight_kg)
  const latest = weights.at(-1)
  const lowest = Math.min(...weights)
  const range = Math.max(...weights) - lowest || 1

  return (
    <div className="flex-1">
      <h3 className="text-muted">{person.name}</h3>
      {latest === undefined ? (
        <p className="text-muted">{messages.home.noWeight}</p>
      ) : (
        <>
          <p className="font-extrabold text-title">
            {messages.home.kilograms(formatDecimal(latest))}
          </p>
          <div aria-hidden className="mt-2 flex h-10 items-end gap-1">
            {logs.map(({ id, weight_kg: weight }) => (
              <span
                key={id}
                className={`flex-1 ${personFill[person.key]}`}
                style={{
                  height: `${LOWEST_BAR + ((weight - lowest) / range) * BAR_RANGE}%`,
                }}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export function WeightTrend({ people }: { people: Person[] }) {
  const { data: logs } = useRecentWeights()
  if (!logs) return null

  return (
    <section>
      <SectionTitle title={messages.home.weight} />
      <div className="flex gap-6">
        {people.map((person) => (
          <PersonWeights
            key={person.id}
            person={person}
            logs={logs
              .filter((log) => log.created_by === person.id)
              .slice(0, SHOWN_LOGS)
              .reverse()}
          />
        ))}
      </div>
    </section>
  )
}
