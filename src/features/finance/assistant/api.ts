import type { TablesUpdate } from '@/lib/database.types'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'
import { toDateKey } from '@/shared/local-date'
import { readAdvice, type Wish } from './advice'
import { readTodo } from './todo'

const today = () => toDateKey(new Date())

export type Buying = Wish & { id: string; accountId: string; cover: string }

export async function fetchAdvice({ price, category }: Wish) {
  return readAdvice(
    await unwrap(
      supabase.rpc('purchase_advice', {
        p_price: price,
        p_category: category,
        p_today: today(),
      }),
    ),
  )
}

export async function fetchTodo() {
  return readTodo(await unwrap(supabase.rpc('money_todo', { p_today: today() })))
}

export function fetchOpenPurchases() {
  return unwrap(
    supabase
      .from('purchases')
      .select('*')
      .neq('status', 'bought')
      .order('created_at', { ascending: false }),
  )
}

export function waitFor(values: Wish & { readyOn: string; reminderTitle: string }) {
  return unwrap(
    supabase.rpc('wait_for_purchase', {
      p_name: values.name,
      p_price: values.price,
      p_category: values.category,
      p_ready_on: values.readyOn,
      p_reminder_title: values.reminderTitle,
    }),
  )
}

export function askAgreement(wish: Wish) {
  return unwrap(supabase.from('purchases').insert({ ...wish, status: 'asking' }))
}

export function answerPurchase({ id, agreed }: { id: string; agreed: boolean }) {
  return unwrap(supabase.rpc('answer_purchase', { p_id: id, p_agreed: agreed }))
}

export function dropPurchase(id: string) {
  return unwrap(supabase.rpc('drop_purchase', { p_id: id }))
}

export function buy({ accountId, ...purchase }: Buying) {
  return unwrap(
    supabase.rpc('record_purchase', {
      p_purchase: { ...purchase, account_id: accountId },
      p_today: today(),
    }),
  )
}

export function undoPurchase(id: string) {
  return unwrap(supabase.rpc('undo_purchase', { p_id: id }))
}

export function fetchAssistantSettings() {
  return unwrap(supabase.from('assistant_settings').select('*').maybeSingle())
}

export function saveAssistantSettings(patch: TablesUpdate<'assistant_settings'>) {
  return unwrap(supabase.from('assistant_settings').update(patch).eq('id', true))
}
