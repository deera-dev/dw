import { useQuery } from '@tanstack/react-query'
import type { TablesUpdate } from '@/lib/database.types'
import type { Person } from '@/shared/people'
import { queryKeys } from '@/shared/query-keys'
import { useSave } from '@/shared/use-save'
import {
  fetchPregnancy,
  fetchRecentPressures,
  fetchRecentWeights,
  fetchSmoking,
  fetchTodayWater,
  insertCigarette,
  insertPressure,
  insertWater,
  insertWeight,
  type LogTable,
  removeLog,
  updateHeight,
  updatePressure,
  updateWeight,
} from './api'
import { weekBefore } from './trends'

const KEY_OF_TABLE = {
  weight_logs: queryKeys.weights,
  blood_pressure_logs: queryKeys.pressures,
  water_logs: queryKeys.waterToday,
  smoking_logs: queryKeys.smoking,
  exercise_logs: queryKeys.exercises,
}

export function useTodayWater() {
  return useQuery({ queryKey: queryKeys.waterToday, queryFn: fetchTodayWater })
}

export function useRecentWeights() {
  return useQuery({ queryKey: queryKeys.weights, queryFn: fetchRecentWeights })
}

export function useRecentPressures() {
  return useQuery({ queryKey: queryKeys.pressures, queryFn: fetchRecentPressures })
}

export function useWeekOfSmoking() {
  return useQuery({
    queryKey: queryKeys.smoking,
    queryFn: () => fetchSmoking(weekBefore(new Date())),
  })
}

export function useAddWaterGlass() {
  return useSave(insertWater, [queryKeys.waterToday])
}

export function useAddCigarette() {
  return useSave(insertCigarette, [queryKeys.smoking])
}

export function useAddWeight() {
  return useSave(insertWeight, [queryKeys.weights])
}

export function useUpdateWeight() {
  return useSave(
    ({ id, patch }: { id: string; patch: TablesUpdate<'weight_logs'> }) =>
      updateWeight(id, patch),
    [queryKeys.weights],
  )
}

export function useUpdateHeight(userId: string) {
  return useSave(
    (heightCm: number) => updateHeight(userId, heightCm),
    [queryKeys.profiles],
  )
}

export function useAddPressure() {
  return useSave(insertPressure, [queryKeys.pressures])
}

export function useUpdatePressure() {
  return useSave(
    ({ id, patch }: { id: string; patch: TablesUpdate<'blood_pressure_logs'> }) =>
      updatePressure(id, patch),
    [queryKeys.pressures],
  )
}

export function useRemoveLog(table: LogTable) {
  return useSave((id: string) => removeLog(table, id), [KEY_OF_TABLE[table]])
}

export function usePregnancy() {
  return useQuery({ queryKey: queryKeys.pregnancyProfile, queryFn: fetchPregnancy })
}

export function useMayBePregnant(): (person: Person) => boolean {
  const { data } = usePregnancy()
  const isTracked = Boolean(data?.is_enabled) && data?.tracking_mode === 'hamil'
  return (person) => isTracked && person.profile.gender !== 'pria'
}
