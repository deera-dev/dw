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
  needsWater: true,
  lastDrinkAt: null,
  needsExercise: true,
  exerciseHour: null,
  phones: [],
}
const nothing: Facts = { people: [], events: [], pockets: [], meals: [] }

function event(patch: Partial<PushEvent>): PushEvent {
  return {
    id: 1,
    kind: 'transaction',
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
    now,
    { ...person, ...setting.person },
    { ...nothing, ...setting.facts },
    setting.occurrences ?? [],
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
  const facts = { events: [event({ amount: 25_000, title: 'Kopi' })] }
  const vitamin = 'Minum vitamin | Jam 23.30 | /calendar/reminders'
  expect(noticesAt('23:34', { occurrences, facts })).toEqual([vitamin])
  expect(noticesAt('23:34', { occurrences, person: { exactReminders: false } })).toEqual(
    [],
  )
})

const week = [
  occurrence('Sore', '2026-03-10T17:00'),
  occurrence('Pagi', '2026-03-10T08:00', urgent),
  occurrence('Besok', '2026-03-11T08:00'),
  occurrence('Ulang tahun', '2026-03-17T00:00', { category: 'tanggal_penting' }),
  occurrence('Lusa', '2026-03-12T00:00', { category: 'tanggal_penting' }),
  occurrence('Vaksin', '2026-03-11T09:00', { category: 'kontrol_dokter' }),
]

test('sums up today in the morning and tomorrow in the evening', () => {
  expect(noticesAt('07:05', { occurrences: week })).toEqual([
    'Buat hari ini | 08.00 Pagi\n17.00 Sore | /calendar/reminders',
  ])
  expect(noticesAt('20:00', { occurrences: week })).toEqual([
    'Buat besok | 08.00 Besok | /calendar/reminders',
  ])
  expect(noticesAt('20:00', { occurrences: week, person: { summary: false } })).toEqual(
    [],
  )
})

test('dates and appointments come a week, a day and on the day', () => {
  expect(noticesAt('12:00', { occurrences: week })).toEqual([
    'Kabar rumah | Ulang tahun: 7 hari lagi.\nVaksin: Besok. | /calendar',
  ])
})

test('tells what the other person or the bank did, never what you did', () => {
  const events = [event({ direction: 'in', amount: 1_500_000, title: 'Gaji' })]
  expect(noticesAt('12:00', { facts: { events } })).toEqual([
    'Uang masuk Rp1.500.000 | Gaji | /money',
  ])
  const own = events.map((each) => ({ ...each, actor: 'denny' }))
  expect(noticesAt('12:00', { facts: { events: own } })).toEqual([])
})

test('can keep amounts off the lock screen', () => {
  const events = [
    event({ amount: 25_000, title: 'Kopi' }),
    event({ id: 2, kind: 'purchase_asking', amount: 300_000, title: 'Kipas' }),
  ]
  const [notice] = noticesAt('12:00', {
    facts: { events },
    person: { hidesAmounts: true },
  })
  expect(notice).toBe(
    'Kabar uang | Uang keluar: Kopi\nDW mau beli Kipas: Setuju nggak? | /money',
  )
})

test('joins many at once into one per cat', () => {
  const events = [1, 2, 3, 4, 5, 6, 7].map((id) =>
    event({ id, kind: 'shopping', title: `Barang ${id}` }),
  )
  const [notice, ...others] = noticesAt('12:00', { facts: { events } })
  expect(others).toEqual([])
  expect(notice).toMatch(/^Kabar rumah \| .*Barang 5\ndan 2 lagi \| \/meals\/shopping$/s)
})

test('a switched off kind stays silent', () => {
  const events = [event({ amount: 25_000 })]
  expect(noticesAt('12:00', { facts: { events }, person: { muted: ['money'] } })).toEqual(
    [],
  )
})

const pocket = {
  id: 'food',
  month: '2026-03',
  name: 'Makan',
  kind: 'spending',
  planned: 1_000_000,
  spent: 0,
  dueOn: null,
}

test.each([
  [{ spent: 700_000 }, []],
  [{ spent: 800_000 }, ['Uang Makan tinggal dikit']],
  [{ spent: 1_000_000 }, ['Hsss, uang Makan habis']],
  [{ kind: 'bill', dueOn: '2026-03-13' }, ['Makan jatuh tempo 3 hari lagi']],
  [{ kind: 'bill', dueOn: '2026-03-10' }, ['Makan jatuh tempo hari ini']],
  [{ kind: 'bill', dueOn: '2026-03-12' }, []],
  [{ kind: 'bill', dueOn: '2026-03-10', spent: 5 }, []],
])('a pocket %o says %o', (patch, titles) => {
  const notices = noticesAt('12:00', { facts: { pockets: [{ ...pocket, ...patch }] } })
  expect(notices.map((notice) => notice.split(' | ')[0])).toEqual(titles)
})

const listening = { muted: [] }

test('menu, movement and water come at their own hours', () => {
  const meals = [
    { type: 'malam', title: 'Soto' },
    { type: 'sarapan', title: 'Bubur' },
  ]
  const quenched = { ...listening, needsWater: false }
  expect(noticesAt('09:30', { person: quenched, facts: { meals } })).toEqual([
    'Menu hari ini | Sarapan: Bubur\nMalam: Soto | /meals',
  ])
  expect(noticesAt('15:30', { person: quenched })).toEqual([
    'Malam ini makan apa? | Menunya belum ada. Mau aku pilihin? | /meals',
  ])
  expect(noticesAt('18:30', { person: { ...quenched, needsWater: false } })).toEqual([
    'Waktunya gerak | Gerakannya udah aku siapin. | /health/exercise',
  ])
  expect(noticesAt('10:30', { person: { ...listening, muted: ['menu'] } })).toEqual([
    'Minum dulu yuk |  | /',
  ])
  const drank = { ...listening, lastDrinkAt: '2026-03-10T10:00:00+07:00' }
  expect(noticesAt('10:30', { person: drank })).toEqual([])
})

test('looks as far ahead as the dates it mentions', () => {
  expect(searchWindow(new Date('2026-03-10T07:05:00+07:00'))).toEqual({
    from: '2026-03-09T23:50:00.000Z',
    to: '2026-03-17T17:00:00.000Z',
  })
})
