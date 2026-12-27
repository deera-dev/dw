import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../app/queryClient'
import { supabase } from '../lib/supabase'
import type { TablesUpdate } from '../types/database'

function capitalizeName(name: string) {
  if (!name) return name
  return name.charAt(0).toUpperCase() + name.slice(1).toLowerCase()
}

async function fetchProfiles() {
  const { data, error } = await supabase.from('profiles').select('*')
  if (error) throw error
  return data
}

async function updateProfile(userId: string, patch: TablesUpdate<'profiles'>) {
  const { error } = await supabase.from('profiles').update(patch).eq('id', userId)
  if (error) throw error
}

export function useUpdateProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (params: { userId: string; patch: TablesUpdate<'profiles'> }) =>
      updateProfile(params.userId, params.patch),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.profiles }),
  })
}

export function useProfilesMap() {
  const { data = [] } = useQuery({ queryKey: queryKeys.profiles, queryFn: fetchProfiles })
  const map: Record<string, string> = {}
  data.forEach((p) => {
    map[p.id] = capitalizeName(p.name)
  })
  return map
}

export function useProfilesList() {
  const { data = [] } = useQuery({ queryKey: queryKeys.profiles, queryFn: fetchProfiles })
  return data
}
