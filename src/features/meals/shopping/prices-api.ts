import { z } from 'zod'
import type { Json } from '@/lib/database.types'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'

export type ReceiptItem = {
  name: string
  listName: string | null
  quantity: number
  unit: 'piece' | 'kg'
  total: number
}

const priceList = z.array(
  z.object({
    title: z.string(),
    unit: z.enum(['piece', 'kg']),
    price: z.number(),
    total: z.number(),
    bought_on: z.string(),
  }),
)

export type ItemPrice = z.infer<typeof priceList>[number]

export async function fetchItemPrices(): Promise<ItemPrice[]> {
  return priceList.parse(await unwrap(supabase.rpc('latest_item_prices')))
}

export async function rememberPrices(
  entryId: string,
  items: ReceiptItem[],
): Promise<void> {
  if (items.length === 0) return
  await unwrap(
    supabase.rpc('record_receipt_items', {
      p_entry_id: entryId,
      p_items: items as unknown as Json,
    }),
  )
}
