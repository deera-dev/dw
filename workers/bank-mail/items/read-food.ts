import { readRupiah } from '../values'
import { rupiahOf, textAfter } from './item-text'

export type FoodOrder = {
  shop: string
  dishes: string[]
  total: number | null
}

const LONGEST_TEXT = 80
const MOST_DISHES = 20
const LABELS = {
  shop: ['Pesanan Dari', 'Order From'],
  total: ['Anda membayar', 'You paid'],
}
const DISH = /^\d{1,2}\s?x\s+(\S.*)$/i

export function readFood(lines: string[]): FoodOrder | null {
  const shop = textAfter(lines, LABELS.shop)?.slice(0, LONGEST_TEXT)
  const dishes = lines.flatMap((line, index) => {
    const name = line.match(DISH)?.[1]?.trim()
    const hasPrice = readRupiah(lines[index + 1] ?? '') !== null
    return name && hasPrice ? [name.slice(0, LONGEST_TEXT)] : []
  })
  if (!shop || dishes.length === 0) return null
  return {
    shop,
    dishes: [...new Set(dishes)].slice(0, MOST_DISHES),
    total: rupiahOf(lines, LABELS.total),
  }
}
