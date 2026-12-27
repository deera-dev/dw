import { useState } from 'react'
import type { Tables } from '@/lib/database.types'
import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import type { Person } from '@/shared/people'
import { Button } from '@/shared/ui/button'
import { CheckLine } from '@/shared/ui/check-row'
import { FormMessage } from '@/shared/ui/form-message'
import { SectionTitle } from '@/shared/ui/section-title'
import type { BmiCategory } from '../bmi'
import { useRemoveLog } from '../use-health'
import { MovePictures } from './move-pictures'
import type { Gender } from './moves'
import { adviceFor, describeAmount, type ProgramItem } from './program'
import { SessionPanel } from './session-panel'
import { useAddExercises } from './use-exercise'

const text = messages.health.session

type ProgramListProps = {
  person: Person
  category: BmiCategory | null
  gender: Gender | null
  items: ProgramItem[]
  doneToday: Tables<'exercise_logs'>[]
}

export function ProgramList({
  person,
  category,
  gender,
  items,
  doneToday,
}: ProgramListProps) {
  const addExercise = useAddExercises(person.id)
  const [session, setSession] = useState<ProgramItem[] | null>(null)
  const removeLog = useRemoveLog('exercise_logs')
  const failure = addExercise.error ?? removeLog.error
  const isBusy = addExercise.isPending || removeLog.isPending
  const left = items.filter(
    (item) => !doneToday.some(({ activity }) => activity === item.activity),
  )

  function toggle(item: ProgramItem) {
    const log = doneToday.find(({ activity }) => activity === item.activity)
    if (log) return removeLog.mutate(log.id)
    addExercise.mutate([item])
  }

  if (session && person.isMe) {
    return (
      <SessionPanel person={person} items={session} onClose={() => setSession(null)} />
    )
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
        {person.isMe && left.length > 0 ? (
          <>
            <Button className="mt-3" onClick={() => setSession(left)}>
              {left.length < items.length ? text.goOn : text.start}
            </Button>
            <p className="px-1 text-muted text-sm">{text.hint}</p>
          </>
        ) : null}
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
      {person.isMe && left.length > 1 ? (
        <div className="px-gutter pt-3">
          <Button
            quiet
            className="bg-raised"
            busy={addExercise.isPending}
            onClick={() => addExercise.mutate(left)}
          >
            {text.allDone}
          </Button>
        </div>
      ) : null}
    </section>
  )
}
