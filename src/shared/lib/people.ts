import type { Tables } from '../types/database'
import { emailToUsername } from './auth'

export type PersonKey = 'denny' | 'wulan'

export type Person = {
  key: PersonKey
  id: string
  name: string
  isMe: boolean
  profile: Tables<'profiles'>
}

const OTHER: Record<PersonKey, PersonKey> = { denny: 'wulan', wulan: 'denny' }

function capitalize(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1).toLowerCase()
}

export function arrangePeople(
  profiles: Tables<'profiles'>[],
  myId: string | undefined,
  myEmail: string | undefined,
): Person[] {
  const myKey: PersonKey = emailToUsername(myEmail) === 'wulan' ? 'wulan' : 'denny'
  return profiles
    .map((profile) => {
      const isMe = profile.id === myId
      return {
        key: isMe ? myKey : OTHER[myKey],
        id: profile.id,
        name: capitalize(profile.name),
        isMe,
        profile,
      }
    })
    .sort((a, b) => a.key.localeCompare(b.key))
}
