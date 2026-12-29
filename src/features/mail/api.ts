import type { Tables } from '@/lib/database.types'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'

export type MailItem = Tables<'mail_items'>

export type Answer = Pick<MailItem, 'id' | 'status'> &
  Partial<Pick<MailItem, 'day' | 'starts_at'>>

const MOST_ITEMS = 200

export function fetchMailItems(): Promise<MailItem[]> {
  return unwrap(
    supabase
      .from('mail_items')
      .select('*')
      .order('told_at', { ascending: false })
      .limit(MOST_ITEMS),
  )
}

export function answerMailItem({ id, ...values }: Answer) {
  return unwrap(supabase.from('mail_items').update(values).eq('id', id))
}
