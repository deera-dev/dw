import { expect, test } from 'vitest'
import { completeOuting, knownPlaces, readThings, usualThings } from './outing'

const earlier = (title: string, place: string, minutes: number | null, day: string) => ({
  title,
  place,
  travel_minutes: minutes,
  bring: title === 'Arisan' ? ['Kue'] : [],
  created_at: day,
})
const before = [
  earlier('Arisan', 'Rumah Bu Contoh', 30, '2026-01-01'),
  earlier('Arisan', 'rumah bu contoh', 45, '2026-02-01'),
  earlier('Senam', 'Lapangan', null, '2026-02-02'),
]

test('the way and the things are known from the last time', () => {
  const said = { place: 'Rumah Bu Contoh', travelMinutes: null, bring: [] }
  expect(completeOuting('arisan', said, before)).toEqual({
    place: 'Rumah Bu Contoh',
    travelMinutes: 45,
    bring: ['Kue'],
  })
  expect(completeOuting('Makan', { ...said, bring: ['Payung'] }, before).bring).toEqual([
    'Payung',
  ])
  expect(knownPlaces(before)).toEqual(['Lapangan', 'rumah bu contoh'])
})

test('a new visit gets the usual things, an unknown one none', () => {
  expect(usualThings('Kontrol dokter', 'RS Contoh')).toContain('KTP')
  expect(usualThings('Ketemu teman', null)).toEqual([])
  expect(readThings('KTP, payung dan  payung')).toEqual(['KTP', 'payung'])
})
