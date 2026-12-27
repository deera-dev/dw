import { Link, type LinkProps } from '@tanstack/react-router'

type SectionNavProps = {
  label: string
  sections: { to: NonNullable<LinkProps['to']>; label: string }[]
}

export function SectionNav({ label, sections }: SectionNavProps) {
  return (
    <nav aria-label={label} className="mx-gutter flex rounded-full bg-card p-1">
      {sections.map(({ to, label: name }) => (
        <Link
          key={to}
          to={to}
          replace
          activeOptions={{ exact: true, includeSearch: false }}
          className="press flex min-h-11 flex-auto items-center justify-center whitespace-nowrap rounded-full px-1.5 text-muted text-sm aria-[current=page]:bg-raised aria-[current=page]:font-bold aria-[current=page]:text-ink"
        >
          {name}
        </Link>
      ))}
    </nav>
  )
}
