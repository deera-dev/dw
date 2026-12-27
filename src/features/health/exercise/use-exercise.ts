import { useQuery } from '@tanstack/react-query'
import { addDays, toDateKey, toIso } from '@/shared/local-date'
import { queryKeys } from '@/shared/query-keys'
import { useSave } from '@/shared/use-save'
import {
  fetchExerciseTimes,
  fetchFirstExerciseTime,
  fetchWeekExercises,
  insertExercises,
} from '../api'
import { estimateMinutes, type ProgramItem } from './program'

const STREAK_DAYS = 60

export function useWeekExercises() {
  return useQuery({
    queryKey: [...queryKeys.exercises, 'week'],
    queryFn: fetchWeekExercises,
  })
}

export function useFirstExerciseTime(userId: string) {
  return useQuery({
    queryKey: [...queryKeys.exercises, 'first', userId],
    queryFn: () => fetchFirstExerciseTime(userId),
  })
}

export function useExerciseTimes(userId: string) {
  const since = toIso(addDays(toDateKey(new Date()), -STREAK_DAYS))
  return useQuery({
    queryKey: [...queryKeys.exercises, 'times', userId, since],
    queryFn: () => fetchExerciseTimes(userId, since),
  })
}

export function useAddExercises(userId: string) {
  return useSave(
    (items: ProgramItem[]) =>
      insertExercises(
        items.map((item) => ({
          created_by: userId,
          activity: item.activity,
          duration_minutes: estimateMinutes(item),
        })),
      ),
    [queryKeys.exercises],
  )
}
