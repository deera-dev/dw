import { messages } from '../messages'

const OFFLINE = /network request failed|failed to fetch|network error|timed? ?out/i
const SESSION_EXPIRED_CODES = ['PGRST301', 'PGRST303', 'bad_jwt', 'session_not_found']

function readText(error: unknown, key: 'message' | 'code' | 'name'): string {
  if (typeof error !== 'object' || error === null) return ''
  const value = (error as Record<string, unknown>)[key]
  return typeof value === 'string' ? value : ''
}

function isOffline(error: unknown): boolean {
  return (
    OFFLINE.test(readText(error, 'message')) ||
    readText(error, 'name') === 'AuthRetryableFetchError'
  )
}

export function describeError(error: unknown): string {
  if (isOffline(error)) return messages.errors.offline
  if (SESSION_EXPIRED_CODES.includes(readText(error, 'code'))) {
    return messages.errors.sessionExpired
  }
  return messages.errors.tryAgain
}

export function describeLoginError(error: unknown): string {
  if (isOffline(error)) return messages.errors.offline
  if (readText(error, 'code') === 'invalid_credentials') return messages.login.wrongLogin
  return messages.login.unavailable
}
