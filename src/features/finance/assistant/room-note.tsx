import { formatRupiah } from '@/shared/format'
import { useRoom } from './use-room'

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
  const room = useRoom(category)
  if (room === null) return null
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
