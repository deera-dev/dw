import type { Ionicons } from '@expo/vector-icons'

export type PlaceCategory =
  'resto_cafe' | 'tempat_date' | 'wishlist_liburan' | 'rumah' | 'lainnya'

export const PLACE_CATEGORIES: {
  value: PlaceCategory
  label: string
  icon: keyof typeof Ionicons.glyphMap
}[] = [
  { value: 'rumah', label: 'Rumah', icon: 'home' },
  { value: 'resto_cafe', label: 'Resto & Cafe', icon: 'restaurant' },
  { value: 'tempat_date', label: 'Tempat Date', icon: 'heart' },
  { value: 'wishlist_liburan', label: 'Wishlist Liburan', icon: 'airplane' },
  { value: 'lainnya', label: 'Lainnya', icon: 'location' },
]

export const DRIVING_SPEED_THRESHOLD_MPS = 8

export const HOME_RADIUS_M = 150

export const OVERNIGHT_MIN_HOURS = 5

export function categoryLabel(value: string) {
  return PLACE_CATEGORIES.find((c) => c.value === value)?.label ?? 'Lainnya'
}

export function categoryIcon(value: string): keyof typeof Ionicons.glyphMap {
  return PLACE_CATEGORIES.find((c) => c.value === value)?.icon ?? 'location'
}
