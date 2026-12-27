import { useQuery } from '@tanstack/react-query'
import type { TablesUpdate } from '@/lib/database.types'
import { queryKeys } from '@/shared/query-keys'
import { useSave } from '@/shared/use-save'
import {
  fetchOccurrences,
  fetchReminders,
  fetchTodayReminders,
  insertReminder,
  updateReminder,
} from './api'

const KEYS = [queryKeys.reminders, queryKeys.occurrences, queryKeys.todayReminders]

export function useReminders() {
  return useQuery({ queryKey: queryKeys.reminders, queryFn: fetchReminders })
}

export function useOccurrences(from: string, to: string) {
  return useQuery({
    queryKey: [...queryKeys.occurrences, from, to],
    queryFn: () => fetchOccurrences(from, to),
  })
}

export function useTodayReminders() {
  return useQuery({ queryKey: queryKeys.todayReminders, queryFn: fetchTodayReminders })
}

export function useAddReminder() {
  return useSave(insertReminder, KEYS)
}

export function useUpdateReminder() {
  return useSave(
    ({ id, patch }: { id: string; patch: TablesUpdate<'reminders'> }) =>
      updateReminder(id, patch),
    KEYS,
  )
}

export function useRemoveReminder() {
  return useSave((id: string) => updateReminder(id, { is_active: false }), KEYS)
}
