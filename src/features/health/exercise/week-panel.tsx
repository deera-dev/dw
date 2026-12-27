import { messages } from '@/shared/messages'
import type { Person } from '@/shared/people'
import { personBase, personFill } from '@/shared/person-classes'
import { computeStreakDays } from './streak'
import { useExerciseTimes } from './use-exercise'

export function WeekPanel({ person, minutes }: { person: Person; minutes: number }) {
  const { data: times = [] } = useExerciseTimes(person.id)
  const target = person.profile.weekly_exercise_target_minutes
  const fill = target > 0 ? Math.min(1, minutes / target) : 0
  const streak = computeStreakDays(times)

  return (
    <section
      aria-label={person.name}
      className={`relative flex min-w-0 flex-1 flex-col justify-between gap-3 overflow-hidden rounded-panel p-4 ${personBase[person.key]}`}
    >
      <div
        aria-hidden
        className={`absolute inset-x-0 bottom-0 ${personFill[person.key]}`}
        style={{ height: `${fill * 100}%` }}
      />
      <h3 className="relative font-bold">{person.name}</h3>
      <p className="relative">
        <span className="block font-extrabold text-panel">{minutes}</span>{' '}
        {messages.health.ofMinutes(target)}
        {streak > 1 ? (
          <span className="block font-bold">{messages.health.streak(streak)}</span>
        ) : null}
      </p>
    </section>
  )
}
