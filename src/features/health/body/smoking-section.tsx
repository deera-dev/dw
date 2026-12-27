import { describeError } from '@/shared/describe-error'
import { formatRupiah } from '@/shared/format'
import { toDateKey, toIso } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import type { Person } from '@/shared/people'
import { FormMessage } from '@/shared/ui/form-message'
import { TwoSides } from '@/shared/ui/two-sides'
import { useOverlay } from '@/shared/use-overlay'
import { usePeople } from '@/shared/use-people'
import { smokedSince, smokingCost, weekBefore } from '../trends'
import { useAddCigarette, useWeekOfSmoking } from '../use-health'
import { LogSheet } from './log-sheet'
import { Metric } from './metric'
import { RemoveLogSheet } from './remove-log-sheet'

const LOGS = 'smoking-logs'

export function SmokingSection() {
  const { open } = useOverlay()
  const people = usePeople()
  const { data: logs = [] } = useWeekOfSmoking()
  const addCigarette = useAddCigarette()
  const me = people.find((person) => person.isMe)
  if (!me || !people.some(({ profile }) => profile.is_smoker)) return null

  const now = new Date()
  const logsOf = (person: Person) => logs.filter((log) => log.created_by === person.id)
  const entries = logsOf(me).map((log) => ({
    id: log.id,
    time: log.recorded_at,
    label: messages.health.cigarettes(log.cigarette_count),
  }))

  return (
    <Metric
      title={messages.health.smoking}
      {...(me.profile.is_smoker && {
        add: {
          label: messages.health.addCigarette,
          busy: addCigarette.isPending,
          onAdd: () => addCigarette.mutate(me.id),
        },
      })}
      onShowLogs={() => open(LOGS)}
    >
      <TwoSides people={people}>
        {(person) => {
          if (!person.profile.is_smoker) return <p>{messages.health.doesNotSmoke}</p>
          const today = smokedSince(logsOf(person), new Date(toIso(toDateKey(now))))
          const week = smokedSince(logsOf(person), weekBefore(now))
          return (
            <>
              <p className="font-extrabold text-title">
                {messages.health.cigarettes(today)}
              </p>
              <p>{formatRupiah(smokingCost(person.profile, today))}</p>
              <p>
                {messages.health.smokingWeek(
                  week,
                  formatRupiah(smokingCost(person.profile, week)),
                )}
              </p>
            </>
          )
        }}
      </TwoSides>
      <div className="px-gutter">
        <FormMessage
          problem={
            addCigarette.isError
              ? `${messages.errors.notSaved}. ${describeError(addCigarette.error)}`
              : null
          }
        />
      </div>
      <LogSheet name={LOGS} title={messages.health.smokingLogs} entries={entries} />
      <RemoveLogSheet table="smoking_logs" entries={entries} />
    </Metric>
  )
}
