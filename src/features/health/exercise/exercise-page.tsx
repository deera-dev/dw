import { useState } from 'react'
import { messages } from '@/shared/messages'
import type { PersonKey } from '@/shared/people'
import { Choices } from '@/shared/ui/choices'
import { LoadError } from '@/shared/ui/load-error'
import { SectionTitle } from '@/shared/ui/section-title'
import { usePeople } from '@/shared/use-people'
import { useMayBePregnant } from '../use-health'
import { PictureCredit } from './picture-credit'
import { ProgramList } from './program-list'
import { useProgram } from './use-program'
import { WeekPanel } from './week-panel'
import { WeekProgram } from './week-program'

export function ExercisePage() {
  const people = usePeople()
  const isPregnant = useMayBePregnant()
  const [chosen, setChosen] = useState<PersonKey | null>(null)
  const person =
    people.find(({ key }) => key === chosen) ?? people.find(({ isMe }) => isMe)
  const { category, gender, phase, items, doneToday, weekLogs, isError } =
    useProgram(person)
  if (!person) return null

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
            key={person.id}
            person={person}
            category={category}
            gender={gender}
            items={items}
            doneToday={doneToday}
          />
          <WeekProgram category={category} gender={gender} phase={phase} />
          <PictureCredit />
        </>
      )}
    </div>
  )
}
