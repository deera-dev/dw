import type { PersonKey } from '@/shared/people'

const KEY = 'dw-last-person'

export function readLastPerson(): PersonKey | null {
  try {
    const saved = localStorage.getItem(KEY)
    return saved === 'denny' || saved === 'wulan' ? saved : null
  } catch {
    return null
  }
}

export function saveLastPerson(person: PersonKey) {
  try {
    localStorage.setItem(KEY, person)
  } catch {
    return
  }
}
