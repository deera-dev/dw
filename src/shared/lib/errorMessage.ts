export function errorMessage(error: unknown, fallback?: string): string {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const { message } = error
    if (typeof message === 'string') return message
  }
  return fallback ?? String(error)
}
