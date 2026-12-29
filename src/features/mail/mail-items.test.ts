import { expect, test } from 'vitest'
import { mailItem, parcel, trip } from '@/test/mail-items'
import { describeItem, groupItems } from './mail-items'

const TODAY = '2026-12-10'

const ids = (items: { id: string }[]) => items.map(({ id }) => id)

test('sorts what came by mail into what it is', () => {
  const groups = groupItems(
    [
      mailItem('later', { day: '2026-12-20' }),
      mailItem('sooner'),
      mailItem('question', { status: 'asking', day: null, choices: [] }),
      mailItem('renewed', { is_automatic: true, day: '2026-12-09' }),
      parcel('parcel'),
      parcel('forgotten', { told_at: '2026-11-20T08:00:00+07:00' }),
      trip('trip'),
      trip('past', { day: '2026-12-09' }),
      mailItem('paid', { status: 'done' }),
      mailItem('old', { status: 'done', told_at: '2026-10-01T08:00:00+07:00' }),
    ],
    TODAY,
  )
  expect(Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, ids(v)]))).toEqual(
    {
      questions: ['question'],
      bills: ['sooner', 'later'],
      parcels: ['parcel'],
      visits: ['trip'],
      finished: ['paid'],
    },
  )
})

test.each([
  [mailItem('a'), 'Jatuh tempo Sabtu, 12 Des'],
  [mailItem('a', { is_estimated: true }), 'Kira-kira Sabtu, 12 Des, ikut bulan lalu'],
  [mailItem('a', { is_automatic: true }), 'Diperpanjang otomatis Sabtu, 12 Des'],
  [mailItem('a', { day: '2026-12-08' }), 'Lewat 2 hari'],
  [mailItem('a', { day: null }), 'Desember 2026 belum ada kabar lunas'],
  [parcel('a'), 'Di jalan'],
  [parcel('a', { pays_cash: true }), 'Di jalan · Siapkan Rp85.000 tunai'],
  [parcel('a', { day: '2026-12-11' }), 'Tiba Besok'],
  [parcel('a', { status: 'done' }), 'Sudah tiba'],
  [trip('a'), 'Senin, 14 Des, 09.30 · Stasiun A'],
  [trip('a', { starts_at: null, place: null }), 'Senin, 14 Des'],
  [trip('a', { status: 'cancelled' }), 'Dibatalkan'],
  [mailItem('a', { status: 'removed' }), 'Dihapus'],
])('says what matters about an item', (item, words) => {
  expect(describeItem(item, TODAY)).toBe(words)
})
