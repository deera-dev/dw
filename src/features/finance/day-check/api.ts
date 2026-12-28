import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'

export function fetchDayCheck(day: string) {
  return unwrap(
    supabase.from('money_day_checks').select('day').eq('day', day).maybeSingle(),
  )
}

export function saveDayCheck(day: string) {
  return unwrap(
    supabase
      .from('money_day_checks')
      .upsert({ day }, { onConflict: 'day', ignoreDuplicates: true }),
  )
}
