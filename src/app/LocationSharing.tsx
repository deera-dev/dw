import { useLocationWatcher } from '../features/map/hooks/useLocationWatcher'
import { useAllLocations } from '../features/map/hooks/useMap'
import { useAuthStore } from '../shared/auth/authStore'

export default function LocationSharing() {
  const userId = useAuthStore((s) => s.session?.user.id)
  const { data: locations = [] } = useAllLocations()
  const mine = locations.find((location) => location.profile_id === userId)
  useLocationWatcher(userId, mine?.is_sharing ?? false)
  return null
}
