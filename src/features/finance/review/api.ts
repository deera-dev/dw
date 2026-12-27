import type { Json, Tables } from '@/lib/database.types'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'

export type MoneyEntry = Tables<'money_entries'>

export type EntryAnswer =
  | {
      id: string
      action: 'save'
      category: string
      accountId: string | null
      remember: boolean
    }
  | { id: string; action: 'same' | 'separate' }

export type TransferAnswer = {
  id: string
  accountId: string | null
  otherAccountId: string
  remember: boolean
}

export function fetchOpenEntries() {
  return unwrap(
    supabase
      .from('money_entries')
      .select('*')
      .eq('status', 'needs_review')
      .order('occurred_at', { ascending: false }),
  )
}

export function reviewEntry(answer: EntryAnswer): Promise<Json> {
  const details =
    answer.action === 'save'
      ? {
          p_category: answer.category,
          p_remember: answer.remember,
          ...(answer.accountId && { p_account_id: answer.accountId }),
        }
      : {}
  return unwrap(
    supabase.rpc('review_money_entry', {
      p_entry_id: answer.id,
      p_action: answer.action,
      ...details,
    }),
  )
}

export function reviewAsTransfer(answer: TransferAnswer): Promise<Json> {
  return unwrap(
    supabase.rpc('review_as_transfer', {
      p_entry_id: answer.id,
      p_account_id: answer.accountId,
      p_other_account_id: answer.otherAccountId,
      p_remember: answer.remember,
    }),
  )
}
