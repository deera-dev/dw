import { addDays, toDateKey, toIso } from '@/shared/local-date'
import { saysAmount, saysNumber } from './check-numbers'
import type { BodyNote, NoteEntry } from './entry'
import type { NoteItem } from './note-item'
import { isPossible } from './read-body'

const LONGEST_LABEL = 80
const LONGEST_EXERCISE = 600
const YEAR = 366
const CLOCK = /^(?:[01]\d|2[0-3]):[0-5]\d$/

function isDay(date: string): boolean {
  const time = Date.parse(`${date}T00:00:00Z`)
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === date
}

function isBetween(date: string, first: string, last: string): boolean {
  return isDay(date) && date >= first && date <= last
}

function isLabel(text: string): boolean {
  return text.trim() !== '' && text.length <= LONGEST_LABEL
}

function saysBody(quote: string, body: BodyNote): boolean {
  if (body.kind === 'weight') return saysNumber(quote, body.kilograms)
  if (body.kind !== 'pressure') {
    const count = body.kind === 'water' ? body.glasses : body.cigarettes
    return !/\d/.test(quote) || saysNumber(quote, count)
  }
  const numbers = [body.systolic, body.diastolic, body.pulse]
  return numbers.every((value) => value === null || saysNumber(quote, value))
}

export function checkItem(item: NoteItem, now: Date): NoteEntry | null {
  const today = toDateKey(now)
  const lastDay = addDays(today, YEAR)
  switch (item.kind) {
    case 'water':
    case 'smoking':
    case 'weight':
    case 'pressure': {
      const { quote, isPartner, ...body } = item
      return !isPartner && isPossible(body) && saysBody(quote, body) ? body : null
    }
    case 'exercise': {
      const { quote: _quote, isPartner, ...exercise } = item
      const { activity, minutes } = exercise
      const isSane =
        Number.isInteger(minutes) && minutes > 0 && minutes <= LONGEST_EXERCISE
      return !isPartner && isSane && isLabel(activity) ? exercise : null
    }
    case 'money': {
      const { direction, amount, label, account, date } = item
      const isSane =
        saysAmount(item.quote, amount) &&
        isLabel(label) &&
        isBetween(date, addDays(today, -YEAR), today)
      if (!isSane) return null
      return { kind: 'money', direction, amount, label, accountName: account, date }
    }
    case 'reminder': {
      const { quote: _quote, ...reminder } = item
      const { title, recurrence, date, time, otherTime } = reminder
      const isSane =
        isLabel(title) &&
        isBetween(date, today, lastDay) &&
        CLOCK.test(time) &&
        (otherTime === null || CLOCK.test(otherTime))
      const isPast =
        recurrence === 'sekali' && isSane && new Date(toIso(date, time)) <= now
      return isSane && !isPast ? reminder : null
    }
    case 'meal': {
      const { quote: _quote, ...meal } = item
      const isNear = isBetween(meal.date, addDays(today, -7), addDays(today, 31))
      return isLabel(meal.menu) && isNear ? meal : null
    }
    case 'important_date': {
      const { title, date } = item
      return isLabel(title) && isDay(date) ? { kind: 'importantDate', title, date } : null
    }
    case 'trip': {
      const { quote: _quote, ...trip } = item
      const isPlanned = trip.date === null || isBetween(trip.date, today, lastDay)
      return isLabel(trip.destination) && isPlanned ? trip : null
    }
    case 'wish':
      return isLabel(item.place) ? { kind: 'wish', place: item.place } : null
    case 'shopping':
      return isLabel(item.title) ? { kind: 'shopping', title: item.title } : null
    case 'note':
      return null
  }
}
