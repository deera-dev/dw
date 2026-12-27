import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { supabase } from '@/lib/supabase'
import { arrangePeople } from './people'
import { queryKeys } from './query-keys'
import { useSessionStore } from './session/session-store'

async function fetchProfiles() {
  const { data, error } = await supabase.from('profiles').select('*')
  if (error) throw error
  return data
}

export function usePeople() {
  const user = useSessionStore((state) => state.session?.user)
  const { data: profiles } = useQuery({
    queryKey: queryKeys.profiles,
    queryFn: fetchProfiles,
  })
  return useMemo(
    () => arrangePeople(profiles ?? [], user?.id, user?.email),
    [profiles, user?.id, user?.email],
  )
}
