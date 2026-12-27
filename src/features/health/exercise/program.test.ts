import { expect, test } from 'vitest'
import { currentPhase, describeAmount, estimateMinutes, weeklyProgram } from './program'

const now = new Date('2026-03-29T08:00:00+07:00')

test.each([
  [null, 0],
  ['2026-03-28T08:00:00+07:00', 0],
  ['2026-03-15T08:00:00+07:00', 1],
  ['2026-03-01T08:00:00+07:00', 2],
  ['2025-01-01T08:00:00+07:00', 3],
])('someone who started on %s is in phase %i', (start, phase) => {
  expect(currentPhase(start, now)).toBe(phase)
})

test('every day opens with a warm-up and ends with a cool-down', () => {
  const week = weeklyProgram('normal', 'pria', 0)
  expect(week).toHaveLength(7)
  for (const day of week) {
    expect(day.at(0)?.activity).toMatch(/^Pemanasan/)
    expect(day.at(-1)?.activity).toMatch(/^Pendinginan/)
  }
})

test('grows with the phase', () => {
  const pushUps = (phase: number) => weeklyProgram('normal', 'pria', phase)[0]?.[1]
  expect(pushUps(0)).toMatchObject({ activity: 'Push-up', sets: 3, count: 12 })
  expect(pushUps(3)).toMatchObject({ activity: 'Push-up', sets: 3, count: 18 })
})

test('uses gentler moves for the heavier categories', () => {
  expect(weeklyProgram('obesitas_1', 'pria', 0)[2]?.[1]).toMatchObject({
    activity: 'Jalan cepat di tempat',
    unit: 'langkah',
  })
})

test('describes an exercise and estimates its minutes', () => {
  const squats = { activity: 'Squat', sets: 3, count: 12, pictures: [] }
  expect(describeAmount({ ...squats, unit: 'kali' })).toBe('3 set, 12 kali')
  expect(describeAmount({ ...squats, unit: 'detik', isHeld: true })).toBe(
    '3 set, tahan 12 detik',
  )
  expect(estimateMinutes({ ...squats, unit: 'kali' })).toBe(2)
  expect(estimateMinutes({ ...squats, unit: 'langkah' })).toBe(1)
})

test('shows the pictures of the gentler move, or none when none fits', () => {
  const pushUps = weeklyProgram('obesitas_1', 'pria', 0)[0]?.[1]
  expect(pushUps?.pictures).toEqual(['knee-push-up'])
  expect(weeklyProgram('obesitas_1', 'pria', 0)[2]?.[1]?.pictures).toEqual([])
  expect(weeklyProgram('normal', 'pria', 0)[2]?.[1]?.pictures).toEqual(['jumping-jack'])
})
