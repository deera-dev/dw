import type { Tables } from '@/lib/database.types'
import { describeError } from '@/shared/describe-error'
import { toDateKey, weekdayColumn } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import type { Person } from '@/shared/people'
import { CheckLine } from '@/shared/ui/check-row'
import { FormMessage } from '@/shared/ui/form-message'
import { SectionTitle } from '@/shared/ui/section-title'
import type { BmiCategory } from '../bmi'
import { useRemoveLog } from '../use-health'
import { MovePictures } from './move-pictures'
import type { Gender } from './moves'
import {
  adviceFor,
  describeAmount,
  estimateMinutes,
  type ProgramItem,
  weeklyProgram,
} from './program'
import { useAddExercise } from './use-exercise'

type ProgramListProps = {
  person: Person
  category: BmiCategory | null
  gender: Gender | null
  phase: number
  doneToday: Tables<'exercise_logs'>[]
}

export function ProgramList({
  person,
  category,
  gender,
  phase,
  doneToday,
}: ProgramListProps) {
  const addExercise = useAddExercise()
  const removeLog = useRemoveLog('exercise_logs')
  const weekday = weekdayColumn(toDateKey(new Date())) - 1
  const items = weeklyProgram(category, gender, phase)[weekday] ?? []
  const failure = addExercise.error ?? removeLog.error
  const isBusy = addExercise.isPending || removeLog.isPending

  function toggle(item: ProgramItem) {
    const log = doneToday.find(({ activity }) => activity === item.activity)
    if (log) return removeLog.mutate(log.id)
    addExercise.mutate({
      created_by: person.id,
      activity: item.activity,
      duration_minutes: estimateMinutes(item),
    })
  }

  return (
    <section>
      <div className="flex flex-col gap-1 px-gutter">
        <SectionTitle title={messages.health.today} />
        <p className="text-muted">
          {messages.health.noEquipment}{' '}
          {adviceFor(category) ?? messages.health.weightMissing}
        </p>
        {gender ? null : <p className="text-muted">{messages.health.genderMissing}</p>}
        <FormMessage
          problem={
            failure ? `${messages.errors.notSaved}. ${describeError(failure)}` : null
          }
        />
      </div>
      <ul className="flex flex-col gap-3 px-gutter pt-4">
        {items.map((item) => {
          const isDone = doneToday.some(({ activity }) => activity === item.activity)
          return (
            <li key={item.activity} className="overflow-hidden rounded-panel bg-card">
              <MovePictures name={item.activity} ids={item.pictures} isDone={isDone} />
              <CheckLine
                crossOut
                label={item.activity}
                detail={describeAmount(item)}
                checked={isDone}
                disabled={!person.isMe || isBusy}
                onChange={() => toggle(item)}
              />
            </li>
          )
        })}
      </ul>
    </section>
  )
}
