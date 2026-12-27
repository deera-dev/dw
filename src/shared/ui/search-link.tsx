import { Link } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { Icon } from './icon'

export function SearchLink() {
  return (
    <Link
      to="/search"
      aria-label={messages.search.title}
      className="press flex size-11 shrink-0 items-center justify-center rounded-full bg-card"
    >
      <Icon name="search" />
    </Link>
  )
}
