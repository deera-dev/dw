import { Link } from '@tanstack/react-router'
import { hasPlan } from '@/features/finance/assistant/advice'
import {
  describeReasons,
  describeVerdict,
} from '@/features/finance/assistant/describe-advice'
import { useAdvice } from '@/features/finance/assistant/use-assistant'
import { useAllTransactions } from '@/features/finance/use-finance'
import { usualCategory } from '@/features/finance/usual-category'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { LoadError } from '@/shared/ui/load-error'
import type { PurchaseWish } from './turn'

const text = messages.assistant

export function TurnWish({ wish }: { wish: PurchaseWish }) {
  const { data: transactions, isError: isMissingRecords } = useAllTransactions()
  const category = transactions && usualCategory(transactions, 'pengeluaran', wish.name)
  const { data: advice, isError } = useAdvice(category ? { ...wish, category } : null)
  if (isError || isMissingRecords) return <LoadError />
  const isUnsorted = category === null
  if (!advice && !isUnsorted) return <p className="text-muted">{messages.chat.waiting}</p>

  const judged = advice && hasPlan(advice) ? advice : null
  const verdict = judged ? describeVerdict(judged) : text.unknown
  const reasons = judged
    ? describeReasons(judged)
    : [isUnsorted ? messages.chat.chooseCategory : text.noPlan]
  return (
    <div className="flex flex-col gap-3">
      <p className="font-bold text-lg">{verdict}.</p>
      {reasons.map((reason) => (
        <p key={reason}>{reason}</p>
      ))}
      <div className="flex flex-col gap-2 rounded-panel bg-card p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <p className="min-w-0 break-words font-bold text-lg">{wish.name}</p>
          <p className="shrink-0 font-extrabold text-lg">{formatRupiah(wish.price)}</p>
        </div>
        <Link
          to="/money/ask"
          search={{ ...wish, ...(category && { category }) }}
          className="pill self-start"
        >
          {messages.chat.choices}
        </Link>
      </div>
    </div>
  )
}
