import type { Tables, TablesInsert, TablesUpdate } from '@/lib/database.types'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'
import { addDays, toDateKey, toIso } from '@/shared/local-date'

const DAYS_REMEMBERED = 7

export type Errand = Tables<'errands'>

export function fetchErrands() {
  const since = toIso(addDays(toDateKey(new Date()), -DAYS_REMEMBERED))
  return unwrap(
    supabase
      .from('errands')
      .select('*')
      .or(`done_at.is.null,done_at.gte.${since}`)
      .order('created_at', { ascending: true }),
  )
}

export function insertErrand(input: TablesInsert<'errands'>) {
  return unwrap(supabase.from('errands').insert(input))
}

export function updateErrand(id: string, patch: TablesUpdate<'errands'>) {
  return unwrap(supabase.from('errands').update(patch).eq('id', id))
}

export function deleteErrand(id: string) {
  return unwrap(supabase.from('errands').delete().eq('id', id))
}
