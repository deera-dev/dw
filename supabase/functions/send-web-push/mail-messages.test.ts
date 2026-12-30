import { expect, test } from 'vitest'
import type { PushPerson } from './facts.ts'
import { type MailFacts, planMail } from './mail-messages.ts'

const person = { hidesAmounts: false, muted: [] as string[] } as PushPerson
const mail: MailFacts = {
  bills: [],
  parcels: { underway: 2, cash: 85_000, arrivedToday: 1 },
  questions: 1,
  visits: [
    {
      id: 'train',
      kind: 'trip',
      title: 'Kereta ke B',
      startsAt: '2026-12-28T03:00:00Z',
      place: 'Stasiun A',
    },
    { id: 'show', kind: 'event', title: 'Konser', startsAt: null, place: null },
  ],
}
const at = (clock: string) => new Date(`2026-12-28T${clock}:00+07:00`)

test('says it two hours before, not earlier and not after', () => {
  const titles = (clock: string) =>
    planMail(at(clock), mail)
      .messages(person)
      .map(({ title, body }) => [title, body])
  expect(titles('07:59')).toEqual([])
  expect(titles('08:00')).toEqual([
    ['Sebentar lagi: Kereta ke B', 'Jam 10.00, Stasiun A'],
  ])
  expect(titles('10:00')).toEqual([])
})

test('parcels and questions are lines of the letters', () => {
  const { lines } = planMail(at('07:00'), mail)
  expect(lines(person)).toEqual({
    morning: [
      'Paket: siapin Rp85.000 buat bayar di tempat',
      'Dari email: 1 yang tanggalnya perlu kamu pilih',
    ],
    evening: ['Paket: 1 sampai hari ini'],
  })
  expect(lines({ ...person, hidesAmounts: true }).morning[0]).not.toContain('Rp')
})
