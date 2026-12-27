import { Link, Outlet } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { PageTitle } from '@/shared/ui/page-title'

const SECTIONS = [
  { to: '/money', label: messages.money.tabs.transactions },
  { to: '/money/summary', label: messages.money.tabs.summary },
  { to: '/money/accounts', label: messages.money.tabs.accounts },
] as const

export function MoneyLayout() {
  return (
    <>
      <PageTitle title={messages.tabs.money} />
      <nav
        aria-label={messages.tabs.money}
        className="flex border-line border-b px-gutter"
      >
        {SECTIONS.map(({ to, label }) => (
          <Link
            key={to}
            to={to}
            replace
            activeOptions={{ exact: true }}
            className="-mb-px mr-6 flex min-h-11 items-center border-transparent border-b-3 text-muted aria-[current=page]:border-ink aria-[current=page]:font-bold aria-[current=page]:text-ink"
          >
            {label}
          </Link>
        ))}
      </nav>
      <Outlet />
    </>
  )
}
