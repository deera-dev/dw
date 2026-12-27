import { useEffect, useRef } from 'react'
import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import type { Person } from '@/shared/people'
import { Button } from '@/shared/ui/button'
import { FormMessage } from '@/shared/ui/form-message'
import { useSaved } from '@/shared/ui/saved-notice'
import { useAwakeScreen } from '@/shared/use-awake-screen'
import { MovePictures } from './move-pictures'
import { describeAmount, type ProgramItem } from './program'
import { useAddExercises } from './use-exercise'
import { useSession } from './use-session'

const text = messages.health.session

type SessionPanelProps = {
  person: Person
  items: ProgramItem[]
  onClose: () => void
}

function writeClock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export function SessionPanel({ person, items, onClose }: SessionPanelProps) {
  const addExercises = useAddExercises(person.id)
  const announce = useSaved()
  const panel = useRef<HTMLElement>(null)
  useAwakeScreen()
  const session = useSession(
    items,
    (item) => addExercises.mutateAsync([item]),
    () => {
      announce()
      onClose()
    },
  )
  const { item, index, isResting, isPaused, secondsLeft } = session

  useEffect(() => {
    panel.current?.scrollIntoView({ block: 'start' })
  }, [])

  if (!item) return null
  return (
    <section ref={panel} className="scroll-mt-4 px-gutter pt-7" aria-label={text.start}>
      <div className="overflow-hidden rounded-panel bg-card">
        <MovePictures
          key={item.activity}
          name={item.activity}
          ids={item.pictures}
          isDone={false}
        />
        <div className="flex flex-col gap-3 p-4">
          <div aria-live="polite">
            <p className="text-muted">
              {isResting ? text.rest : text.position(index + 1, items.length)}
            </p>
            <h2 className="font-extrabold text-2xl leading-tight">{item.activity}</h2>
            <p className="text-muted">{describeAmount(item)}</p>
          </div>
          <p role="timer" className="font-extrabold text-panel">
            {writeClock(secondsLeft)}
          </p>
          <FormMessage
            problem={
              addExercises.isError
                ? `${messages.errors.notSaved}. ${describeError(addExercises.error)}`
                : null
            }
          />
          <Button
            busy={session.isBusy}
            onClick={isResting ? session.startNow : session.finish}
          >
            {isResting ? text.startNow : text.done}
          </Button>
          <div className="flex gap-2">
            <button
              type="button"
              className="pill min-h-13 flex-1"
              onClick={() => session.setIsPaused(!isPaused)}
            >
              {isPaused ? text.resume : text.pause}
            </button>
            <button type="button" className="pill min-h-13 flex-1" onClick={session.skip}>
              {text.skip}
            </button>
            <button type="button" className="pill min-h-13 flex-1" onClick={onClose}>
              {text.stop}
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
