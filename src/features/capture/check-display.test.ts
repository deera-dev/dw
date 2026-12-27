import { expect, test } from 'vitest'
import { checkDisplay, type LastMeasures, toLogId } from './check-display'
import type { DisplayAnswer } from './display-answer'

const now = new Date('2026-12-27T07:30:00+07:00')

const pressure: DisplayAnswer = {
  kind: 'pressure',
  systolic: 118,
  diastolic: 76,
  pulse: 70,
  isPulseShown: true,
  isClear: true,
}

const nothing: LastMeasures = {
  mine: { weight: null, systolic: null, diastolic: null },
  partner: null,
}

const known: LastMeasures = {
  mine: { weight: 72, systolic: 120, diastolic: 80 },
  partner: { weight: 55 },
}

const check = (display: DisplayAnswer, last = nothing, takenAt = now) =>
  checkDisplay(display, { picture: 'one', takenAt, now, last })

const doubts = (display: DisplayAnswer, last?: LastMeasures) =>
  check(display, last).reading.doubts

const weigh = (kilograms: number | null): DisplayAnswer => ({
  kind: 'weight',
  kilograms,
  isClear: true,
})

test('a sharp display is taken as it stands', () => {
  expect(check(pressure, known)).toEqual({
    entry: { kind: 'pressure', systolic: 118, diastolic: 76, pulse: 70 },
    reading: {
      picture: 'one',
      takenAt: now.toISOString(),
      ownerId: null,
      isNoted: false,
      doubts: [],
    },
  })
  expect(doubts({ ...pressure, pulse: null, isPulseShown: false })).toEqual([])
})

test('a figure that is not sharp or not possible is asked', () => {
  expect(doubts({ ...pressure, systolic: null })).toEqual(['figures'])
  expect(doubts({ ...pressure, pulse: null })).toEqual(['figures'])
  expect(doubts({ ...pressure, isClear: false })).toEqual(['figures'])
  expect(doubts({ ...pressure, systolic: 70, diastolic: 118 })).toEqual(['figures'])
  expect(doubts(weigh(null))).toEqual(['figures'])
})

test('a figure far from the last one is asked, because a digit may be wrong', () => {
  expect(doubts({ ...pressure, systolic: 178 }, known)).toEqual(['figures'])
  expect(doubts(weigh(92), known)).toEqual(['figures'])
  expect(doubts(weigh(73.4), known)).toEqual([])
})

test('a weight that fits the partner asks whose it is', () => {
  expect(doubts(weigh(55.4), known)).toEqual(['owner'])
})

test('an older picture asks when it was taken', () => {
  const lastWeek = new Date('2026-12-20T07:30:00+07:00')
  expect(check(pressure, nothing, lastWeek).reading.doubts).toEqual(['taken'])
})

test('the same picture always gets the same id', () => {
  const id = toLogId('0123456789abcdef01234567')
  expect(id).toMatch(/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-8[\da-f]{3}-[\da-f]{12}$/)
  expect(toLogId('0123456789abcdef01234567')).toBe(id)
})
