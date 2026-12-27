import type { Tables, TablesInsert, TablesUpdate } from '@/lib/database.types'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'
import { distanceMeters } from './geo'

export type Location = Tables<'locations'>
export type Place = Tables<'saved_places'>
export type Point = { latitude: number; longitude: number }

const STAY_RADIUS_M = 100

export function fetchLocations() {
  return unwrap(supabase.from('locations').select('*'))
}

function fetchOwnLocation(profileId: string) {
  return unwrap(
    supabase.from('locations').select('*').eq('profile_id', profileId).maybeSingle(),
  )
}

export async function sendLocation(
  profileId: string,
  point: Point & { speed: number | null },
) {
  const previous = await fetchOwnLocation(profileId)
  const now = new Date().toISOString()
  const isSamePlace =
    previous !== null &&
    distanceMeters(
      previous.latitude,
      previous.longitude,
      point.latitude,
      point.longitude,
    ) < STAY_RADIUS_M
  return unwrap(
    supabase.from('locations').upsert({
      profile_id: profileId,
      latitude: point.latitude,
      longitude: point.longitude,
      speed_mps: point.speed,
      is_sharing: true,
      updated_at: now,
      arrived_at: isSamePlace ? previous.arrived_at : now,
    }),
  )
}

export function stopSharing(profileId: string) {
  return unwrap(
    supabase
      .from('locations')
      .update({ is_sharing: false, updated_at: new Date().toISOString() })
      .eq('profile_id', profileId),
  )
}

export function fetchPlaces() {
  return unwrap(
    supabase.from('saved_places').select('*').order('created_at', { ascending: false }),
  )
}

export function insertPlace(input: TablesInsert<'saved_places'>) {
  return unwrap(supabase.from('saved_places').insert(input))
}

export function updatePlace(id: string, patch: TablesUpdate<'saved_places'>) {
  return unwrap(supabase.from('saved_places').update(patch).eq('id', id))
}

export function deletePlace(id: string) {
  return unwrap(supabase.from('saved_places').delete().eq('id', id))
}
