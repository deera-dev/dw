import { expect, test } from 'vitest'
import { dayPartOf, splitByTime } from './day-part'

test.each([
  ['00:30', 'morning'],
  ['10:59', 'morning'],
  ['11:00', 'midday'],
  ['14:59', 'midday'],
  ['15:00', 'afternoon'],
  ['18:59', 'afternoon'],
  ['19:00', 'evening'],
  ['23:59', 'evening'],
])('%s is %s', (time, part) => {
  expect(dayPartOf(new Date(`2026-12-10T${time}:00`))).toBe(part)
})

test('a reminder stays for half an hour, and the rest is in order of time', () => {
  const at = (time: string) => ({ occurs_at: `2026-12-10T${time}:00+07:00` })
  const { ahead, passed } = splitByTime(
    [at('16:00'), at('08:00'), at('11:40'), at('11:20')],
    new Date('2026-12-10T12:00:00+07:00'),
  )
  expect(ahead).toEqual([at('11:40'), at('16:00')])
  expect(passed).toEqual([at('08:00'), at('11:20')])
})
