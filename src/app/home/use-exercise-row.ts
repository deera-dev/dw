import { useExerciseTimes } from '@/features/health/exercise/use-exercise'
import { useProgram } from '@/features/health/exercise/use-program'
import { useMayBePregnant } from '@/features/health/use-health'
import { messages } from '@/shared/messages'
import { usePeople } from '@/shared/use-people'
import { type DayPart, dayPartOf } from './day-part'
import type { DayRowData } from './day-row'

const WITHOUT_HABIT: DayPart = 'afternoon'

export function usualPart(times: string[]): DayPart {
  const moments = times
    .map((time) => new Date(time))
    .sort((a, b) => a.getHours() - b.getHours())
  const middle = moments[Math.floor(moments.length / 2)]
  return middle ? dayPartOf(middle) : WITHOUT_HABIT
}

export function useExerciseRow(part: DayPart): DayRowData[] {
  const me = usePeople().find(({ isMe }) => isMe)
  const { items, doneToday, isReady } = useProgram(me)
  const { data: times } = useExerciseTimes(me?.id ?? '')
  const isPregnant = useMayBePregnant()
  if (!me || !isReady || !times || isPregnant(me) || part !== usualPart(times)) return []
  const left = items.filter(
    (item) => !doneToday.some(({ activity }) => activity === item.activity),
  ).length
  if (left === 0) return []
  return [
    {
      id: 'exercise',
      label: messages.health.tabs.exercise,
      value: messages.home.movesLeft(left),
      link: { to: '/health/exercise' },
    },
  ]
}
