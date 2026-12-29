import type { ReactNode } from 'react'

export type Detail = { id: string; label: string; value: ReactNode }

export function DetailList({ details }: { details: Detail[] }) {
  return (
    <dl>
      {details.map(({ id, label, value }) => (
        <div key={id} className="flex min-h-11 items-center justify-between gap-4 py-2">
          <dt className="text-muted">{label}</dt>
          <dd className="min-w-0 break-words text-right font-bold">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
