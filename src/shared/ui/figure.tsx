export function Figure({ label, value }: { label: string; value: string | null }) {
  return (
    <dl>
      <dt className="font-medium text-muted">{label}</dt>
      <dd className="min-h-12 break-words font-extrabold text-figure tracking-tight">
        {value}
      </dd>
    </dl>
  )
}
