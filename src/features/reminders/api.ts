import type { TablesInsert, TablesUpdate } from '@/lib/database.types'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'

export function fetchReminders() {
  return unwrap(
    supabase
      .from('reminders')
      .select('*')
      .eq('is_active', true)
      .order('start_at', { ascending: true }),
  )
}

export function fetchOccurrences(from: string, to: string) {
  return unwrap(supabase.rpc('f_upcoming_reminders', { p_from: from, p_to: to }))
}

export function fetchTodayReminders() {
  return unwrap(supabase.rpc('f_today_reminders'))
}

type NewReminder = TablesInsert<'reminders'>

export function insertReminder(input: NewReminder | NewReminder[]) {
  return unwrap(
    Array.isArray(input)
      ? supabase.from('reminders').insert(input)
      : supabase.from('reminders').insert(input),
  )
}

export function updateReminder(id: string, patch: TablesUpdate<'reminders'>) {
  return unwrap(supabase.from('reminders').update(patch).eq('id', id))
}
