import type { TablesInsert, TablesUpdate } from '@/lib/database.types'
import { unwrapAll } from '@/lib/request'
import { supabase } from '@/lib/supabase'

export async function fetchTransactions(limit = 50) {
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .order('transaction_date', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw error
  return data
}

export function fetchAllTransactions() {
  return unwrapAll((from, to) =>
    supabase
      .from('transactions')
      .select('*')
      .order('transaction_date', { ascending: false })
      .order('id')
      .range(from, to),
  )
}

export async function fetchAccounts() {
  const { data, error } = await supabase
    .from('accounts')
    .select('*')
    .order('created_at', { ascending: true })
  if (error) throw error
  return data
}

export async function insertAccount(input: TablesInsert<'accounts'>) {
  const { data, error } = await supabase.from('accounts').insert(input).select().single()
  if (error) throw error
  return data
}

export async function updateAccount(id: string, patch: TablesUpdate<'accounts'>) {
  const { data, error } = await supabase
    .from('accounts')
    .update(patch)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function removeAccount(id: string) {
  const { error } = await supabase.from('accounts').delete().eq('id', id)
  if (error) throw error
}

export async function countTransactionsForAccount(accountId: string) {
  const { count, error } = await supabase
    .from('transactions')
    .select('id', { count: 'exact', head: true })
    .eq('account_id', accountId)
  if (error) throw error
  return count ?? 0
}

export async function fetchMonthlySummary() {
  const { data, error } = await supabase
    .from('v_monthly_summary')
    .select('*')
    .order('month', { ascending: false })
  if (error) throw error
  return data
}

export async function insertTransaction(input: TablesInsert<'transactions'>) {
  const { data, error } = await supabase
    .from('transactions')
    .insert(input)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function removeTransaction(id: string) {
  const { error } = await supabase.from('transactions').delete().eq('id', id)
  if (error) throw error
}

export async function updateTransaction(id: string, patch: TablesUpdate<'transactions'>) {
  const { data, error } = await supabase
    .from('transactions')
    .update(patch)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function fetchCurrentBalance() {
  const { data, error } = await supabase.from('v_current_balance').select('*').single()
  if (error) throw error
  return data
}

export async function fetchCurrentMonthExpense() {
  const { data, error } = await supabase
    .from('v_current_month_expense')
    .select('*')
    .single()
  if (error) throw error
  return data
}
