import { Link, type LinkProps } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { Icon, type IconName } from '@/shared/ui/icon'
import { SectionTitle } from '@/shared/ui/section-title'

type QuickEntry = {
  to: NonNullable<LinkProps['to']>
  overlay: string
  label: string
  icon: IconName
}

const ENTRIES: QuickEntry[] = [
  {
    to: '/money',
    overlay: 'transaction-new',
    label: messages.home.quick.money,
    icon: 'money',
  },
  {
    to: '/calendar',
    overlay: 'reminder-new',
    label: messages.home.quick.reminder,
    icon: 'bell',
  },
  {
    to: '/health',
    overlay: 'weight-new',
    label: messages.home.quick.weight,
    icon: 'scale',
  },
  {
    to: '/health',
    overlay: 'pressure-new',
    label: messages.home.quick.pressure,
    icon: 'heart',
  },
]

export function QuickEntries() {
  return (
    <section className="px-gutter">
      <SectionTitle title={messages.home.quick.title} />
      <div className="grid grid-cols-2 gap-3">
        {ENTRIES.map(({ to, overlay, label, icon }) => (
          <Link
            key={overlay}
            to={to}
            state={{ overlay }}
            className="press flex min-h-24 flex-col justify-between rounded-panel bg-card p-4 font-bold text-lg active:bg-raised"
          >
            <Icon name={icon} className="size-7" />
            {label}
          </Link>
        ))}
      </div>
    </section>
  )
}
