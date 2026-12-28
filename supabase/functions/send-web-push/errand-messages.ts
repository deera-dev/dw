import { type Lines, NO_LINES } from './additions.ts'
import { daysUntil, HOUR_MS, MINUTE_MS, writeClock } from './clock.ts'
import { capitalize } from './event-messages.ts'
import type { PushPerson } from './facts.ts'
import { line } from './letter-lines.ts'
import type { Answer, Message } from './message.ts'
import type { Errand } from './personal-facts.ts'
import { inDays } from './planned.ts'

const CATCH_UP_MS = 15 * MINUTE_MS
const NEW_FOR_MS = 18 * HOUR_MS

const nameOf = (name: string | null) => capitalize(name ?? 'pasanganmu')

const isFor = ({ assignedTo }: Errand, person: PushPerson) =>
  assignedTo === null || assignedTo === person.id

const doneAnswer = (id: string): Answer[] => [
  { label: 'Udah beres', kind: 'errand', ref: id, answer: 'yes' },
]

function describeDue({ dueOn, dueTime }: Errand, now: Date): string {
  if (!dueOn) return 'Kapan aja, nanti aku ingetin.'
  const clock = dueTime ? ` jam ${dueTime.replace(':', '.')}` : ''
  return `Buat ${inDays(daysUntil(dueOn, now))}${clock}.`
}

export function planErrand(now: Date, person: PushPerson, errand: Errand): Message[] {
  const { id, title, createdBy, createdName, createdAt, dueOn, dueTime } = errand
  const { doneAt, doneBy, doneName } = errand
  const base = { switch: 'errands', who: 'jejen', url: '/errands' } as const
  if (doneAt) {
    if (createdBy !== person.id || doneBy === person.id) return []
    return [
      {
        ...base,
        key: `errand:${id}:done:${doneAt}`,
        title: `Udah beres: ${title}`,
        body: `Dikerjain ${nameOf(doneName)}.`,
        isLasting: true,
        from: new Date(doneAt),
      },
    ]
  }
  if (!isFor(errand, person)) return []
  const asking = { ...base, isUrgent: true, isLasting: true, answers: doneAnswer(id) }
  const given: Message = {
    ...asking,
    key: `errand:${id}:new`,
    title: `${nameOf(createdName)} nitip: ${title}`,
    body: describeDue(errand, now),
    from: new Date(createdAt),
  }
  const dueAt = dueOn && dueTime ? new Date(`${dueOn}T${dueTime}:00+07:00`) : null
  const lateness = dueAt ? now.getTime() - dueAt.getTime() : -1
  const isDue = dueAt && lateness >= 0 && lateness < CATCH_UP_MS
  const isNew = now.getTime() - given.from.getTime() < NEW_FOR_MS
  return [
    ...(isNew && createdBy !== person.id ? [given] : []),
    ...(isDue
      ? [
          {
            ...asking,
            key: `errand:${id}:due:${dueAt.toISOString()}`,
            title,
            body: `Jam ${writeClock(dueAt)}, udah belum?`,
            from: dueAt,
          },
        ]
      : []),
  ]
}

export function errandLines(errands: Errand[], person: PushPerson, now: Date): Lines {
  if (person.muted.includes('errands')) return NO_LINES
  const open = errands
    .filter(({ doneAt }) => !doneAt)
    .map((errand) => ({
      ...errand,
      days: errand.dueOn === null ? null : daysUntil(errand.dueOn, now),
    }))
  const mine = open.filter((errand) => isFor(errand, person))
  const theirs = open.filter(
    ({ createdBy, assignedTo, days }) =>
      createdBy === person.id &&
      assignedTo !== null &&
      assignedTo !== person.id &&
      days !== null &&
      days <= 0,
  )
  const name = nameOf(theirs[0]?.assignedName ?? null)
  return {
    morning: line(
      'Tugas',
      mine
        .filter(({ days }) => days === null || days <= 0)
        .map(({ title, days }) => (days ? `${title} (${inDays(days)})` : title)),
    ),
    evening: [
      ...line(
        'Belum beres',
        mine.filter(({ days }) => days !== null && days <= 0).map(({ title }) => title),
      ),
      ...line(
        'Tugas besok',
        mine.filter(({ days }) => days === 1).map(({ title }) => title),
      ),
      ...line(
        `${name} belum sempat`,
        theirs.map(({ title }) => title),
      ),
    ],
  }
}
