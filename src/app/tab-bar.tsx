import { Link } from '@tanstack/react-router'
import { messages } from '@/shared/messages'

const TABS = [
  { to: '/', label: messages.tabs.home, exact: true },
  { to: '/money', label: messages.tabs.money, exact: false },
  { to: '/meals', label: messages.tabs.meals, exact: false },
  { to: '/calendar', label: messages.tabs.calendar, exact: false },
  { to: '/menu', label: messages.tabs.menu, exact: false },
] as const

export function TabBar() {
  return (
    <nav className="sticky bottom-0 z-10 flex border-line border-t bg-surface pb-[env(safe-area-inset-bottom)]">
      {TABS.map(({ to, label, exact }) => (
        <Link
          key={to}
          to={to}
          activeOptions={{ exact, includeSearch: false }}
          className="press flex h-14 flex-1 items-center justify-center text-faint text-sm aria-[current=page]:font-bold aria-[current=page]:text-ink"
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}
