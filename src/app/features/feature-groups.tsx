import { Link } from '@tanstack/react-router'
import { Icon } from '@/shared/ui/icon'
import { SectionTitle } from '@/shared/ui/section-title'
import { FEATURE_GROUPS } from './catalog'

export function FeatureGroups() {
  return FEATURE_GROUPS.map(({ id, title, features }) => (
    <section key={id} aria-label={title}>
      <SectionTitle title={title} />
      <ul className="grid grid-cols-2 gap-3">
        {features.map((feature) => (
          <li key={feature.id} className="flex">
            <Link
              to={feature.to}
              className="press flex min-w-0 flex-1 flex-col gap-1 rounded-panel bg-card p-4 active:bg-raised"
            >
              <Icon name={feature.icon} className="mb-1.5 size-8" />
              <span className="font-bold text-lg leading-tight">{feature.title}</span>{' '}
              <span className="text-muted text-sm">{feature.words}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  ))
}
