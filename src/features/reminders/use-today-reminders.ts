import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { queryKeys } from '@/shared/query-keys'

async function fetchTodayReminders() {
  const { data, error } = await supabase.rpc('f_today_reminders')
  if (error) throw error
  return data
}

export function useTodayReminders() {
  return useQuery({ queryKey: queryKeys.todayReminders, queryFn: fetchTodayReminders })
}
