import { formatMl, glassesToMl } from './hydration'

test('counts a glass as 250 ml', () => {
  expect(glassesToMl(3)).toBe(750)
})

test.each([
  [750, '750 ml'],
  [1000, '1 L'],
  [1250, '1.3 L'],
])('writes %s ml as %s', (ml, text) => {
  expect(formatMl(ml)).toBe(text)
})
