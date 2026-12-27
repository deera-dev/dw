import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { queryKeys } from '@/shared/query-keys'

async function fetchTodayMeals() {
  const { data, error } = await supabase.from('v_today_meals').select('*')
  if (error) throw error
  return data
}

export function useTodayMeals() {
  return useQuery({ queryKey: queryKeys.todayMeals, queryFn: fetchTodayMeals })
}
