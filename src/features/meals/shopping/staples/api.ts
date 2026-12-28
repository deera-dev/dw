import { z } from 'zod'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'

const overview = z.object({
  staples: z.array(
    z.object({
      title: z.string(),
      lastBought: z.string().nullable(),
      lastsDays: z.number().nullable(),
      isOnList: z.boolean(),
    }),
  ),
  ask: z.string().nullable(),
})

export type Staple = z.infer<typeof overview>['staples'][number]
export type StapleAnswer = { title: string; sign: 'out' | 'bought' | 'still' }

export async function fetchStaples() {
  return overview.parse(await unwrap(supabase.rpc('staples_overview')))
}

export function answerStaple({ title, sign }: StapleAnswer) {
  return unwrap(supabase.rpc('answer_staple', { p_title: title, p_sign: sign }))
}

export function trackStaple({ title, isTracked }: { title: string; isTracked: boolean }) {
  return unwrap(supabase.rpc('track_staple', { p_title: title, p_is_tracked: isTracked }))
}
