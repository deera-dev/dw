import { formatClock, formatDay } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import type { Person } from '@/shared/people'
import type { Errand } from './api'

const NO_DAY = '9999'

type Due = Pick<Errand, 'due_on' | 'due_time'>

const dueKey = ({ due_on, due_time }: Due) => `${due_on ?? NO_DAY} ${due_time ?? '99'}`

export function describeDue({ due_on, due_time }: Due, today: string): string {
  if (!due_on) return messages.errands.anyDay
  const day = formatDay(due_on, today)
  return due_time ? `${day}, ${messages.calendar.at(formatClock(due_time))}` : day
}

export function isLate({ due_on }: Due, today: string): boolean {
  return due_on !== null && due_on < today
}

export function openErrands(errands: Errand[]): Errand[] {
  return errands
    .filter(({ done_at }) => !done_at)
    .toSorted((a, b) => dueKey(a).localeCompare(dueKey(b)))
}

export function finishedErrands(errands: Errand[]): Errand[] {
  return errands
    .filter(({ done_at }) => done_at)
    .toSorted((a, b) => (b.done_at ?? '').localeCompare(a.done_at ?? ''))
}

export function errandsForNow(errands: Errand[], personId: string, now: Date): Errand[] {
  const today = toDateKey(now)
  return openErrands(errands).filter(
    ({ assigned_to, due_on }) =>
      (assigned_to === null || assigned_to === personId) &&
      (due_on === null || due_on <= today),
  )
}

export type ErrandGroup = { id: string; person: Person | null; errands: Errand[] }

export function groupErrands(errands: Errand[], people: Person[]): ErrandGroup[] {
  const mineFirst = people.toSorted((a, b) => Number(b.isMe) - Number(a.isMe))
  const groups: ErrandGroup[] = [...mineFirst, null].map((person) => ({
    id: person?.id ?? 'anyone',
    person,
    errands: errands.filter(({ assigned_to }) => assigned_to === (person?.id ?? null)),
  }))
  return groups.filter((group) => group.errands.length > 0)
}
