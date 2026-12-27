import type { TablesUpdate } from '@/lib/database.types'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'
import { queryKeys } from '@/shared/query-keys'
import { useUserId } from '@/shared/session/session-store'
import { useSave } from '@/shared/use-save'

export function useUpdateProfile() {
  const userId = useUserId()
  return useSave(
    (patch: TablesUpdate<'profiles'>) =>
      unwrap(supabase.from('profiles').update(patch).eq('id', userId)),
    [queryKeys.profiles],
  )
}
