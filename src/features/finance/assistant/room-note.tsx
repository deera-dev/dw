import { formatRupiah } from '@/shared/format'
import { hasPlan } from './advice'
import { useAdvice } from './use-assistant'

type RoomNoteProps = {
  category: string
  describe: (amount: string) => string
  estimate?: number
  describeShort?: (missing: string) => string
}

export function RoomNote({
  category,
  describe,
  estimate = 0,
  describeShort,
}: RoomNoteProps) {
  const { data: advice } = useAdvice({ name: category, price: 1, category })
  if (!advice || !hasPlan(advice) || advice.verdict === 'unknown') return null
  const room = Math.max(advice.room, 0)
  return (
    <p className="text-muted">
      {describe(formatRupiah(room))}{' '}
      {describeShort && estimate > room ? (
        <span className="text-danger">
          {describeShort(formatRupiah(estimate - room))}
        </span>
      ) : null}
    </p>
  )
}
