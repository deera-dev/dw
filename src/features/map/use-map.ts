import { useQuery } from '@tanstack/react-query'
import type { TablesUpdate } from '@/lib/database.types'
import { queryKeys } from '@/shared/query-keys'
import { useUserId } from '@/shared/session/session-store'
import { useSave } from '@/shared/use-save'
import {
  deletePlace,
  fetchLocations,
  fetchPlaces,
  insertPlace,
  type Point,
  sendLocation,
  stopSharing,
  updatePlace,
} from './api'

const LOCATION_KEYS = [queryKeys.locations]
const PLACE_KEYS = [queryKeys.savedPlaces]

export function useLocations() {
  return useQuery({ queryKey: queryKeys.locations, queryFn: fetchLocations })
}

export function useSendLocation() {
  const userId = useUserId()
  return useSave(
    (point: Point & { speed: number | null }) => sendLocation(userId, point),
    LOCATION_KEYS,
  )
}

export function useStopSharing() {
  const userId = useUserId()
  return useSave(() => stopSharing(userId), LOCATION_KEYS)
}

export function usePlaces() {
  return useQuery({ queryKey: queryKeys.savedPlaces, queryFn: fetchPlaces })
}

export function useAddPlace() {
  return useSave(insertPlace, PLACE_KEYS)
}

export function useUpdatePlace() {
  return useSave(
    ({ id, patch }: { id: string; patch: TablesUpdate<'saved_places'> }) =>
      updatePlace(id, patch),
    PLACE_KEYS,
  )
}

export function useDeletePlace() {
  return useSave(deletePlace, PLACE_KEYS)
}
