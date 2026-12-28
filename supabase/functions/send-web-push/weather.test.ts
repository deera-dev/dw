import { afterEach, expect, test, vi } from 'vitest'
import { occurrence, person } from './letter-sample.ts'
import { planPersonal } from './personal-messages.ts'
import { askRain, needsWeather, rainLines, readRain } from './weather.ts'

const at = (time: string) => new Date(`2026-03-${time}:00+07:00`)
const hour = (time: string) => ({
  from: new Date(at(time).getTime() - 3_600_000),
  until: at(time),
})
const forecast = (hours: [string, number | null, number | null][]) => ({
  hourly: {
    time: hours.map(([time]) => at(time).getTime() / 1000),
    precipitation_probability: hours.map(([, chance]) => chance),
    precipitation: hours.map(([, , millimetres]) => millimetres),
  },
})
const nothing = { errands: [], facts: [], outings: [], trips: [], area: null }

afterEach(() => vi.unstubAllGlobals())

test('only likely and real rain counts, over the hour before its mark', () => {
  const read = readRain(
    forecast([
      ['10T15:00', 90, 0.1],
      ['10T16:00', 60, 0.5],
      ['10T17:00', 40, 5],
      ['10T18:00', null, null],
    ]),
  )
  expect(read).toEqual([hour('10T16:00')])
})

test('the hours are said once, with a gap told as now and then', () => {
  const say = (...times: string[]) =>
    rainLines(times.map(hour), at('10T07:00'), at('10T21:00'))
  expect(say('10T06:00', '10T16:00', '10T17:00', '10T23:00')).toEqual([
    'Kemungkinan hujan: jam 15.00 sampai 17.00, bawa payung (Open-Meteo.com)',
  ])
  expect(say('10T12:00', '10T18:00')).toEqual([
    'Kemungkinan hujan: sesekali antara jam 11.00 sampai 18.00, bawa payung (Open-Meteo.com)',
  ])
  expect(say()).toEqual([])
})

test('the evening tells about tomorrow morning, the departure about the way', () => {
  const rain = [hour('11T08:00'), hour('11T16:00')]
  const outings = [{ reminderId: 'Arisan', place: null, travelMinutes: 45, bring: [] }]
  const plan = (now: string, start: string) =>
    planPersonal(at(now), { ...nothing, outings }, [occurrence('Arisan', start)], rain)
  expect(plan('10T20:00', '11T09:00').lines(person).evening).toContain(
    'Kemungkinan hujan: jam 07.00 sampai 08.00, bawa payung (Open-Meteo.com)',
  )
  expect(plan('11T07:40', '11T08:30').messages(person)[0]?.body).toContain('bawa payung')
  expect(plan('11T09:05', '11T10:00').messages(person)[0]?.body).toBe('Arisan jam 10.00.')
})

test('it is asked for the letters and a departure only', () => {
  expect(needsWeather(at('10T07:05'), false)).toBe(true)
  expect(needsWeather(at('10T20:59'), false)).toBe(true)
  expect(needsWeather(at('10T13:00'), false)).toBe(false)
  expect(needsWeather(at('10T13:00'), true)).toBe(true)
})

test('only a rounded area leaves, once per half hour, and silence is no rain', async () => {
  const ask = vi.fn().mockRejectedValueOnce(new Error('slow'))
  vi.stubGlobal('fetch', ask)
  const area = { latitude: -7.7956, longitude: 110.3695 }
  expect(await askRain(at('10T07:00'), area)).toEqual([])
  ask.mockResolvedValue(Response.json(forecast([['10T16:00', 80, 2]])))
  expect(await askRain(at('10T07:01'), area)).toEqual([hour('10T16:00')])
  await askRain(at('10T07:20'), area)
  expect(ask).toHaveBeenCalledTimes(2)
  const address = new URL(ask.mock.calls[1]?.[0])
  expect(address.searchParams.get('latitude')).toBe('-7.8')
  expect(address.searchParams.get('longitude')).toBe('110.4')
  expect(address.href).not.toMatch(/7956|3695/)
})
