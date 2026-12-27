import { Link } from '@tanstack/react-router'
import { disconnectThisPhone } from '@/features/settings/push-device'
import { messages } from '@/shared/messages'
import { useSessionStore } from '@/shared/session/session-store'
import { PageTitle } from '@/shared/ui/page-title'

const ITEMS = [
  { to: '/notes', label: messages.menu.notes },
  { to: '/health', label: messages.menu.health },
  { to: '/travel', label: messages.menu.travel },
  { to: '/map', label: messages.menu.map },
  { to: '/history', label: messages.menu.history },
  { to: '/settings', label: messages.menu.settings },
] as const

const ROW = 'flex min-h-15 items-center px-gutter font-bold active:bg-raised'

export function MenuPage() {
  const signOut = useSessionStore((state) => state.signOut)

  async function leave() {
    await disconnectThisPhone().catch(() => undefined)
    await signOut()
  }

  return (
    <>
      <PageTitle title={messages.tabs.menu} />
      <nav
        aria-label={messages.tabs.menu}
        className="flex flex-col divide-y divide-line border-line border-b"
      >
        {ITEMS.map(({ to, label }) => (
          <Link key={to} to={to} className={ROW}>
            {label}
          </Link>
        ))}
        <button type="button" onClick={leave} className={ROW}>
          {messages.actions.signOut}
        </button>
      </nav>
    </>
  )
}
