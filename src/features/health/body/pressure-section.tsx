import type { Tables } from '@/lib/database.types'
import { formatMoment } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import type { Person } from '@/shared/people'
import { Sheet } from '@/shared/ui/sheet'
import { TwoSides } from '@/shared/ui/two-sides'
import { useOverlay } from '@/shared/use-overlay'
import { usePeople } from '@/shared/use-people'
import { categorizeBloodPressure } from '../blood-pressure'
import { averagePressure } from '../trends'
import { useMayBePregnant, useRecentPressures } from '../use-health'
import { LogSheet } from './log-sheet'
import { Metric } from './metric'
import { PressureForm } from './pressure-form'

type PressureLog = Tables<'blood_pressure_logs'>

const LOGS = 'pressure-logs'
const NEW = 'pressure-new'

export function describeReading(log: PressureLog): string {
  const reading = `${log.systolic}/${log.diastolic}`
  return log.pulse ? `${reading}, ${messages.health.withPulse(log.pulse)}` : reading
}

function adviceFor(log: PressureLog, pregnant: boolean): string | null {
  const level = categorizeBloodPressure(log.systolic, log.diastolic)
  if (level === 'krisis') return messages.health.seeDoctorNow
  if (level === 'hipertensi_2' && pregnant) return messages.health.seeMidwifeNow
  return null
}

function PersonPressure({ logs, pregnant }: { logs: PressureLog[]; pregnant: boolean }) {
  const [latest] = logs
  if (!latest) return <p>{messages.health.notRecorded}</p>
  const average = averagePressure(logs)
  const advice = adviceFor(latest, pregnant)

  return (
    <>
      <p className="font-extrabold text-title">
        {latest.systolic}/{latest.diastolic}
      </p>
      <p className="font-bold">
        {
          messages.health.pressureLevels[
            categorizeBloodPressure(latest.systolic, latest.diastolic)
          ]
        }
      </p>
      {advice ? <p className="font-bold text-danger">{advice}</p> : null}
      <p>{formatMoment(latest.recorded_at, toDateKey(new Date()))}</p>
      {average ? (
        <p>
          {messages.health.average(
            average.count,
            `${average.systolic}/${average.diastolic}`,
          )}
        </p>
      ) : null}
    </>
  )
}

export function PressureSection() {
  const { overlay, open, close } = useOverlay()
  const people = usePeople()
  const isPregnant = useMayBePregnant()
  const { data: logs = [] } = useRecentPressures()
  const logsOf = (person: Person) => logs.filter((log) => log.created_by === person.id)
  const own = people.filter((person) => person.isMe).flatMap(logsOf)
  const edited = own.find(({ id }) => id === overlay)

  return (
    <Metric
      title={messages.health.pressure}
      add={{ label: messages.health.addPressure, onAdd: () => open(NEW) }}
      onShowLogs={() => open(LOGS)}
    >
      <TwoSides people={people}>
        {(person) => (
          <PersonPressure logs={logsOf(person)} pregnant={isPregnant(person)} />
        )}
      </TwoSides>
      <LogSheet
        name={LOGS}
        title={messages.health.pressureLogs}
        entries={own.map((log) => ({
          id: log.id,
          time: log.recorded_at,
          label: describeReading(log),
        }))}
      />
      <Sheet
        title={edited ? messages.health.editPressure : messages.health.addPressure}
        open={overlay === NEW || Boolean(edited)}
        onClose={close}
      >
        <PressureForm edited={edited} last={own[0]} onClose={close} />
      </Sheet>
    </Metric>
  )
}
