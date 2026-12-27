import type { TablesInsert, TablesUpdate } from '@/lib/database.types'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'

export function insertTransfer(input: TablesInsert<'account_transfers'>) {
  return unwrap(supabase.from('account_transfers').insert(input))
}

export function updateTransfer(values: {
  id: string
  patch: TablesUpdate<'account_transfers'>
}) {
  return unwrap(
    supabase.from('account_transfers').update(values.patch).eq('id', values.id),
  )
}

export function removeTransfer(id: string) {
  return unwrap(supabase.from('account_transfers').delete().eq('id', id))
}
