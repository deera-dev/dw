import type { Tables, TablesInsert, TablesUpdate } from '@/lib/database.types'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'

export const TRIP_CATEGORY = 'Jalan-Jalan'

export type Plan = Tables<'travel_plans'>

export function fetchPlans() {
  return unwrap(
    supabase
      .from('travel_plans')
      .select('*')
      .order('planned_date', { ascending: true, nullsFirst: false }),
  )
}

export async function insertPlan(
  input: TablesInsert<'travel_plans'>,
  preparations: readonly string[],
) {
  const { id } = await unwrap(
    supabase.from('travel_plans').insert(input).select('id').single(),
  )
  try {
    await insertItems(
      preparations.map((title) => ({
        title,
        created_by: input.created_by,
        travel_plan_id: id,
      })),
    )
  } catch (error) {
    await supabase.from('travel_plans').delete().eq('id', id)
    throw error
  }
}

export function updatePlan(id: string, patch: TablesUpdate<'travel_plans'>) {
  return unwrap(supabase.from('travel_plans').update(patch).eq('id', id))
}

export function deletePlan(id: string) {
  return unwrap(supabase.from('travel_plans').delete().eq('id', id))
}

export function fetchAccountNames() {
  return unwrap(
    supabase.from('accounts').select('id, name').order('created_at', { ascending: true }),
  )
}

export async function fetchTripSpending(since: string) {
  const expenses = await unwrap(
    supabase
      .from('transactions')
      .select('amount')
      .eq('type', 'pengeluaran')
      .eq('category', TRIP_CATEGORY)
      .gte('transaction_date', since),
  )
  return expenses.reduce((sum, { amount }) => sum + amount, 0)
}

export async function finishPlan(
  plan: Plan,
  expense: TablesInsert<'transactions'> | null,
) {
  if (!expense) return updatePlan(plan.id, { status: 'selesai' })
  const { id } = await unwrap(
    supabase.from('transactions').insert(expense).select('id').single(),
  )
  try {
    await updatePlan(plan.id, {
      status: 'selesai',
      budget: expense.amount,
      expense_transaction_id: id,
    })
  } catch (error) {
    await supabase.from('transactions').delete().eq('id', id)
    throw error
  }
}

export async function reopenPlan(plan: Plan, status: 'rencana' | 'batal') {
  const expenseId = plan.expense_transaction_id
  await updatePlan(plan.id, { status, expense_transaction_id: null })
  if (expenseId) {
    await unwrap(supabase.from('transactions').delete().eq('id', expenseId))
  }
}

export function fetchPlaces() {
  return unwrap(
    supabase.from('travel_wishlist').select('*').order('created_at', { ascending: true }),
  )
}

export function insertPlace(input: TablesInsert<'travel_wishlist'>) {
  return unwrap(supabase.from('travel_wishlist').insert(input))
}

export function updatePlace(id: string, patch: TablesUpdate<'travel_wishlist'>) {
  return unwrap(supabase.from('travel_wishlist').update(patch).eq('id', id))
}

export function deletePlace(id: string) {
  return unwrap(supabase.from('travel_wishlist').delete().eq('id', id))
}

export function fetchItems(planId: string) {
  return unwrap(
    supabase
      .from('travel_checklist_items')
      .select('*')
      .eq('travel_plan_id', planId)
      .order('created_at', { ascending: true }),
  )
}

export function insertItems(input: TablesInsert<'travel_checklist_items'>[]) {
  return unwrap(supabase.from('travel_checklist_items').insert(input))
}

export function updateItem(id: string, patch: TablesUpdate<'travel_checklist_items'>) {
  return unwrap(supabase.from('travel_checklist_items').update(patch).eq('id', id))
}

export function deleteItem(id: string) {
  return unwrap(supabase.from('travel_checklist_items').delete().eq('id', id))
}
