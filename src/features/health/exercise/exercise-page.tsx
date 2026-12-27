import { useState } from 'react'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import type { PersonKey } from '@/shared/people'
import { Choices } from '@/shared/ui/choices'
import { LoadError } from '@/shared/ui/load-error'
import { SectionTitle } from '@/shared/ui/section-title'
import { usePeople } from '@/shared/use-people'
import { calculateBmi, categorizeBmi } from '../bmi'
import { useMayBePregnant, useRecentWeights } from '../use-health'
import type { Gender } from './moves'
import { PictureCredit } from './picture-credit'
import { currentPhase } from './program'
import { ProgramList } from './program-list'
import { useFirstExerciseTime, useWeekExercises } from './use-exercise'
import { WeekPanel } from './week-panel'
import { WeekProgram } from './week-program'

function readGender(gender: string | null): Gender | null {
  return gender === 'pria' || gender === 'wanita' ? gender : null
}

export function ExercisePage() {
  const people = usePeople()
  const isPregnant = useMayBePregnant()
  const [chosen, setChosen] = useState<PersonKey | null>(null)
  const { data: weights } = useRecentWeights()
  const { data: weekLogs = [], isError } = useWeekExercises()
  const person =
    people.find(({ key }) => key === chosen) ?? people.find(({ isMe }) => isMe)
  const { data: firstTime = null } = useFirstExerciseTime(person?.id ?? '')
  if (!person) return null

  const weight = weights?.find((log) => log.created_by === person.id)?.weight_kg
  const heightCm = person.profile.height_cm
  const category =
    weight && heightCm ? categorizeBmi(calculateBmi(weight, heightCm)) : null
  const gender = readGender(person.profile.gender)
  const phase = currentPhase(firstTime, new Date())
  const today = toDateKey(new Date())

  return (
    <div className="pb-8">
      <div className="px-gutter">
        <SectionTitle title={messages.health.exerciseWeek} />
        {isError ? <LoadError /> : null}
      </div>
      <div className="flex min-h-44 gap-3 px-gutter">
        {people.map((each) => (
          <WeekPanel
            key={each.id}
            person={each}
            minutes={weekLogs
              .filter((log) => log.created_by === each.id)
              .reduce((sum, log) => sum + log.duration_minutes, 0)}
          />
        ))}
      </div>
      <div className="px-gutter pt-7">
        <Choices
          label={messages.health.whoseProgram}
          options={people.map(({ key, name }) => ({ value: key, label: name }))}
          value={person.key}
          onChange={setChosen}
        />
      </div>
      {isPregnant(person) ? (
        <p className="px-gutter pt-5">{messages.health.askDoctorAboutExercise}</p>
      ) : (
        <>
          <ProgramList
            person={person}
            category={category}
            gender={gender}
            phase={phase}
            doneToday={weekLogs.filter(
              (log) =>
                log.created_by === person.id &&
                toDateKey(new Date(log.recorded_at)) === today,
            )}
          />
          <WeekProgram category={category} gender={gender} phase={phase} />
          <PictureCredit />
        </>
      )}
    </div>
  )
}
