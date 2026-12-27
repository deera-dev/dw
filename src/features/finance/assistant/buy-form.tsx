import { useState } from 'react'
import { z } from 'zod'
import { formatDate, formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { AmountField } from '@/shared/ui/amount-field'
import { Choices } from '@/shared/ui/choices'
import { EntryForm } from '@/shared/ui/entry-form'
import { usualAccountId } from '../transaction-list'
import { useAccounts, useAllTransactions } from '../use-finance'
import { type CoverSource, type JudgedAdvice, shortageOf, type Wish } from './advice'
import { useBuy } from './use-assistant'

const NEXT_MONTH = 'none'
const UNASSIGNED = 'unassigned'
const text = messages.assistant

const answerSchema = z.object({ status: z.string() })

function describeSource({ name, left, reachesOn, reachesOnAfter }: CoverSource): string {
  const shown = name ?? messages.plan.unassigned
  if (reachesOn && reachesOnAfter && reachesOn !== reachesOnAfter) {
    return text.sourceDelayed(shown, formatDate(reachesOn), formatDate(reachesOnAfter))
  }
  return text.sourceLeft(shown, formatNumber(left))
}

function describeResult(answer: unknown): string {
  const { status } = answerSchema.parse(answer)
  if (status === 'merged') return text.alreadyRecorded
  return status === 'needs_review' ? text.checkLater : messages.actions.saved
}

type BuyFormProps = {
  wish: Wish
  advice?: JudgedAdvice
  purchaseId: string
  onBought: (message: string) => void
  onClose: () => void
}

export function BuyForm({ wish, advice, purchaseId, onBought, onClose }: BuyFormProps) {
  const userId = useUserId()
  const { data: accounts = [] } = useAccounts()
  const { data: transactions = [] } = useAllTransactions()
  const [price, setPrice] = useState(wish.price > 0 ? String(wish.price) : '')
  const [pickedAccount, setPickedAccount] = useState<string | null>(null)
  const [cover, setCover] = useState<string | null>(null)
  const buy = useBuy()
  const accountIds = accounts.map(({ id }) => id)
  const accountId = pickedAccount ?? usualAccountId(transactions, accountIds, userId)
  const missing = advice && advice.verdict !== 'unknown' ? shortageOf(advice) : 0

  function save() {
    if (!(Number(price) > 0)) return text.priceMissing
    if (!accountId) return messages.money.accountMissing
    if (missing > 0 && !cover) return text.coverMissing
    return buy
      .mutateAsync({
        ...wish,
        price: Number(price),
        id: purchaseId,
        accountId,
        cover: cover ?? NEXT_MONTH,
      })
      .then((answer) => onBought(describeResult(answer)))
  }

  return (
    <EntryForm saysSaved={false} onSave={save} onClose={onClose}>
      {advice ? (
        <p className="break-words">
          {wish.name}, {formatRupiah(wish.price)}
        </p>
      ) : (
        <AmountField label={messages.money.amount} digits={price} onChange={setPrice} />
      )}
      {missing > 0 ? (
        <Choices
          label={text.coverFrom(formatNumber(missing))}
          options={[
            ...(advice?.sources ?? []).map((source) => ({
              value: source.pocketId ?? UNASSIGNED,
              label: describeSource(source),
            })),
            { value: NEXT_MONTH, label: text.nextMonth },
          ]}
          value={cover}
          onChange={setCover}
        />
      ) : null}
      <Choices
        label={messages.money.account}
        options={accounts.map(({ id, name }) => ({ value: id, label: name }))}
        value={accountId}
        onChange={setPickedAccount}
      />
    </EntryForm>
  )
}
