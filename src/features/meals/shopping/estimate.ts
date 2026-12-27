import type { ItemPrice } from './prices-api'

const NOT_THE_THING = new Set(
  `satu dua tiga empat lima setengah seperempat
   kg kilo gram gr g ons liter l ml
   papan butir bungkus bks pack pak botol kaleng ikat buah biji ekor lembar siung sachet
   kotak dus karung sendok sdm sdt secukupnya`.split(/\s+/),
)

const keyOf = (title: string) => title.trim().toLowerCase()

function wordsOf(title: string): string[] {
  return keyOf(title)
    .split(/[^\p{L}]+/u)
    .filter((word) => word && !NOT_THE_THING.has(word))
}

function isWithin(small: string[], large: string[]): boolean {
  return small.length > 0 && small.every((word) => large.includes(word))
}

export function priceOf(title: string, prices: ItemPrice[]): number | null {
  const exact = prices.find((price) => keyOf(price.title) === keyOf(title))
  if (exact) return exact.price
  const wanted = wordsOf(title)
  const [closest] = prices
    .filter((price) => {
      const known = wordsOf(price.title)
      return isWithin(wanted, known) || isWithin(known, wanted)
    })
    .toSorted((a, b) => b.bought_on.localeCompare(a.bought_on))
  return closest?.price ?? null
}

export function estimateList(titles: string[], prices: ItemPrice[]) {
  const known = titles.flatMap((title) => priceOf(title, prices) ?? [])
  return { total: known.reduce((sum, price) => sum + price, 0), priced: known.length }
}
