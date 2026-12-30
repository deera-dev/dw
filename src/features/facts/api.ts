import type { Tables, TablesInsert, TablesUpdate } from '@/lib/database.types'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'
import type { FactKind } from '@/shared/household-fact'

export type Fact = Omit<Tables<'household_facts'>, 'kind'> & { kind: FactKind }

export async function fetchFacts(): Promise<Fact[]> {
  const rows = await unwrap(supabase.from('household_facts').select('*').order('title'))
  return rows.map((row) => ({ ...row, kind: row.kind as FactKind }))
}

export function insertFact(input: TablesInsert<'household_facts'>) {
  return unwrap(supabase.from('household_facts').insert(input))
}

export function updateFact(id: string, patch: TablesUpdate<'household_facts'>) {
  return unwrap(supabase.from('household_facts').update(patch).eq('id', id))
}

export function deleteFact(id: string) {
  return unwrap(supabase.from('household_facts').delete().eq('id', id))
}
