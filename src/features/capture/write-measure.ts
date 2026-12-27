import { formatDecimal } from '@/shared/format'
import type { Measure } from './check-display'

export function writeMeasure(measure: Measure): string {
  if (measure.kind === 'weight') return `berat ${formatDecimal(measure.kilograms)} kg`
  const { systolic, diastolic, pulse } = measure
  return `tensi ${systolic}/${diastolic}${pulse ? ` nadi ${pulse}` : ''}`
}
