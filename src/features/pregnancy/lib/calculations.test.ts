import { computeCycleInfo, computePregnancyInfo } from './calculations'

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 2, 10, 6) })
})

afterEach(() => {
  jest.useRealTimers()
})

test('finds the cycle day and the next dates', () => {
  expect(computeCycleInfo(new Date(2026, 2, 1), 28)).toEqual({
    cycleDay: 10,
    nextPeriodDate: new Date(2026, 2, 29),
    ovulationDate: new Date(2026, 2, 15),
    fertileWindowStart: new Date(2026, 2, 10),
    fertileWindowEnd: new Date(2026, 2, 16),
    daysUntilNextPeriod: 19,
  })
})

test('moves on to the current cycle when the last date is old', () => {
  expect(computeCycleInfo(new Date(2026, 0, 1), 30)).toMatchObject({
    cycleDay: 9,
    nextPeriodDate: new Date(2026, 3, 1),
  })
})

test('counts the weeks and the due date 280 days after the start', () => {
  expect(computePregnancyInfo(new Date(2025, 11, 1))).toEqual({
    weeksPregnant: 14,
    daysIntoWeek: 1,
    dueDate: new Date(2026, 8, 7),
    daysUntilDue: 181,
    trimester: 2,
  })
})
