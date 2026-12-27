import type { Tables } from '../../shared/types/database'
import { describeStay, isDriving } from './stayStatus'

const home = {
  category: 'rumah',
  latitude: 0,
  longitude: 0,
} as Tables<'saved_places'>

function location(patch: Partial<Tables<'locations'>>) {
  return {
    latitude: 1,
    longitude: 1,
    speed_mps: null,
    arrived_at: '2026-03-09T21:00:00+07:00',
    ...patch,
  } as Tables<'locations'>
}

const morning = new Date('2026-03-10T05:00:00+07:00').getTime()

test('recognises home within 150 metres', () => {
  expect(
    describeStay(location({ latitude: 0.001, longitude: 0 }), [home], morning).text,
  ).toBe('Di rumah')
})

test('recognises a likely overnight stay', () => {
  expect(describeStay(location({}), [home], morning).text).toBe('Kemungkinan menginap')
})

test('does not call a long daytime stop an overnight stay', () => {
  expect(
    describeStay(location({ arrived_at: '2026-03-09T13:00:00+07:00' }), [home], morning)
      .text,
  ).toBe('Di sini')
})

test('tells driving from walking by speed', () => {
  expect(isDriving(location({ speed_mps: 8 }))).toBe(true)
  expect(isDriving(location({ speed_mps: 2 }))).toBe(false)
  expect(isDriving(null)).toBe(false)
})
