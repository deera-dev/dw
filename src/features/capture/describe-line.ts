import { formatClock, formatDay, formatDecimal, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { NoteEntry } from './entry'

export type LineText = { kind: string; title: string; value: string; detail: string }

type Context = { today: string; accountName: string | undefined; category: string }

const text = messages.capture

function capitalize(words: string): string {
  return words.charAt(0).toUpperCase() + words.slice(1)
}

export function describeLine(entry: NoteEntry, context: Context): LineText {
  switch (entry.kind) {
    case 'money':
      return {
        kind: entry.direction === 'in' ? messages.money.income : messages.money.expense,
        title: capitalize(entry.label),
        value: formatRupiah(entry.amount),
        detail: [
          formatDay(entry.date, context.today),
          context.accountName ?? messages.money.accountMissing,
          context.category || messages.money.otherCategory,
        ].join(', '),
      }
    case 'reminder':
      return {
        kind: text.reminders[entry.category],
        title: capitalize(entry.title),
        value: formatClock(entry.time),
        detail:
          entry.recurrence === 'sekali'
            ? formatDay(entry.date, context.today)
            : text.startingFrom(
                messages.calendar.recurrences[entry.recurrence],
                formatDay(entry.date, context.today),
              ),
      }
    case 'water':
      return {
        kind: text.water,
        title: text.now,
        value: messages.health.glasses(entry.glasses),
        detail: '',
      }
    case 'smoking':
      return {
        kind: text.smoking,
        title: text.now,
        value: messages.health.cigarettes(entry.cigarettes),
        detail: '',
      }
    case 'weight':
      return {
        kind: messages.health.weight,
        title: text.now,
        value: messages.home.kilograms(formatDecimal(entry.kilograms)),
        detail: '',
      }
    case 'pressure':
      return {
        kind: messages.health.pressure,
        title: text.now,
        value: `${entry.systolic}/${entry.diastolic}`,
        detail: entry.pulse ? messages.health.withPulse(entry.pulse) : '',
      }
  }
}
