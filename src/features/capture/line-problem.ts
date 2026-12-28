import { toIso } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import type { NoteLine } from './note-line'
import { isPossible } from './read-body'

export function findLineProblem(
  { entry, accountId, toAccountId }: NoteLine,
  now: Date,
): string | null {
  if (entry.kind === 'money') {
    if (entry.amount <= 0) return messages.money.amountMissing
    if (entry.direction === 'transfer') {
      const isPair = accountId && toAccountId && accountId !== toAccountId
      return isPair ? null : messages.money.transferAccountsMissing
    }
    return accountId ? null : messages.money.accountMissing
  }
  if (entry.kind === 'pressure' && !isPossible(entry))
    return messages.health.pressureWrong
  if (entry.kind === 'weight' && !isPossible(entry)) return messages.health.weightWrong
  if (entry.kind === 'errand') {
    if (!entry.title.trim()) return messages.errands.titleMissing
    const { date, time } = entry
    const isLate = date && time && new Date(toIso(date, time)) <= now
    return isLate ? messages.capture.timePassed : null
  }
  if (entry.kind !== 'reminder') return null
  if (!entry.title.trim()) return messages.calendar.titleMissing
  const isPast = new Date(toIso(entry.date, entry.time)) <= now
  return isPast && entry.recurrence === 'sekali' ? messages.capture.timePassed : null
}
