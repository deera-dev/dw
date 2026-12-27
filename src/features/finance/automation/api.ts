import type { Tables } from '@/lib/database.types'
import { unwrap, unwrapAll } from '@/lib/request'
import { supabase } from '@/lib/supabase'

export type AutomaticEntry = Pick<
  Tables<'money_entries'>,
  'transaction_id' | 'transfer_id' | 'origin_id' | 'is_category_guessed'
>

export function fetchAutomaticEntries(): Promise<AutomaticEntry[]> {
  return unwrapAll((from, to) =>
    supabase
      .from('money_entries')
      .select('transaction_id, transfer_id, origin_id, is_category_guessed')
      .eq('source', 'email')
      .in('status', ['recorded', 'transfer'])
      .order('id')
      .range(from, to),
  )
}

export function fetchMailOrigins() {
  return unwrap(supabase.from('mail_origins').select('*').order('bank'))
}

export function fetchTransferRules() {
  return unwrap(supabase.from('transfer_rules').select('*').order('match_key'))
}

export function fetchCategoryRules() {
  return unwrap(supabase.from('category_rules').select('*').order('match_key'))
}

export function chooseMailAccount(values: { id: string; accountId: string }) {
  return unwrap(
    supabase
      .from('mail_origins')
      .update({ account_id: values.accountId })
      .eq('id', values.id),
  )
}

export function forgetRule(rule: {
  id: string
  table: 'transfer_rules' | 'category_rules'
}) {
  return unwrap(supabase.from(rule.table).delete().eq('id', rule.id))
}
