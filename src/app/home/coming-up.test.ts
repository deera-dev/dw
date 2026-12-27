import { expect, test } from 'vitest'
import { comingUp } from './coming-up'

const date = (id: string, start_at: string) => ({
  id,
  title: id,
  category: 'tanggal_penting',
  start_at,
})

const trip = (id: string, planned_date: string | null, status = 'rencana') => ({
  id,
  destination: id,
  planned_date,
  status,
})

const visit = (title: string, occurs_at: string) => ({
  reminder_id: title,
  title,
  category: 'kontrol_dokter',
  occurs_at,
})

const labels = (rows: { label: string; value: string }[]) =>
  rows.map(({ label, value }) => `${value}, ${label}`)

test('shows the nearest dates, trips and visits, each visit once', () => {
  const rows = comingUp(
    {
      reminders: [
        date('Hari jadi', '2020-12-20T01:00:00Z'),
        date('Jauh', '2020-06-01T01:00:00Z'),
      ],
      trips: [trip('Pantai', '2026-12-13'), trip('Gunung', '2026-12-25')],
      occurrences: [
        visit('Kontrol', '2026-12-18T02:00:00Z'),
        visit('Kontrol', '2026-12-15T02:00:00Z'),
        { ...visit('Vitamin', '2026-12-11T02:00:00Z'), category: 'obat' },
      ],
    },
    '2026-12-10',
  )
  expect(labels(rows)).toEqual([
    'Pantai, 3 hari lagi',
    'Kontrol, 5 hari lagi',
    'Hari jadi, 10 hari lagi',
  ])
})

test('leaves out what is today, past, called off, or has no date', () => {
  const rows = comingUp(
    {
      reminders: [
        date('Hari ini', '2020-12-10T01:00:00Z'),
        { ...date('x', ''), category: null },
      ],
      trips: [
        trip('Lewat', '2026-12-01'),
        trip('Batal', '2026-12-12', 'batal'),
        trip('Kapan', null),
      ],
      occurrences: [visit('Nanti sore', '2026-12-10T09:00:00Z')],
    },
    '2026-12-10',
  )
  expect(rows).toEqual([])
})

test('leaves tomorrow to its own list in the evening, except a trip', () => {
  const from = {
    reminders: [date('Hari jadi', '2020-12-11T01:00:00Z')],
    trips: [trip('Pantai', '2026-12-11')],
    occurrences: [visit('Kontrol', '2026-12-11T02:00:00Z')],
  }
  expect(comingUp(from, '2026-12-10')).toHaveLength(3)
  expect(labels(comingUp(from, '2026-12-10', true))).toEqual(['Pantai, 1 hari lagi'])
})
