import { formatWithin } from '@/shared/format'
import { hasDate, monthsLater } from '@/shared/household-fact'
import { addDays } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import type { Fact } from './api'

const text = messages.facts
const NO_DAY = '9999'

export function describeFact(fact: Fact, today: string): string {
  const { kind, detail, due_on: due, last_done_on: last } = fact
  const isDocument = kind === 'document'
  const next = due && formatWithin(due, today)
  const parts = [
    detail,
    last && text.last(formatWithin(last, today)),
    next &&
      (due < today ? text.late(next) : isDocument ? text.ends(next) : text.next(next)),
    hasDate(kind) && !due && text.noNext,
  ]
  return parts.filter(Boolean).join('. ')
}

export function isDue({ due_on: due, remind_days: days }: Fact, today: string): boolean {
  return due !== null && addDays(due, -days) <= today
}

export function dueFacts(facts: Fact[], today: string): Fact[] {
  return byDate(facts.filter((fact) => isDue(fact, today)))
}

export function byDate(facts: Fact[]): Fact[] {
  return facts.toSorted((a, b) => (a.due_on ?? NO_DAY).localeCompare(b.due_on ?? NO_DAY))
}

export type FactDates = Pick<Fact, 'due_on' | 'last_done_on'>

export const datesOf = ({ due_on, last_done_on }: Fact): FactDates => ({
  due_on,
  last_done_on,
})

export function afterDone(fact: Fact, today: string): FactDates {
  const { kind, due_on: due, repeat_months: months } = fact
  const from = kind === 'document' && due && due > addDays(today, -365) ? due : today
  return {
    last_done_on: today,
    due_on: months === null ? null : monthsLater(from, months),
  }
}
