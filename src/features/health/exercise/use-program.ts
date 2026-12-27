import { toDateKey, weekdayColumn } from '@/shared/local-date'
import type { Person } from '@/shared/people'
import { calculateBmi, categorizeBmi } from '../bmi'
import { useRecentWeights } from '../use-health'
import type { Gender } from './moves'
import { currentPhase, weeklyProgram } from './program'
import { useFirstExerciseTime, useWeekExercises } from './use-exercise'

function readGender(gender: string | null | undefined): Gender | null {
  return gender === 'pria' || gender === 'wanita' ? gender : null
}

export function useProgram(person: Person | undefined) {
  const { data: weights, isSuccess } = useRecentWeights()
  const { data: weekLogs, isError } = useWeekExercises()
  const { data: firstTime = null } = useFirstExerciseTime(person?.id ?? '')
  const now = new Date()
  const today = toDateKey(now)
  const weight = weights?.find((log) => log.created_by === person?.id)?.weight_kg
  const heightCm = person?.profile.height_cm
  const category =
    weight && heightCm ? categorizeBmi(calculateBmi(weight, heightCm)) : null
  const gender = readGender(person?.profile.gender)
  const phase = currentPhase(firstTime, now)
  const items = weeklyProgram(category, gender, phase)[weekdayColumn(today) - 1] ?? []
  const doneToday = (weekLogs ?? []).filter(
    (log) =>
      log.created_by === person?.id && toDateKey(new Date(log.recorded_at)) === today,
  )
  return {
    category,
    gender,
    phase,
    items,
    doneToday,
    weekLogs: weekLogs ?? [],
    isReady: isSuccess && weekLogs !== undefined,
    isError,
  }
}
