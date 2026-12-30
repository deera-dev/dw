import type { Tables } from '@/lib/database.types'
import { unwrap, unwrapAll } from '@/lib/request'
import { supabase } from '@/lib/supabase'
import type { Rule } from './rules'

export type AutomaticEntry = Pick<
  Tables<'money_entries'>,
  | 'transaction_id'
  | 'transfer_id'
  | 'origin_id'
  | 'is_category_guessed'
  | 'direction'
  | 'is_other_account_guessed'
>

export function fetchAutomaticEntries(): Promise<AutomaticEntry[]> {
  return unwrapAll((from, to) =>
    supabase
      .from('money_entries')
      .select(
        'transaction_id, transfer_id, origin_id, is_category_guessed, direction, is_other_account_guessed',
      )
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

export function fetchKnownParties() {
  return unwrap(supabase.from('known_parties').select('*').order('match_key'))
}

export function fetchShopCategories() {
  return unwrap(
    supabase
      .from('shop_categories')
      .select('match_key, category')
      .eq('status', 'answered')
      .order('match_key'),
  )
}

export function chooseMailAccount(values: { id: string; accountId: string }) {
  return unwrap(
    supabase
      .from('mail_origins')
      .update({ account_id: values.accountId })
      .eq('id', values.id),
  )
}

export function forgetRule({ id, table }: Pick<Rule, 'id' | 'table'>) {
  if (table === 'shop_categories') {
    return unwrap(supabase.rpc('undo_shop_category', { p_match_key: id }))
  }
  return table === 'known_parties'
    ? unwrap(supabase.from(table).delete().eq('match_key', id))
    : unwrap(supabase.from(table).delete().eq('id', id))
}
