import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { queryKeys } from '../../../shared/lib/queryKeys'
import type { TablesInsert, TablesUpdate } from '../../../shared/types/database'
import {
  deactivateReminder,
  fetchAllReminders,
  fetchTodayReminders,
  fetchUpcomingReminders,
  insertReminder,
  updateReminder,
} from '../api'

export function useAllReminders() {
  return useQuery({ queryKey: queryKeys.allReminders, queryFn: fetchAllReminders })
}

export function useUpcomingReminders(days = 7) {
  const { fromISO, toISO } = useMemo(() => {
    const from = new Date()
    from.setHours(0, 0, 0, 0)
    const to = new Date(from)
    to.setDate(to.getDate() + days)
    return { fromISO: from.toISOString(), toISO: to.toISOString() }
  }, [days])

  return useQuery({
    queryKey: queryKeys.upcomingReminders(fromISO, toISO),
    queryFn: () => fetchUpcomingReminders(fromISO, toISO),
  })
}

export function useRemindersInRange(fromISO: string, toISO: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.upcomingReminders(fromISO, toISO),
    queryFn: () => fetchUpcomingReminders(fromISO, toISO),
    enabled,
  })
}

function invalidateReminderQueries(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: queryKeys.allReminders })
  queryClient.invalidateQueries({ queryKey: queryKeys.todayReminders })
}

export function useAddReminder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: TablesInsert<'reminders'>) => insertReminder(input),
    onSuccess: () => invalidateReminderQueries(queryClient),
  })
}

export function useDeactivateReminder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deactivateReminder(id),
    onSuccess: () => invalidateReminderQueries(queryClient),
  })
}

export function useUpdateReminder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (params: { id: string; patch: TablesUpdate<'reminders'> }) =>
      updateReminder(params.id, params.patch),
    onSuccess: () => {
      invalidateReminderQueries(queryClient)
      queryClient.invalidateQueries({
        predicate: (q) => q.queryKey[0] === 'upcomingReminders',
      })
    },
  })
}

export function useTodayReminders() {
  return useQuery({ queryKey: queryKeys.todayReminders, queryFn: fetchTodayReminders })
}
