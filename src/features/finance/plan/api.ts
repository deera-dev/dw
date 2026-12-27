import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'
import { toDateKey } from '@/shared/local-date'
import { type Leftover, type PocketKind, readPlan } from './plan'

const today = () => toDateKey(new Date())
const firstDay = (month: string) => `${month}-01`

export type PocketValues = {
  id: string | null
  name: string
  kind: PocketKind
  ownerId: string | null
  leftover: Leftover
  dueDay: number | null
  targetAmount: number | null
  categories: string[]
}

export async function fetchPlan(month: string | undefined) {
  const answer = await unwrap(
    supabase.rpc('money_plan', {
      p_today: today(),
      ...(month && { p_month: firstDay(month) }),
    }),
  )
  return readPlan(answer)
}

export function savePlanStart(values: { startDay: number; moneyNow: number }) {
  return unwrap(
    supabase.rpc('save_budget_settings', {
      p_month_start_day: values.startDay,
      p_money_now: values.moneyNow,
      p_today: today(),
    }),
  )
}

export function savePocket(values: PocketValues) {
  return unwrap(
    supabase.rpc('save_pocket', {
      p_id: values.id,
      p_name: values.name,
      p_kind: values.kind,
      p_owner_id: values.ownerId,
      p_leftover: values.leftover,
      p_due_day: values.dueDay,
      p_target_amount: values.targetAmount,
      p_categories: values.categories,
    }),
  )
}

export function removePocket(id: string) {
  return unwrap(supabase.from('pockets').delete().eq('id', id))
}

export function assignCategory(values: { category: string; pocketId: string }) {
  return unwrap(
    supabase.rpc('assign_category', {
      p_category: values.category,
      p_pocket_id: values.pocketId,
    }),
  )
}

export function saveAllocations(values: {
  month: string
  amounts: Record<string, number>
}) {
  return unwrap(
    supabase.rpc('save_allocations', {
      p_month: firstDay(values.month),
      p_amounts: values.amounts,
    }),
  )
}

export function moveMoney(values: {
  month: string
  from: string | null
  to: string
  amount: number
}) {
  return unwrap(
    supabase.rpc('move_between_pockets', {
      p_month: firstDay(values.month),
      p_from: values.from,
      p_to: values.to,
      p_amount: values.amount,
    }),
  )
}
