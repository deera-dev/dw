import { expect, test } from 'vitest'
import { matchesText, resemblesText } from './match-text'

test.each([
  ['Bayar internet', 'inter', true],
  ['Bayar internet', 'internet bayar', true],
  ['Soto ayam', 'soto sapi', false],
  ['Belanja Rp85.000', '85.000', true],
  ['Soto ayam', '  ', true],
])('%s found with %s: %s', (text, query, isFound) => {
  expect(matchesText(text, query)).toBe(isFound)
})

test.each([
  ['Bayar internet', 'intrenet', true],
  ['Bayar internet', 'internt', true],
  ['Tempe goreng', 'tenpe', true],
  ['Tempe goreng', 'ikan', false],
  ['Belanja 85000', '85001', false],
])('%s guessed from %s: %s', (text, query, isFound) => {
  expect(resemblesText(text, query)).toBe(isFound)
})
