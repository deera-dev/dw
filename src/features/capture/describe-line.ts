import {
  formatClock,
  formatDate,
  formatDay,
  formatDecimal,
  formatRupiah,
  formatWithin,
} from '@/shared/format'
import { messages } from '@/shared/messages'
import type { NoteEntry } from './entry'
import { isPossible } from './read-body'

export type LineText = { kind: string; title: string; value: string; detail: string }

type Context = {
  today: string
  accountName: string | undefined
  toAccountName?: string | undefined
  category: string
}

const text = messages.capture

function capitalize(words: string): string {
  return words.charAt(0).toUpperCase() + words.slice(1)
}

const MONEY_KINDS = {
  in: messages.money.income,
  out: messages.money.expense,
  transfer: messages.money.transfer,
}

function describeMoneyPlace({ accountName, toAccountName, category }: Context) {
  if (accountName && toAccountName) {
    return [messages.money.betweenAccounts(accountName, toAccountName)]
  }
  return [accountName, category].flatMap((known) => known || [])
}

export function describeLine(entry: NoteEntry, context: Context): LineText {
  switch (entry.kind) {
    case 'money':
      return {
        kind: MONEY_KINDS[entry.direction],
        title: capitalize(entry.label),
        value: formatRupiah(entry.amount),
        detail: [
          formatDay(entry.date, context.today),
          ...describeMoneyPlace(context),
        ].join(', '),
      }
    case 'reminder':
      return {
        kind: text.reminders[entry.category],
        title: capitalize(entry.title),
        value: formatClock(entry.time),
        detail: [
          entry.recurrence === 'sekali'
            ? formatDay(entry.date, context.today)
            : text.startingFrom(
                messages.calendar.recurrences[entry.recurrence],
                formatDay(entry.date, context.today),
              ),
          entry.outing?.place && messages.calendar.outing.at(entry.outing.place),
          entry.outing?.bring.length &&
            messages.calendar.outing.things(entry.outing.bring.join(', ')),
        ]
          .filter(Boolean)
          .join('. '),
      }
    case 'errand': {
      const { title, forName, date, time } = entry
      return {
        kind: text.errandFor(forName ?? messages.errands.anyone),
        title: capitalize(title),
        value: time ? formatClock(time) : '',
        detail: date ? formatDay(date, context.today) : messages.errands.anyDay,
      }
    }
    case 'fact': {
      const { factKind, title, detail, dueOn, lastDoneOn } = entry
      const facts = messages.facts
      const last = lastDoneOn && facts.last(formatWithin(lastDoneOn, context.today))
      const due = dueOn && formatWithin(dueOn, context.today)
      const next = due && (factKind === 'document' ? facts.ends(due) : facts.next(due))
      return {
        kind: facts.kinds[factKind],
        title,
        value: detail ?? '',
        detail: [last, next].filter(Boolean).join(', '),
      }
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
        value: isPossible(entry)
          ? messages.home.kilograms(formatDecimal(entry.kilograms))
          : '',
        detail: '',
      }
    case 'pressure':
      return {
        kind: messages.health.pressure,
        title: text.now,
        value: isPossible(entry) ? `${entry.systolic}/${entry.diastolic}` : '',
        detail: entry.pulse ? messages.health.withPulse(entry.pulse) : '',
      }
    case 'exercise':
      return {
        kind: text.exercise,
        title: capitalize(entry.activity),
        value: text.minutes(entry.minutes),
        detail: text.now,
      }
    case 'meal':
      return {
        kind: text.meal,
        title: capitalize(entry.menu),
        value: messages.mealTypes[entry.meal],
        detail: formatDay(entry.date, context.today),
      }
    case 'importantDate':
      return {
        kind: messages.calendar.categories.tanggal_penting,
        title: capitalize(entry.title),
        value: formatDate(entry.date),
        detail: text.everyYear,
      }
    case 'trip':
      return {
        kind: text.trip,
        title: capitalize(entry.destination),
        value: entry.date ? formatDay(entry.date, context.today) : '',
        detail: entry.date ? '' : text.noDate,
      }
    case 'shopping':
      return {
        kind: text.shopping,
        title: capitalize(entry.title),
        value: '',
        detail: '',
      }
    case 'note':
      return { kind: text.note, title: entry.body, value: '', detail: '' }
    case 'wish':
      return { kind: text.wish, title: capitalize(entry.place), value: '', detail: '' }
  }
}
