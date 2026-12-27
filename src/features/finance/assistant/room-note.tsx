import { formatRupiah } from '@/shared/format'
import { hasPlan } from './advice'
import { useAdvice } from './use-assistant'

type RoomNoteProps = { category: string; describe: (amount: string) => string }

export function RoomNote({ category, describe }: RoomNoteProps) {
  const { data: advice } = useAdvice({ name: category, price: 1, category })
  if (!advice || !hasPlan(advice) || advice.verdict === 'unknown') return null
  return <p className="text-muted">{describe(formatRupiah(Math.max(advice.room, 0)))}</p>
}
