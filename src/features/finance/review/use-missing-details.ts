import { type FormEvent, useState } from 'react'
import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import type { MoneyEntry } from './api'
import { useReviewAsTransfer, useReviewEntry } from './use-review'

export type MoneyKind = 'spending' | 'transfer'

export function useMissingDetails(entry: MoneyEntry) {
  const [kind, setKind] = useState<MoneyKind>('spending')
  const [category, setCategory] = useState(entry.category ?? '')
  const [chosenAccountId, setAccountId] = useState<string | null>(null)
  const [otherAccountId, setOtherAccountId] = useState<string | null>(null)
  const [remember, setRemember] = useState(true)
  const [problem, setProblem] = useState<string | null>(null)
  const review = useReviewEntry()
  const reviewTransfer = useReviewAsTransfer()
  const accountId = entry.account_id ?? chosenAccountId
  const learnsFrom = entry.merchant ?? entry.note

  function changes<Value>(set: (value: Value) => void) {
    return (value: Value) => {
      setProblem(null)
      set(value)
    }
  }

  function save() {
    const answer = {
      id: entry.id,
      accountId,
      remember: remember && Boolean(learnsFrom),
    }
    if (kind === 'transfer') {
      if (!accountId || !otherAccountId || accountId === otherAccountId) {
        return messages.money.transferAccountsMissing
      }
      return reviewTransfer.mutateAsync({ ...answer, otherAccountId })
    }
    if (!category.trim()) return messages.review.categoryMissing
    if (!accountId) return messages.money.accountMissing
    return review.mutateAsync({ ...answer, action: 'save', category: category.trim() })
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    const result = save()
    if (typeof result === 'string') return setProblem(result)
    setProblem(null)
    try {
      await result
    } catch (error) {
      setProblem(`${messages.errors.notSaved}. ${describeError(error)}`)
    }
  }

  return {
    values: { kind, category, accountId, otherAccountId, remember },
    setKind: changes(setKind),
    setCategory: changes(setCategory),
    setAccountId: changes(setAccountId),
    setOtherAccountId: changes(setOtherAccountId),
    setRemember,
    learnsFrom,
    problem,
    isSaving: review.isPending || reviewTransfer.isPending,
    submit,
  }
}
