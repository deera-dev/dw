import { Link } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { Icon } from '@/shared/ui/icon'

const TABS = [
  { to: '/', label: messages.tabs.home, icon: 'home', exact: true },
  { to: '/money', label: messages.tabs.money, icon: 'money', exact: false },
  { to: '/meals', label: messages.tabs.meals, icon: 'meals', exact: false },
  { to: '/calendar', label: messages.tabs.calendar, icon: 'calendar', exact: false },
  { to: '/menu', label: messages.tabs.menu, icon: 'more', exact: false },
] as const

export function TabBar() {
  return (
    <nav className="pointer-events-none sticky bottom-0 z-20 bg-linear-to-t from-50% from-surface to-transparent px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="pointer-events-auto flex rounded-panel bg-raised p-1.5 shadow-raised">
        {TABS.map(({ to, label, icon, exact }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact, includeSearch: false }}
            className="press flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-3xl text-muted text-sm tracking-tight aria-[current=page]:bg-action aria-[current=page]:font-bold aria-[current=page]:text-on-action"
          >
            <Icon name={icon} />
            {label}
          </Link>
        ))}
      </div>
    </nav>
  )
}
