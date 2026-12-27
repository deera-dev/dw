import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'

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
