import type { ItemPrice } from './prices-api'

const NOT_THE_THING = new Set(
  `satu dua tiga empat lima setengah seperempat
   kg kilo gram gr g ons liter l ml
   papan butir bungkus bks pack pak botol kaleng ikat buah biji ekor lembar siung sachet
   kotak dus karung sendok sdm sdt secukupnya`.split(/\s+/),
)

const WEIGHT = /(setengah|\d+(?:[.,]\d+)?)\s*(kg|kilo|gram|gr|g)\b/
const GRAMS_IN_KILO = 1000

const keyOf = (title: string) => title.trim().toLowerCase()

function wordsOf(title: string): string[] {
  return keyOf(title)
    .split(/[^\p{L}]+/u)
    .filter((word) => word && !NOT_THE_THING.has(word))
}

function isWithin(small: string[], large: string[]): boolean {
  return small.length > 0 && small.every((word) => large.includes(word))
}

function kilosIn(title: string): number | null {
  const [, amount, unit] = WEIGHT.exec(keyOf(title)) ?? []
  if (!amount || !unit) return null
  const written = amount === 'setengah' ? 0.5 : Number(amount.replace(',', '.'))
  return unit.startsWith('k') ? written : written / GRAMS_IN_KILO
}

function costOf(title: string, { unit, price, total }: ItemPrice): number {
  if (unit === 'piece') return price
  const kilos = kilosIn(title)
  return kilos ? Math.round(price * kilos) : total
}

function findPrice(title: string, prices: ItemPrice[]): ItemPrice | undefined {
  const exact = prices.find((price) => keyOf(price.title) === keyOf(title))
  if (exact) return exact
  const wanted = wordsOf(title)
  return prices
    .filter((price) => {
      const known = wordsOf(price.title)
      return isWithin(wanted, known) || isWithin(known, wanted)
    })
    .toSorted((a, b) => b.bought_on.localeCompare(a.bought_on))[0]
}

export function priceOf(title: string, prices: ItemPrice[]): number | null {
  const price = findPrice(title, prices)
  return price ? costOf(title, price) : null
}

export function estimateList(titles: string[], prices: ItemPrice[]) {
  const known = titles.flatMap((title) => priceOf(title, prices) ?? [])
  return { total: known.reduce((sum, price) => sum + price, 0), priced: known.length }
}
