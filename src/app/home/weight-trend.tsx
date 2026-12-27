import { useRecentWeights } from '@/features/health/use-health'
import type { Tables } from '@/lib/database.types'
import { formatDecimal } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { Person } from '@/shared/people'
import { PersonBars } from '@/shared/ui/person-bars'
import { SectionTitle } from '@/shared/ui/section-title'

const SHOWN_LOGS = 6

function PersonWeights({
  person,
  logs,
}: {
  person: Person
  logs: Tables<'weight_logs'>[]
}) {
  const latest = logs.at(-1)?.weight_kg

  return (
    <div className="min-w-0 flex-1 rounded-panel bg-card p-4">
      <h3 className="text-muted">{person.name}</h3>
      {latest === undefined ? (
        <p className="text-muted">{messages.home.noWeight}</p>
      ) : (
        <>
          <p className="font-extrabold text-value">
            {messages.home.kilograms(formatDecimal(latest))}
          </p>
          <PersonBars
            person={person}
            bars={logs.map(({ id, weight_kg: value }) => ({ id, value }))}
          />
        </>
      )}
    </div>
  )
}

export function WeightTrend({ people }: { people: Person[] }) {
  const { data: logs } = useRecentWeights()
  if (!logs) return null

  return (
    <section className="px-gutter">
      <SectionTitle title={messages.home.weight} />
      <div className="flex gap-3">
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
