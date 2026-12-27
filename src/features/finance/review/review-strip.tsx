import { Link } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { useOpenEntries } from './use-review'

export function ReviewStrip() {
  const { data: entries = [] } = useOpenEntries()
  if (entries.length === 0) return null
  return (
    <Link
      to="/money/review"
      className="flex min-h-13 items-center justify-between gap-3 bg-raised px-gutter font-bold -outline-offset-3"
    >
      <span>{messages.review.waiting(entries.length)}</span>{' '}
      <span>{messages.review.look}</span>
    </Link>
  )
}
