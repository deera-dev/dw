import { z } from 'zod'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'

const orderIdeas = z.object({
  date: z.string(),
  meal: z.enum(['siang', 'malam']),
  isChosen: z.boolean(),
  room: z.number().nullable(),
  ideas: z.array(
    z.object({
      name: z.string(),
      kind: z.enum(['shop', 'dish']),
      price: z.number().nullable(),
      lastOn: z.string().nullable(),
      dishes: z.array(z.string()),
    }),
  ),
})

export type OrderIdea = z.infer<typeof orderIdeas>['ideas'][number]

export async function fetchOrderIdeas() {
  return orderIdeas.parse(await unwrap(supabase.rpc('order_ideas')))
}

export function skipOrderIdea(name: string) {
  return unwrap(supabase.rpc('skip_order_idea', { p_name: name }))
}
