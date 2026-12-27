import type { Transaction } from './account-balance'

function wordsOf(text: string): string[] {
  return text.toLowerCase().split(/\s+/).filter(Boolean)
}

function isAbout(text: string | null, words: string[]): boolean {
  const own = wordsOf(text ?? '')
  return own.length > 0 && own.every((word) => words.includes(word))
}

export function usualCategory(
  transactions: Transaction[],
  type: string,
  label: string,
): string | null {
  const words = wordsOf(label)
  const known = transactions.filter((transaction) => transaction.type === type)
  const same =
    known.find(({ description }) => description?.toLowerCase() === label.toLowerCase()) ??
    known.find(({ category }) => isAbout(category, words))
  return same?.category ?? null
}
