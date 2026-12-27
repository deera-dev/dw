import { expect, test } from 'vitest'
import { hasUnknownFigure } from './check-figures'

const known = [
  '{"spent":"Rp640.000","difference":"lebih Rp230.000","day":"Besok (2026-12-28)"}',
  '{"time":"09.00","value":"70,5 kg"}',
  'ingetin kontrol jam 10',
]

test.each([
  'Makan di luar Rp640.000, lebih Rp230.000 dari biasanya.',
  'Lebih 230 ribu.',
  'Besok ada 2, yang pertama jam 09.00 sama jam 10.00.',
  'Beratmu 70,5 kg per 28 Desember 2026.',
  'Hsss, makan di luar.',
])('%s is known', (said) => expect(hasUnknownFigure([said], known)).toBe(false))

test.each([
  'Totalnya Rp870.000.',
  'Sekitar 650 ribu.',
  'Naik 56 persen.',
  'Sisa Rp5.',
  'Beratmu 71,5 kg.',
  'Jam 11.30.',
])('%s is not', (said) => expect(hasUnknownFigure([said], known)).toBe(true))
