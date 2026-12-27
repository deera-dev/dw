import type { Tables } from '@/lib/database.types'
import { formatDecimal } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { Person } from '@/shared/people'
import { PersonBars } from '@/shared/ui/person-bars'
import { Sheet } from '@/shared/ui/sheet'
import { TwoSides } from '@/shared/ui/two-sides'
import { useOverlay } from '@/shared/use-overlay'
import { usePeople } from '@/shared/use-people'
import { calculateBmi, categorizeBmi } from '../bmi'
import { type WeightGoal, weightChange, weightGoal } from '../trends'
import { useMayBePregnant, useRecentWeights } from '../use-health'
import { LogSheet } from './log-sheet'
import { Metric } from './metric'
import { WeightForm } from './weight-form'

const LOGS = 'weight-logs'
const NEW = 'weight-new'
const SHOWN_BARS = 6

function describeChange(change: number): string {
  const kilograms = formatDecimal(Math.abs(change))
  if (change === 0) return messages.health.steady
  return change > 0 ? messages.health.gained(kilograms) : messages.health.lost(kilograms)
}

function describeGoal({ change, weeks }: WeightGoal) {
  const kilograms = formatDecimal(Math.abs(change))
  return change > 0
    ? messages.health.toGain(kilograms, weeks)
    : messages.health.toLose(kilograms, weeks)
}

function WeightGuide({ weight, heightCm }: { weight: number; heightCm: number }) {
  const goal = weightGoal(weight, heightCm)
  const category = categorizeBmi(calculateBmi(weight, heightCm))
  return (
    <>
      <p className="font-bold">{messages.health.bmi[category]}</p>
      <p>{messages.health.ideal(formatDecimal(goal.min), formatDecimal(goal.max))}</p>
      {goal.change === 0 ? null : <p>{describeGoal(goal)}</p>}
    </>
  )
}

function PersonWeight({
  person,
  logs,
  pregnant,
}: {
  person: Person
  logs: Tables<'weight_logs'>[]
  pregnant: boolean
}) {
  const [latest] = logs
  if (!latest) return <p>{messages.health.notRecorded}</p>
  const change = weightChange(logs.map((log) => log.weight_kg))
  const heightCm = person.profile.height_cm

  return (
    <>
      <p className="font-extrabold text-title">
        {messages.home.kilograms(formatDecimal(latest.weight_kg))}
      </p>
      {change === null ? null : <p>{describeChange(change)}</p>}
      <PersonBars
        person={person}
        bars={logs
          .slice(0, SHOWN_BARS)
          .reverse()
          .map(({ id, weight_kg: value }) => ({ id, value }))}
      />
      <div className="flex flex-col gap-1 pt-2">
        {pregnant ? <p>{messages.health.askDoctorAboutWeight}</p> : null}
        {!pregnant && heightCm ? (
          <WeightGuide weight={latest.weight_kg} heightCm={heightCm} />
        ) : null}
        {!pregnant && !heightCm ? <p>{messages.health.heightMissing}</p> : null}
      </div>
    </>
  )
}

export function WeightSection() {
  const { overlay, open, close } = useOverlay()
  const people = usePeople()
  const isPregnant = useMayBePregnant()
  const { data: logs = [] } = useRecentWeights()
  const logsOf = (person: Person) => logs.filter((log) => log.created_by === person.id)
  const me = people.find((person) => person.isMe)
  const own = me ? logsOf(me) : []
  const edited = own.find(({ id }) => id === overlay)

  return (
    <Metric
      title={messages.health.weight}
      add={{ label: messages.health.addWeight, onAdd: () => open(NEW) }}
      onShowLogs={() => open(LOGS)}
    >
      <TwoSides people={people}>
        {(person) => (
          <PersonWeight
            person={person}
            logs={logsOf(person)}
            pregnant={isPregnant(person)}
          />
        )}
      </TwoSides>
      <LogSheet
        name={LOGS}
        title={messages.health.weightLogs}
        entries={own.map((log) => ({
          id: log.id,
          time: log.recorded_at,
          label: messages.home.kilograms(formatDecimal(log.weight_kg)),
        }))}
      />
      <Sheet
        title={edited ? messages.health.editWeight : messages.health.addWeight}
        open={overlay === NEW || Boolean(edited)}
        onClose={close}
      >
        {me ? <WeightForm me={me} edited={edited} last={own[0]} onClose={close} /> : null}
      </Sheet>
    </Metric>
  )
}
