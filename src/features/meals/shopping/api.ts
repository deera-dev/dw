import type { Tables, TablesUpdate } from '@/lib/database.types'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'
import { addDays, toDateKey, toIso } from '@/shared/local-date'

const DAYS_REMEMBERED = 3

export type ShoppingItem = Tables<'shopping_items'>

export function fetchShoppingItems() {
  const since = toIso(addDays(toDateKey(new Date()), -DAYS_REMEMBERED))
  return unwrap(
    supabase
      .from('shopping_items')
      .select('*')
      .or(`cleared_at.is.null,cleared_at.gte.${since}`)
      .order('created_at', { ascending: true }),
  )
}

export function insertShoppingItems(titles: string[]) {
  return unwrap(
    supabase.from('shopping_items').insert(titles.map((title) => ({ title }))),
  )
}

export function updateShoppingItem(id: string, patch: TablesUpdate<'shopping_items'>) {
  return unwrap(supabase.from('shopping_items').update(patch).eq('id', id))
}

export function deleteShoppingItem(id: string) {
  return unwrap(supabase.from('shopping_items').delete().eq('id', id))
}

export function clearShoppingItems(ids: string[]) {
  return unwrap(
    supabase
      .from('shopping_items')
      .update({ cleared_at: new Date().toISOString() })
      .in('id', ids),
  )
}

export function deleteShoppingItems(ids: string[]) {
  return unwrap(supabase.from('shopping_items').delete().in('id', ids))
}
