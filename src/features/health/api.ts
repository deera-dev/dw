import { supabase } from '@/lib/supabase'

export async function fetchTodayWater() {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const { data, error } = await supabase
    .from('water_logs')
    .select('*')
    .gte('recorded_at', start.toISOString())
    .order('recorded_at', { ascending: false })
  if (error) throw error
  return data
}

export async function insertWaterGlass(userId: string) {
  const { error } = await supabase
    .from('water_logs')
    .insert({ created_by: userId, amount_glasses: 1 })
  if (error) throw error
}

export async function fetchRecentWeights() {
  const { data, error } = await supabase
    .from('weight_logs')
    .select('*')
    .order('recorded_at', { ascending: false })
    .limit(40)
  if (error) throw error
  return data
}
