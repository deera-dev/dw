import { expect, test } from 'vitest'
import type { Facts, Occurrence, PushEvent, PushPerson } from './facts.ts'
import { joinMessages } from './message.ts'
import { planFor } from './plan.ts'
import { searchWindow } from './reminder-messages.ts'

const person: PushPerson = {
  id: 'denny',
  name: 'denny',
  exactReminders: true,
  summary: true,
  muted: ['menu', 'exercise', 'water'],
  quietFrom: '22:00',
  quietTo: '06:00',
  hidesAmounts: false,
  tracksWater: true,
  needsWater: true,
  lastDrinkAt: null,
  needsExercise: true,
  exerciseHour: null,
  phones: [],
}
const nothing: Facts = {
  people: [],
  events: [],
  pockets: [],
  meals: [],
  today: { spent: 0, received: 0, count: 0, isChecked: false },
  largeAmount: 500_000,
  reviewsLeft: 0,
  shoppingLeft: 0,
}

function event(patch: Partial<PushEvent>): PushEvent {
  return {
    id: 1,
    kind: 'transaction',
    ref: 'ref',
    actor: null,
    actorName: null,
    at: '2026-03-10T11:59:00+07:00',
    ...patch,
  }
}

function occurrence(title: string, at: string, patch: Partial<Occurrence> = {}) {
  return {
    reminder_id: title,
    title,
    category: 'umum',
    is_urgent: false,
    occurs_at: `${at}:00+07:00`,
    ...patch,
  }
}

type Setting = {
  person?: Partial<PushPerson>
  facts?: Partial<Facts>
  occurrences?: Occurrence[]
}

function noticesAt(clock: string, setting: Setting = {}) {
  const now = new Date(`2026-03-10T${clock}:00+07:00`)
  const messages = planFor(
    { ...person, ...setting.person },
    {
      now,
      facts: { ...nothing, ...setting.facts },
      occurrences: setting.occurrences ?? [],
    },
  )
  return joinMessages(messages).map(({ notice: { title, body, url } }) =>
    [title, body, url].join(' | '),
  )
}

const urgent = { is_urgent: true }

test('an exact reminder rings alone at its time, also in quiet hours', () => {
  const occurrences = [
    occurrence('Minum vitamin', '2026-03-10T23:30', urgent),
    occurrence('Telat', '2026-03-10T23:10', urgent),
    occurrence('Nanti', '2026-03-10T23:40', urgent),
  ]
  const facts = { events: [event({ amount: 900_000, title: 'Kopi' })] }
  const vitamin = 'Minum vitamin | Jam 23.30 | /calendar/reminders'
  expect(noticesAt('23:34', { occurrences, facts })).toEqual([vitamin])
  expect(noticesAt('23:34', { occurrences, person: { exactReminders: false } })).toEqual(
    [],
  )
})

test('tells money that comes in and large spending, never what you did', () => {
  const events = [
    event({ direction: 'in', amount: 150_000, title: 'Gaji' }),
    event({ id: 2, direction: 'out', amount: 25_000, title: 'Kopi' }),
    event({ id: 3, direction: 'out', amount: 500_000, title: 'Kipas' }),
  ]
  expect(noticesAt('12:00', { facts: { events } })).toEqual([
    'Kabar uang | Uang masuk Rp150.000: Gaji\nUang keluar Rp500.000: Kipas | /money',
  ])
  const own = events.map((each) => ({ ...each, actor: 'denny' }))
  expect(noticesAt('12:00', { facts: { events: own } })).toEqual([])
  expect(noticesAt('12:00', { facts: { events }, person: { muted: ['money'] } })).toEqual(
    [],
  )
})

test('small news waits for the morning and the evening', () => {
  const kinds = ['transfer', 'shopping', 'meal', 'reminder', 'trip', 'note'] as const
  const events = kinds.map((kind, id) => event({ id, kind, title: 'Contoh' }))
  expect(noticesAt('12:00', { facts: { events } })).toEqual([])
})

test('a question stands alone and opens itself, with its answers', () => {
  const events = [
    event({ id: 1, direction: 'in', amount: 150_000, title: 'Gaji' }),
    event({ id: 2, kind: 'review', ref: 'entry-1', amount: 25_000, title: 'KOPI' }),
    event({ id: 3, kind: 'purchase_asking', ref: 'buy-1', title: 'Kipas' }),
  ]
  const facts = { ...nothing, events }
  const now = new Date('2026-03-10T12:00:00+07:00')
  const [review, asking] = joinMessages(planFor(person, { now, facts, occurrences: [] }))
  expect(review?.notice).toMatchObject({
    title: 'Yang ini masuk ke mana?',
    body: 'KOPI, Rp25.000',
    url: '/money/question?entry=entry-1',
  })
  expect(asking?.notice).toMatchObject({
    title: 'DW mau beli Kipas',
    url: '/money/question?purchase=buy-1',
    answers: [
      { label: 'Setuju', kind: 'purchase', ref: 'buy-1', answer: 'yes' },
      { label: 'Belum dulu', kind: 'purchase', ref: 'buy-1', answer: 'no' },
    ],
  })
})

test('many questions at once become one', () => {
  const events = [1, 2, 3, 4].map((id) =>
    event({ id, kind: 'review', ref: `entry-${id}`, amount: id * 1000 }),
  )
  const [notice, ...others] = noticesAt('12:00', { facts: { events } })
  expect(others).toEqual([])
  expect(notice).toMatch(/\| \/money\/review$/)
})

const pocket = {
  id: 'food',
  month: '2026-03',
  name: 'Makan',
  kind: 'spending',
  planned: 1_000_000,
  spent: 0,
  dueOn: null,
  isUsedToday: false,
}

test.each([
  [{ spent: 700_000 }, []],
  [{ spent: 800_000 }, ['Uang Makan tinggal dikit']],
  [{ spent: 1_000_000 }, ['Hsss, uang Makan habis']],
  [{ kind: 'bill', dueOn: '2026-03-13' }, []],
  [{ kind: 'bill', dueOn: '2026-03-10' }, ['Makan udah dibayar?']],
  [{ kind: 'bill', dueOn: '2026-03-09' }, ['Makan udah dibayar?']],
  [{ kind: 'bill', dueOn: '2026-03-10', spent: 5 }, []],
])('a pocket %o says %o', (patch, titles) => {
  const notices = noticesAt('12:00', { facts: { pockets: [{ ...pocket, ...patch }] } })
  expect(notices.map((notice) => notice.split(' | ')[0])).toEqual(titles)
})

test('movement and water come at their own hours, only for whoever uses them', () => {
  const listening = { muted: [], exerciseHour: 18 }
  const exercise = 'Waktunya gerak | Gerakannya udah aku siapin. | /health/exercise'
  expect(noticesAt('18:30', { person: listening })).toEqual([exercise])
  expect(noticesAt('18:30', { person: { ...listening, exerciseHour: null } })).toEqual([])
  expect(noticesAt('11:30', { person: listening })).toEqual(['Minum dulu yuk |  | /'])
  expect(noticesAt('11:30', { person: { ...listening, tracksWater: false } })).toEqual([])
  const drank = { ...listening, lastDrinkAt: '2026-03-10T11:00:00+07:00' }
  expect(noticesAt('11:30', { person: drank })).toEqual([])
})

test('looks as far ahead as the dates it mentions', () => {
  expect(searchWindow(new Date('2026-03-10T07:05:00+07:00'))).toEqual({
    from: '2026-03-09T23:50:00.000Z',
    to: '2026-03-17T17:00:00.000Z',
  })
})
