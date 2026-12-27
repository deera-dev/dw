import { Link, type LinkProps } from '@tanstack/react-router'
import { disconnectThisPhone } from '@/features/settings/push-device'
import { messages } from '@/shared/messages'
import { useSessionStore } from '@/shared/session/session-store'
import { Icon, type IconName } from '@/shared/ui/icon'
import { PageTitle } from '@/shared/ui/page-title'

type Address = NonNullable<LinkProps['to']>
type Section = {
  to: Address
  label: string
  icon: IconName
  pages: { to: Address; label: string }[]
}

const SECTIONS: Section[] = [
  { to: '/chat', label: messages.chat.title, icon: 'chat', pages: [] },
  { to: '/notes', label: messages.menu.notes, icon: 'note', pages: [] },
  {
    to: '/health',
    label: messages.menu.health,
    icon: 'heart',
    pages: [
      { to: '/health', label: messages.health.tabs.body },
      { to: '/health/exercise', label: messages.health.tabs.exercise },
      { to: '/health/pregnancy', label: messages.health.tabs.pregnancy },
    ],
  },
  {
    to: '/travel',
    label: messages.menu.travel,
    icon: 'travel',
    pages: [
      { to: '/travel', label: messages.travel.tabs.plans },
      { to: '/travel/places', label: messages.travel.tabs.places },
    ],
  },
  { to: '/map', label: messages.menu.map, icon: 'map', pages: [] },
  { to: '/history', label: messages.menu.history, icon: 'history', pages: [] },
  { to: '/settings', label: messages.menu.settings, icon: 'settings', pages: [] },
]

export function MenuPage() {
  const signOut = useSessionStore((state) => state.signOut)

  async function leave() {
    await disconnectThisPhone().catch(() => undefined)
    await signOut()
  }

  return (
    <div className="flex flex-col pb-8">
      <PageTitle title={messages.tabs.menu} />
      <nav aria-label={messages.tabs.menu} className="flex flex-col gap-3 px-gutter">
        {SECTIONS.map(({ to, label, icon, pages }) => (
          <section key={to} className="rounded-panel bg-card p-1.5">
            <Link
              to={to}
              className="press flex min-h-15 items-center gap-3.5 rounded-3xl px-3.5 font-bold text-lg active:bg-raised"
            >
              <Icon name={icon} />
              <span className="flex-1">{label}</span>
              <Icon name="next" className="size-5 text-faint" />
            </Link>
            {pages.length > 0 ? (
              <div className="flex flex-wrap gap-2 px-2 pt-1 pb-2">
                {pages.map((page) => (
                  <Link key={page.to} to={page.to} className="pill">
                    {page.label}
                  </Link>
                ))}
              </div>
            ) : null}
          </section>
        ))}
      </nav>
      <button
        type="button"
        onClick={leave}
        className="press mt-4 min-h-13 self-center rounded-full px-6 font-bold text-muted"
      >
        {messages.actions.signOut}
      </button>
    </div>
  )
}
