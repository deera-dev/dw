import { toIso } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import type { NoteLine } from './note-line'

export function findLineProblem(
  { entry, accountId }: NoteLine,
  now: Date,
): string | null {
  if (entry.kind === 'money') {
    if (entry.amount <= 0) return messages.money.amountMissing
    return accountId ? null : messages.money.accountMissing
  }
  if (entry.kind !== 'reminder') return null
  if (!entry.title.trim()) return messages.calendar.titleMissing
  const isPast = new Date(toIso(entry.date, entry.time)) <= now
  return isPast && entry.recurrence === 'sekali' ? messages.capture.timePassed : null
}
