import { expect, test } from 'vitest'
import { usualPart } from './use-exercise-row'

const at = (hour: number) => new Date(2026, 11, 10, hour).toISOString()

test('goes by the hour they usually exercise, whatever the odd day out', () => {
  expect(usualPart([at(6), at(20), at(7)])).toBe('morning')
  expect(usualPart([at(17), at(18), at(6)])).toBe('afternoon')
  expect(usualPart([])).toBe('afternoon')
})
