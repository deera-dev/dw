import { expect, test } from 'vitest'
import type { Location, Place } from './api'
import { describeWhereabouts, knownLocation, togetherSince } from './whereabouts'

const now = new Date('2026-03-10T07:00:00+07:00')

function location(patch: Partial<Location> = {}): Location {
  return {
    profile_id: 'first',
    latitude: -6.2,
    longitude: 106.8,
    speed_mps: null,
    is_sharing: true,
    arrived_at: '2026-03-10T06:00:00+07:00',
    updated_at: '2026-03-10T06:55:00+07:00',
    ...patch,
  }
}

function place(name: string, category: string, latitude: number): Place {
  return { name, category, latitude, longitude: 106.8 } as Place
}

const places = [place('Rumah', 'rumah', -6.2), place('Kopi Pojok', 'resto_cafe', -6.3)]

test.each([
  ['Di rumah', location()],
  ['Di Kopi Pojok', location({ latitude: -6.3005 })],
  ['Di jalan', location({ speed_mps: 12 })],
  ['Belum pindah', location({ latitude: -6.5 })],
  [
    'Kemungkinan menginap',
    location({ latitude: -6.5, arrived_at: '2026-03-09T21:00:00+07:00' }),
  ],
])('says "%s"', (text, position) => {
  expect(describeWhereabouts(position, places, now)).toBe(text)
})

test('knows since when they are together', () => {
  const later = location({ arrived_at: '2026-03-10T06:30:00+07:00' })
  expect(togetherSince(location(), later)).toEqual(new Date('2026-03-10T06:30:00+07:00'))
  expect(togetherSince(location(), location({ latitude: -6.5 }))).toBeNull()
})

test('does not trust the empty position of someone who never shared', () => {
  expect(knownLocation(location({ latitude: 0, longitude: 0 }))).toBeNull()
  expect(knownLocation(undefined)).toBeNull()
  expect(knownLocation(location())).not.toBeNull()
})
