import { expect, test } from 'vitest'
import type { Plan } from './api'
import { orderPlans, quietDays } from './plan-order'

function plan(id: string, status: string, date: string | null, created = '2026-01-01') {
  return {
    id,
    status,
    planned_date: date,
    created_at: `${created}T08:00:00+07:00`,
  } as Plan
}

test('puts the nearest trip first and what is over last', () => {
  const plans = [
    plan('old', 'selesai', '2025-05-01'),
    plan('recent', 'selesai', '2026-01-01'),
    plan('someday', 'rencana', null),
    plan('next', 'rencana', '2026-04-01'),
    plan('called-off', 'batal', '2026-02-01'),
  ]
  expect(orderPlans(plans).map(({ id }) => id)).toEqual([
    'next',
    'someday',
    'recent',
    'old',
    'called-off',
  ])
})

test('notices when nothing was planned for two months', () => {
  const plans = [plan('a', 'selesai', null, '2026-01-01'), plan('b', 'rencana', null)]
  expect(quietDays(plans, '2026-03-02')).toBe(60)
  expect(quietDays(plans, '2026-02-20')).toBeNull()
  expect(quietDays([], '2026-02-20')).toBeNull()
})
