export const EMAIL_DOMAIN = '@deera.id'

export function usernameToEmail(username: string): string {
  return `${username.trim().toLowerCase()}${EMAIL_DOMAIN}`
}

export function emailToUsername(email?: string | null): string | null {
  if (!email) return null
  return email.split('@')[0]?.toLowerCase() ?? null
}
