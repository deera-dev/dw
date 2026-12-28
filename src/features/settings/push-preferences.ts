import { useQuery } from '@tanstack/react-query'
import type { TablesInsert } from '@/lib/database.types'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'
import type { messages } from '@/shared/messages'
import { queryKeys } from '@/shared/query-keys'
import { useUserId } from '@/shared/session/session-store'
import { useSave } from '@/shared/use-save'

export type PushKind = keyof typeof messages.settings.kinds

export const DIRECT_KINDS: PushKind[] = [
  'errands',
  'review',
  'purchases',
  'money',
  'bills',
  'pockets',
  'exercise',
  'water',
]
export const LETTER_KINDS: PushKind[] = ['dates', 'menu', 'shopping', 'shared']

type Preferences = {
  muted: string[]
  quiet_from: string
  quiet_to: string
  hides_amounts: boolean
}

const STANDARD: Preferences = {
  muted: [],
  quiet_from: '22:00',
  quiet_to: '06:00',
  hides_amounts: false,
}

export function usePushPreferences() {
  const userId = useUserId()
  return useQuery({
    queryKey: queryKeys.pushPreferences,
    queryFn: async (): Promise<Preferences> => {
      const saved = await unwrap(
        supabase
          .from('push_preferences')
          .select('muted, quiet_from, quiet_to, hides_amounts')
          .eq('profile_id', userId)
          .maybeSingle(),
      )
      if (!saved) return STANDARD
      const { quiet_from: from, quiet_to: to } = saved
      return { ...saved, quiet_from: from.slice(0, 5), quiet_to: to.slice(0, 5) }
    },
  })
}

export function useSavePushPreferences() {
  const userId = useUserId()
  return useSave(
    (patch: Omit<TablesInsert<'push_preferences'>, 'profile_id'>) =>
      unwrap(supabase.from('push_preferences').upsert({ profile_id: userId, ...patch })),
    [queryKeys.pushPreferences],
  )
}
