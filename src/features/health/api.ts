import type { TablesInsert, TablesUpdate } from '@/lib/database.types'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'
import { startOfWeek, toDateKey, toIso } from '@/shared/local-date'

export type LogTable =
  'weight_logs' | 'blood_pressure_logs' | 'water_logs' | 'smoking_logs' | 'exercise_logs'

const RECENT_LOGS = 60

export function fetchTodayWater() {
  return unwrap(
    supabase
      .from('water_logs')
      .select('*')
      .gte('recorded_at', toIso(toDateKey(new Date())))
      .order('recorded_at', { ascending: false }),
  )
}

export function fetchRecentWeights() {
  return unwrap(
    supabase
      .from('weight_logs')
      .select('*')
      .order('recorded_at', { ascending: false })
      .limit(RECENT_LOGS),
  )
}

export function fetchRecentPressures() {
  return unwrap(
    supabase
      .from('blood_pressure_logs')
      .select('*')
      .order('recorded_at', { ascending: false })
      .limit(RECENT_LOGS),
  )
}

export function fetchSmoking(since: Date) {
  return unwrap(
    supabase
      .from('smoking_logs')
      .select('*')
      .gte('recorded_at', since.toISOString())
      .order('recorded_at', { ascending: false }),
  )
}

export function insertWater(userId: string) {
  return unwrap(
    supabase.from('water_logs').insert({ created_by: userId, amount_glasses: 1 }),
  )
}

export function insertCigarette(userId: string) {
  return unwrap(
    supabase.from('smoking_logs').insert({ created_by: userId, cigarette_count: 1 }),
  )
}

export function insertWeight(input: TablesInsert<'weight_logs'>) {
  return unwrap(supabase.from('weight_logs').insert(input))
}

export function updateWeight(id: string, patch: TablesUpdate<'weight_logs'>) {
  return unwrap(supabase.from('weight_logs').update(patch).eq('id', id))
}

export function updateHeight(userId: string, heightCm: number) {
  return unwrap(
    supabase.from('profiles').update({ height_cm: heightCm }).eq('id', userId),
  )
}

export function insertPressure(input: TablesInsert<'blood_pressure_logs'>) {
  return unwrap(supabase.from('blood_pressure_logs').insert(input))
}

export function updatePressure(id: string, patch: TablesUpdate<'blood_pressure_logs'>) {
  return unwrap(supabase.from('blood_pressure_logs').update(patch).eq('id', id))
}

export function removeLog(table: LogTable, id: string) {
  return unwrap(supabase.from(table).delete().eq('id', id))
}

export function fetchWeekExercises() {
  return unwrap(
    supabase
      .from('exercise_logs')
      .select('*')
      .gte('recorded_at', toIso(startOfWeek(toDateKey(new Date()))))
      .order('recorded_at', { ascending: false }),
  )
}

export async function fetchFirstExerciseTime(userId: string) {
  const first = await unwrap(
    supabase
      .from('exercise_logs')
      .select('recorded_at')
      .eq('created_by', userId)
      .order('recorded_at', { ascending: true })
      .limit(1),
  )
  return first[0]?.recorded_at ?? null
}

export async function fetchExerciseTimes(userId: string, since: string) {
  const logs = await unwrap(
    supabase
      .from('exercise_logs')
      .select('recorded_at')
      .eq('created_by', userId)
      .gte('recorded_at', since)
      .order('recorded_at', { ascending: false }),
  )
  return logs.map((log) => log.recorded_at)
}

export function insertExercises(input: TablesInsert<'exercise_logs'>[]) {
  return unwrap(supabase.from('exercise_logs').insert(input))
}

export function fetchPregnancy() {
  return unwrap(
    supabase
      .from('pregnancy_profile')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  )
}
