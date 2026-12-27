import { AMOUNT_PATTERN, readAmount } from './amount'

const AMOUNTS = new RegExp(AMOUNT_PATTERN, 'gi')
const NUMBERS = /\d+(?:[.,]\d+)?/g
const SPOKEN_AMOUNT =
  /\b(?:\w*(?:ratus|ribu|juta)|cepek|gopek|seceng|goceng|ceban|gocap|cepekceng)\b/i

export function saysAmount(quote: string, amount: number): boolean {
  if (!Number.isInteger(amount) || amount <= 0) return false
  if (!/\d/.test(quote)) return SPOKEN_AMOUNT.test(quote)
  return (quote.match(AMOUNTS) ?? []).some((written) => readAmount(written) === amount)
}

export function saysNumber(quote: string, value: number): boolean {
  const written = quote.match(NUMBERS) ?? []
  return written.some((digits) => Number(digits.replace(',', '.')) === value)
}
