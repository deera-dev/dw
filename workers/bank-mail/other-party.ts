import { fieldOf } from './mail-text'
import { readMoment, readRupiah } from './values'

export type Direction = 'in' | 'out'

const PRODUCT = ['Nama Perusahaan/Produk', 'Company/Product Name', 'Penyedia Jasa']
const PRODUCT_CUSTOMER = ['Nama', 'Name', 'Nama Virtual Account']
const PAYEE = [
  'Merchant / ATM',
  'Nama Merchant',
  'Merchant Name',
  'Merchant',
  'Nama Toko',
  'Pembayaran Ke',
  'Payment To',
  'Nama Penerima',
  'Beneficiary Name',
  'Penerima',
  'Nama Perusahaan',
]
const PAYER = ['Nama Pengirim', 'Sender Name', 'Pengirim', 'Dari', 'From']
const DESTINATION = 'tujuan'
const LINES_OF_BOTH_SIDES = 4
const BANK_AND_NUMBER = /^(\p{L}[^•]*?)\s*•\s*\d[\d\s]*$/u
const HIDDEN_NUMBER = /\s*•\s*[\d*][\d*\s]*$/
const NUMBER_ALONE = /^\d[\d\s]{5,}$/

const hasLetters = (line: string) => /\p{L}/u.test(line)
const isNote = (line: string) => /^[“"]/.test(line)

function productOf(lines: string[]): string | null {
  const product = fieldOf(lines, PRODUCT)?.split(' / ').at(-1)
  const customer = fieldOf(lines, PRODUCT_CUSTOMER)
  return product && customer ? `${product}, ${customer}` : (product ?? null)
}

function personOf(lines: string[], labels: string[]): string | null {
  const name = fieldOf(lines, labels)
  const bank = name && lines[lines.lastIndexOf(name) + 1]?.match(BANK_AND_NUMBER)?.[1]
  return bank ? `${name}, ${bank}` : name
}

function destinationOf(lines: string[]): string | null {
  const start = lines.findIndex((line) => line.toLowerCase() === DESTINATION) + 1
  if (!start) return null
  const end = lines.findIndex((line, index) => index >= start && !hasLetters(line))
  if (end <= start) return null
  const [name = '', place] = lines.slice(start, end)
  return [name, place?.replace(HIDDEN_NUMBER, '')].filter(Boolean).join(', ')
}

function sideOf(lines: string[], direction: Direction): string | null {
  const start = lines.findIndex((line) => readRupiah(line)) + 1
  const end = lines.findIndex((line, index) => index >= start && readMoment(line))
  if (!start || end < start) return null
  const sides = lines
    .slice(start, end - 1)
    .filter((line) => hasLetters(line) && !isNote(line))
    .slice(0, LINES_OF_BOTH_SIDES)
  if (sides.length < LINES_OF_BOTH_SIDES) return null
  if (direction === 'in') return sides[0] ?? null
  const [, , name = '', bank = ''] = sides
  const isTransfer = NUMBER_ALONE.test(lines[lines.lastIndexOf(bank, end) + 1] ?? '')
  return isTransfer ? `${name}, ${bank}` : name
}

export function otherPartyOf(lines: string[], direction: Direction): string | null {
  if (direction === 'in') return personOf(lines, PAYER) ?? sideOf(lines, direction)
  return (
    productOf(lines) ??
    personOf(lines, PAYEE) ??
    destinationOf(lines) ??
    sideOf(lines, direction)
  )
}
