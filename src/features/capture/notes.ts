import { useQuery } from '@tanstack/react-query'
import type { Tables } from '@/lib/database.types'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'
import { queryKeys } from '@/shared/query-keys'
import { useSave } from '@/shared/use-save'

export type Note = Tables<'notes'>

const NOTE_KEYS = [queryKeys.notes]

export function fetchOpenNotes() {
  return unwrap(
    supabase
      .from('notes')
      .select('*')
      .is('placed_at', null)
      .order('created_at', { ascending: false }),
  )
}

export function markPlaced(ids: string[], placedAt: string | null) {
  return unwrap(supabase.from('notes').update({ placed_at: placedAt }).in('id', ids))
}

export function useOpenNotes() {
  return useQuery({ queryKey: queryKeys.notes, queryFn: fetchOpenNotes })
}

export function useUpdateNote() {
  return useSave(
    ({ id, body }: Pick<Note, 'id' | 'body'>) =>
      unwrap(supabase.from('notes').update({ body }).eq('id', id)),
    NOTE_KEYS,
  )
}

export function useDeleteNote() {
  return useSave(
    (id: string) => unwrap(supabase.from('notes').delete().eq('id', id)),
    NOTE_KEYS,
  )
}
