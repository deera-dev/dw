import { expect, test } from 'vitest'
import { categorizeBloodPressure } from './blood-pressure'

test.each([
  [119, 79, 'normal'],
  [120, 79, 'meningkat'],
  [130, 79, 'hipertensi_1'],
  [118, 80, 'hipertensi_1'],
  [140, 79, 'hipertensi_2'],
  [118, 90, 'hipertensi_2'],
  [181, 79, 'krisis'],
  [118, 121, 'krisis'],
])('puts %s/%s in the %s category', (systolic, diastolic, category) => {
  expect(categorizeBloodPressure(systolic, diastolic)).toBe(category)
})
