import type { Facts, Occurrence, PushEvent, PushPerson, PushPocket } from './facts.ts'

export const person: PushPerson = {
  id: 'denny',
  name: 'denny',
  exactReminders: true,
  summary: true,
  muted: [],
  quietFrom: '22:00',
  quietTo: '06:00',
  hidesAmounts: false,
  tracksWater: false,
  needsWater: true,
  lastDrinkAt: null,
  needsExercise: false,
  exerciseHour: null,
  phones: [],
}

export function occurrence(title: string, at: string, category = 'umum'): Occurrence {
  return {
    reminder_id: title,
    title,
    category,
    is_urgent: false,
    occurs_at: `2026-03-${at}:00+07:00`,
  }
}

export function pocket(name: string, patch: Partial<PushPocket>): PushPocket {
  return {
    id: name,
    month: '2026-03',
    name,
    kind: 'spending',
    planned: 1_000_000,
    spent: 0,
    dueOn: null,
    isUsedToday: false,
    ...patch,
  }
}

export function event(patch: Partial<PushEvent>): PushEvent {
  return {
    id: 1,
    kind: 'shopping',
    ref: 'ref',
    actor: 'wulan',
    actorName: 'wulan',
    at: '2026-03-10T12:00:00+07:00',
    ...patch,
  }
}

export const occurrences = [
  occurrence('Senam', '10T17:00'),
  occurrence('Vitamin', '10T08:00'),
  occurrence('Vaksin', '11T09:00'),
  occurrence('Ulang tahun Wulan', '17T00:00', 'tanggal_penting'),
]

export const full: Facts = {
  people: [],
  events: [
    event({ title: 'Telur' }),
    event({ id: 2, kind: 'note' }),
    event({ id: 3, kind: 'trip', title: 'Bandung', actor: 'denny' }),
    event({ id: 4, title: 'Lama', at: '2026-03-09T18:00:00+07:00' }),
  ],
  pockets: [
    pocket('Makan', { spent: 700_000, isUsedToday: true }),
    pocket('Jajan', { spent: 900_000 }),
    pocket('Hadiah', { spent: 100_000 }),
    pocket('Bensin', { spent: 1_100_000 }),
    pocket('Listrik', { kind: 'bill', dueOn: '2026-03-11' }),
    pocket('Internet', { kind: 'bill', dueOn: '2026-03-13' }),
    pocket('Sewa', { kind: 'bill', dueOn: '2026-03-10', spent: 5 }),
  ],
  meals: [
    { date: '2026-03-10', type: 'malam', title: 'Soto' },
    { date: '2026-03-10', type: 'sarapan', title: 'Bubur' },
    { date: '2026-03-11', type: 'siang', title: 'Rawon' },
  ],
  today: { spent: 250_000, received: 1_000_000, count: 3, isChecked: false },
  largeAmount: 500_000,
  reviewsLeft: 2,
  shoppingLeft: 5,
}

export const empty: Facts = {
  ...full,
  events: [],
  pockets: [],
  meals: [],
  today: { spent: 0, received: 0, count: 0, isChecked: false },
  reviewsLeft: 0,
  shoppingLeft: 0,
}
