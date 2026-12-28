export type Source = { name: string; address: string }

export function SourceCredit({ label, sources }: { label: string; sources: Source[] }) {
  return (
    <p className="flex flex-wrap gap-x-3 px-gutter pt-5 text-faint text-sm">
      {label}
      {sources.map(({ name, address }) => (
        <a
          key={name}
          href={address}
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-4"
        >
          {name}
        </a>
      ))}
    </p>
  )
}
