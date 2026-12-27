import { expect, test } from 'vitest'
import { type Occurrence, planMessages, searchWindow } from './plan.ts'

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

const urgent = { is_urgent: true }
const importantDate = { category: 'tanggal_penting' }

test('sends an urgent reminder at its time and forgives a late run', () => {
  const reminders = [
    occurrence('Minum vitamin', '2026-03-10T09:30', urgent),
    occurrence('Telat', '2026-03-10T09:10', urgent),
    occurrence('Nanti', '2026-03-10T09:40', urgent),
    occurrence('Santai', '2026-03-10T09:30'),
  ]
  expect(planMessages(new Date('2026-03-10T09:34:00+07:00'), reminders)).toEqual([
    {
      key: 'reminder:Minum vitamin:2026-03-10T02:30:00.000Z',
      audience: 'notify_urgent',
      title: 'Minum vitamin',
      body: 'Jam 09.30',
      url: '/calendar/reminders',
    },
  ])
})

const week = [
  occurrence('Sore', '2026-03-10T17:00'),
  occurrence('Pagi', '2026-03-10T08:00'),
  occurrence('Besok', '2026-03-11T08:00'),
  occurrence('Ulang tahun', '2026-03-17T08:00', importantDate),
  occurrence('Lusa', '2026-03-12T08:00', importantDate),
  occurrence('Peringatan', '2026-03-11T08:00', importantDate),
]

test('sums up today in the morning, with the important dates that are near', () => {
  expect(planMessages(new Date('2026-03-10T07:05:00+07:00'), week)).toMatchObject([
    {
      audience: 'notify_digest',
      title: 'Buat hari ini',
      body: '08.00 Pagi\n17.00 Sore\nPeringatan, besok\nUlang tahun, seminggu lagi',
    },
  ])
})

test('sums up tomorrow in the evening', () => {
  expect(planMessages(new Date('2026-03-10T20:00:00+07:00'), week)).toMatchObject([
    { title: 'Buat besok', body: '08.00 Besok\nPeringatan, besok' },
  ])
})

test('stays quiet outside those hours and when there is nothing to tell', () => {
  expect(planMessages(new Date('2026-03-10T07:20:00+07:00'), week)).toEqual([])
  expect(planMessages(new Date('2026-03-10T07:00:00+07:00'), [])).toEqual([])
})

test('looks from a little earlier until the end of the seventh day', () => {
  expect(searchWindow(new Date('2026-03-10T07:00:00+07:00'))).toEqual({
    from: '2026-03-09T23:45:00.000Z',
    to: '2026-03-17T17:00:00.000Z',
  })
})
