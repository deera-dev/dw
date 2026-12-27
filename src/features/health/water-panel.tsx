import { describeError } from '@/shared/describe-error'
import { formatTime } from '@/shared/format'
import { waterProgress } from '@/shared/hydration'
import { messages } from '@/shared/messages'
import type { Person } from '@/shared/people'
import { personBase, personFill } from '@/shared/person-classes'
import { Button } from '@/shared/ui/button'
import { useAddWaterGlass, useTodayWater } from './use-health'

export function WaterPanel({ person }: { person: Person }) {
  const { data: logs = [] } = useTodayWater()
  const addGlass = useAddWaterGlass()
  const own = logs.filter((log) => log.created_by === person.id)
  const glasses = own.reduce((sum, log) => sum + log.amount_glasses, 0)
  const lastDrink = own
    .map((log) => log.recorded_at)
    .sort((a, b) => Date.parse(b) - Date.parse(a))[0]
  const target = person.profile.daily_water_target_glasses
  const { fill, missing, isLate } = waterProgress(glasses, target, new Date().getHours())

  return (
    <section
      aria-label={person.name}
      className={`relative flex min-w-0 flex-1 flex-col justify-between gap-3 overflow-hidden rounded-panel p-4 ${personBase[person.key]}`}
    >
      <div
        aria-hidden
        className={`absolute inset-x-0 bottom-0 transition-[height] duration-300 motion-reduce:transition-none ${personFill[person.key]}`}
        style={{ height: `${fill * 100}%` }}
      />
      <h2 className="relative font-bold">{person.name}</h2>
      <p className="relative">
        <span className="block font-extrabold text-panel">{glasses}</span>{' '}
        {messages.home.ofGlasses(target)}
        {isLate ? (
          <span className="block font-bold">{messages.home.glassesMissing(missing)}</span>
        ) : null}
      </p>
      <div className="relative">
        {person.isMe ? (
          <Button
            onClick={() => addGlass.mutate(person.id)}
            disabled={addGlass.isPending}
          >
            {messages.home.drink}
          </Button>
        ) : (
          <p className="flex min-h-13 items-center">
            {lastDrink
              ? messages.home.lastDrink(formatTime(lastDrink))
              : messages.home.noDrink}
          </p>
        )}
        {addGlass.isError ? (
          <p role="alert" className="mt-2">
            {messages.errors.notSaved}. {describeError(addGlass.error)}
          </p>
        ) : null}
      </div>
    </section>
  )
}
