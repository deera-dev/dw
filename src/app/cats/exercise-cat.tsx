import { useProgram } from '@/features/health/exercise/use-program'
import { useMayBePregnant } from '@/features/health/use-health'
import { messages } from '@/shared/messages'
import { usePeople } from '@/shared/use-people'
import { CatSpot } from './cat-spot'

const text = messages.cats.exercise

export function ExerciseCat() {
  const me = usePeople().find(({ isMe }) => isMe)
  const { items, doneToday } = useProgram(me)
  const isPregnant = useMayBePregnant()
  if (!me || items.length === 0 || isPregnant(me)) {
    return <CatSpot who="jejen" subject="health" mood="calm" />
  }
  const isDone = items.every((item) =>
    doneToday.some(({ activity }) => activity === item.activity),
  )
  return isDone ? (
    <CatSpot who="jejen" subject="health" mood="happy" words={text.done} />
  ) : (
    <CatSpot who="jejen" subject="health" mood="playful" words={text.invite} />
  )
}
