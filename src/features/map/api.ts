import { distanceMeters } from '../../shared/lib/geo'
import { supabase } from '../../shared/lib/supabase'
import type { TablesInsert, TablesUpdate } from '../../shared/types/database'

export async function fetchAllLocations() {
  const { data, error } = await supabase.from('locations').select('*')
  if (error) throw error
  return data
}

const STAY_RADIUS_M = 100

export async function upsertLocation(
  profileId: string,
  latitude: number,
  longitude: number,
  speedMps: number | null,
) {
  const { data: existing, error: fetchError } = await supabase
    .from('locations')
    .select('latitude, longitude, arrived_at')
    .eq('profile_id', profileId)
    .maybeSingle()
  if (fetchError) throw fetchError

  const now = new Date().toISOString()
  const stillHere =
    existing &&
    distanceMeters(existing.latitude, existing.longitude, latitude, longitude) <
      STAY_RADIUS_M

  const { error } = await supabase.from('locations').upsert({
    profile_id: profileId,
    latitude,
    longitude,
    speed_mps: speedMps,
    is_sharing: true,
    updated_at: now,
    arrived_at: stillHere ? existing.arrived_at : now,
  })
  if (error) throw error
}

export async function setLocationSharing(profileId: string, isSharing: boolean) {
  const { data: existing, error: checkError } = await supabase
    .from('locations')
    .select('profile_id')
    .eq('profile_id', profileId)
    .maybeSingle()
  if (checkError) throw checkError

  if (existing) {
    const { error } = await supabase
      .from('locations')
      .update({ is_sharing: isSharing, updated_at: new Date().toISOString() })
      .eq('profile_id', profileId)
    if (error) throw error
  } else {
    const { error } = await supabase
      .from('locations')
      .insert({ profile_id: profileId, latitude: 0, longitude: 0, is_sharing: isSharing })
    if (error) throw error
  }
}

export async function fetchSavedPlaces() {
  const { data, error } = await supabase
    .from('saved_places')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function insertSavedPlace(place: TablesInsert<'saved_places'>) {
  const { data, error } = await supabase
    .from('saved_places')
    .insert(place)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateSavedPlace(id: string, patch: TablesUpdate<'saved_places'>) {
  const { error } = await supabase.from('saved_places').update(patch).eq('id', id)
  if (error) throw error
}

export async function deleteSavedPlace(id: string) {
  const { error } = await supabase.from('saved_places').delete().eq('id', id)
  if (error) throw error
}
