import type { PersonKey } from './people'

const EMAIL_DOMAIN = '@deera.id'

export function emailOf(person: PersonKey): string {
  return `${person}${EMAIL_DOMAIN}`
}

export function personFromEmail(email: string | undefined): PersonKey {
  return email?.toLowerCase().startsWith('wulan@') ? 'wulan' : 'denny'
}
