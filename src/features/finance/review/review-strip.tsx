import { Link } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { useOpenEntries } from './use-review'

export function ReviewStrip() {
  const { data: entries = [] } = useOpenEntries()
  if (entries.length === 0) return null
  return (
    <Link
      to="/money/review"
      className="press mx-gutter mt-2 flex min-h-14 items-center justify-between gap-3 rounded-full bg-raised px-5 py-2 font-bold"
    >
      <span>{messages.review.waiting(entries.length)}</span>{' '}
      <span>{messages.review.look}</span>
    </Link>
  )
}
