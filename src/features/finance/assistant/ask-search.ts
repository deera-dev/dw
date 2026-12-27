import { z } from 'zod'
import type { Wish } from './advice'

const askSearch = z.object({
  name: z.string().max(80).optional().catch(undefined),
  price: z.coerce.number().int().positive().optional().catch(undefined),
  category: z.string().optional().catch(undefined),
  purchase: z.uuid().optional().catch(undefined),
})

export type AskSearch = {
  name?: string
  price?: number
  category?: string
  purchase?: string
}

export function readAskSearch(search: Record<string, unknown>): AskSearch {
  const known = Object.entries(askSearch.parse(search)).filter(([, value]) => value)
  return Object.fromEntries(known)
}

export function wishOf({ name, price, category }: AskSearch): Wish | null {
  return name && price && category ? { name, price, category } : null
}
