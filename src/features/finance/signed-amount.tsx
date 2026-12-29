import { formatNumber, formatRupiah } from '@/shared/format'

export type Direction = 'in' | 'out'

const LOOK = {
  in: { sign: '+', color: 'text-money-in' },
  out: { sign: '-', color: 'text-money-out' },
} as const satisfies Record<Direction, object>

export const directionOf = (type: string | null): Direction =>
  type === 'pemasukan' ? 'in' : 'out'

type SignedAmountProps = {
  direction: Direction
  amount: number
  hasCurrency?: boolean
}

export function SignedAmount({ direction, amount, hasCurrency }: SignedAmountProps) {
  if (amount === 0) return hasCurrency ? formatRupiah(0) : formatNumber(0)
  const { sign, color } = LOOK[direction]
  return (
    <span className={color}>
      {sign}
      {hasCurrency ? formatRupiah(amount) : formatNumber(amount)}
    </span>
  )
}
