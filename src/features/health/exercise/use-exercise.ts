import { useQuery } from '@tanstack/react-query'
import { addDays, toDateKey, toIso } from '@/shared/local-date'
import { queryKeys } from '@/shared/query-keys'
import { useSave } from '@/shared/use-save'
import {
  fetchExerciseTimes,
  fetchFirstExerciseTime,
  fetchWeekExercises,
  insertExercise,
} from '../api'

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

export function useAddExercise() {
  return useSave(insertExercise, [queryKeys.exercises])
}
