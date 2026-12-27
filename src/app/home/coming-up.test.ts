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

const labels = (rows: { label: string; value: string }[]) =>
  rows.map(({ label, value }) => `${value}, ${label}`)

test('shows the two nearest dates and trips of the next two weeks', () => {
  const rows = comingUp(
    [date('Hari jadi', '2020-12-20T01:00:00Z'), date('Jauh', '2020-06-01T01:00:00Z')],
    [trip('Pantai', '2026-12-13'), trip('Gunung', '2026-12-24')],
    '2026-12-10',
  )
  expect(labels(rows)).toEqual(['Pantai, 3 hari lagi', 'Hari jadi, 10 hari lagi'])
})

test('leaves out what is today, past, called off, or has no date', () => {
  const rows = comingUp(
    [date('Hari ini', '2020-12-10T01:00:00Z'), { ...date('x', ''), category: null }],
    [
      trip('Lewat', '2026-12-01'),
      trip('Batal', '2026-12-12', 'batal'),
      trip('Kapan', null),
    ],
    '2026-12-10',
  )
  expect(rows).toEqual([])
})
