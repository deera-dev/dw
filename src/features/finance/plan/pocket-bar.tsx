import type { Pocket } from './plan'

function shareOf({ kind, targetAmount, available, carried, allocated, spent }: Pocket) {
  if (kind === 'goal') return targetAmount ? available / targetAmount : null
  const whole = Math.max(carried + allocated, spent)
  return whole > 0 ? spent / whole : 0
}

export function PocketBar({ pocket }: { pocket: Pocket }) {
  const share = shareOf(pocket)
  if (share === null) return null
  return (
    <span aria-hidden className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-raised">
      <span
        className="rounded-full bg-muted"
        style={{ width: `${Math.min(Math.max(share, 0), 1) * 100}%` }}
      />
    </span>
  )
}
