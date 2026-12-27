import { useAuthStore } from '../auth/authStore'
import { arrangePeople } from '../lib/people'
import { useProfilesList } from './useProfiles'

export function usePeople() {
  const user = useAuthStore((s) => s.session?.user)
  const profiles = useProfilesList()
  const people = arrangePeople(profiles, user?.id, user?.email)
  return { people, me: people.find((person) => person.isMe) }
}
