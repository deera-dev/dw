import { AMOUNT_PATTERN, readAmount } from './amount'

export type WishNote = { name: string; price: number }

const PRICE = new RegExp(AMOUNT_PATTERN, 'g')
const WANTS =
  /^(?:(?:aku|saya|kita|kami) )?(?:boleh|mau|pengen|pengin|pingin|ingin)(?: (?:ga|gak|nggak|enggak|tidak))?(?: (?:aku|saya|kita|kami))?(?: (?:beli|jajan))? /
const NEEDS_BUYING = /\b(?:beli|jajan)\b/
const FILLERS = /\b(?:harganya|harga|seharga|sekitar|ya|dong|nih)\b/g

export function readWish(note: string): WishNote | null {
  const text = note.toLowerCase().replace(/\s+/g, ' ').trim()
  const isQuestion = text.endsWith('?')
  const opening = WANTS.exec(text)
  if (!opening || !(isQuestion || NEEDS_BUYING.test(opening[0]))) return null
  const rest = text.slice(opening[0].length).replace(/[?.!\s]+$/, '')
  const prices = [...rest.matchAll(PRICE)].flatMap(([written]) => {
    const price = readAmount(written)
    return price ? [{ written, price }] : []
  })
  const [only] = prices
  if (!only || prices.length > 1) return null
  const name = rest
    .replace(only.written, ' ')
    .replace(FILLERS, ' ')
    .replace(/[,\s]+/g, ' ')
    .trim()
  if (!name) return null
  return { name: name.charAt(0).toUpperCase() + name.slice(1), price: only.price }
}
