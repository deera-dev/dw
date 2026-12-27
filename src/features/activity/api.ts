import { supabase } from '../../shared/lib/supabase'

const PAGE_SIZE = 50

export async function fetchActivityLog(limit = PAGE_SIZE) {
  const { data, error } = await supabase
    .from('activity_log')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw error
  return data
}
