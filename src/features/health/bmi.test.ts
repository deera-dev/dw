import { expect, test } from 'vitest'
import { calculateBmi, categorizeBmi, idealWeightRangeKg } from './bmi'

test('divides weight by height in metres squared', () => {
  expect(calculateBmi(65, 170)).toBeCloseTo(22.49, 2)
})

test.each([
  [18.4, 'kurus'],
  [18.5, 'normal'],
  [23, 'berisiko'],
  [25, 'obesitas_1'],
  [30, 'obesitas_2'],
])('puts a BMI of %s in the %s category', (bmi, category) => {
  expect(categorizeBmi(bmi)).toBe(category)
})

test('gives the ideal weight range for a height', () => {
  expect(idealWeightRangeKg(170)).toEqual({ min: 53.5, max: 66.2 })
})
