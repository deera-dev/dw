import { expect, test } from 'vitest'
import type { Measure } from './check-display'
import { readBody } from './read-body'
import { writeMeasure } from './write-measure'

const measures: Measure[] = [
  { kind: 'pressure', systolic: 118, diastolic: 76, pulse: 70 },
  { kind: 'pressure', systolic: 118, diastolic: 76, pulse: null },
  { kind: 'weight', kilograms: 55.4 },
]

test.each(measures)('a reading left as a note can be read back', (measure) => {
  expect(readBody(writeMeasure(measure))).toEqual(measure)
})
