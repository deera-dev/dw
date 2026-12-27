import type { TablesInsert, TablesUpdate } from '@/lib/database.types'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'

export function insertPregnancy(input: TablesInsert<'pregnancy_profile'>) {
  return unwrap(supabase.from('pregnancy_profile').insert(input))
}

export function updatePregnancy(id: string, patch: TablesUpdate<'pregnancy_profile'>) {
  return unwrap(
    supabase
      .from('pregnancy_profile')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', id),
  )
}

export function fetchItems() {
  return unwrap(
    supabase
      .from('pregnancy_checklist_items')
      .select('*')
      .order('created_at', { ascending: true }),
  )
}

export function insertItems(input: TablesInsert<'pregnancy_checklist_items'>[]) {
  return unwrap(supabase.from('pregnancy_checklist_items').insert(input))
}

export function updateItem(id: string, patch: TablesUpdate<'pregnancy_checklist_items'>) {
  return unwrap(supabase.from('pregnancy_checklist_items').update(patch).eq('id', id))
}

export function deleteItem(id: string) {
  return unwrap(supabase.from('pregnancy_checklist_items').delete().eq('id', id))
}

export function fetchContacts() {
  return unwrap(
    supabase
      .from('pregnancy_emergency_contacts')
      .select('*')
      .order('created_at', { ascending: true }),
  )
}

export function insertContact(input: TablesInsert<'pregnancy_emergency_contacts'>) {
  return unwrap(supabase.from('pregnancy_emergency_contacts').insert(input))
}

export function updateContact(
  id: string,
  patch: TablesUpdate<'pregnancy_emergency_contacts'>,
) {
  return unwrap(supabase.from('pregnancy_emergency_contacts').update(patch).eq('id', id))
}

export function deleteContact(id: string) {
  return unwrap(supabase.from('pregnancy_emergency_contacts').delete().eq('id', id))
}
