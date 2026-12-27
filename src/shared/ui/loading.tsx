import { messages } from '@/shared/messages'

export function Loading() {
  return (
    <div role="status" className="flex min-h-dvh items-center justify-center">
      <span className="sr-only">{messages.loading}</span>
      <span
        aria-hidden
        className="size-8 animate-spin rounded-full border-3 border-ink border-r-transparent"
      />
    </div>
  )
}
