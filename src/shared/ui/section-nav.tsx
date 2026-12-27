import { Link, type LinkProps } from '@tanstack/react-router'

type SectionNavProps = {
  label: string
  sections: { to: NonNullable<LinkProps['to']>; label: string }[]
}

export function SectionNav({ label, sections }: SectionNavProps) {
  return (
    <nav
      aria-label={label}
      className="flex gap-4 overflow-x-auto border-line border-b px-gutter"
    >
      {sections.map(({ to, label: name }) => (
        <Link
          key={to}
          to={to}
          replace
          activeOptions={{ exact: true, includeSearch: false }}
          className="flex min-h-11 shrink-0 items-center border-transparent border-b-3 text-muted aria-[current=page]:border-ink aria-[current=page]:font-bold aria-[current=page]:text-ink"
        >
          {name}
        </Link>
      ))}
    </nav>
  )
}
