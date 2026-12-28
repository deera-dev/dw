import { readDay } from '../values'
import { type ItemState, itemOf, type MailItem } from './item'
import { rupiahOf, textAfter } from './item-text'

const LABELS = {
  number: ['No. Pesanan', 'Nomor Pesanan', 'No Pesanan', 'Order ID'],
  shop: ['Penjual', 'Nama Toko', 'Toko', 'Seller'],
  total: ['Total Pembayaran', 'Total Bayar', 'Total Pesanan', 'Total'],
  expected: [
    'Estimasi Tiba',
    'Perkiraan Tiba',
    'Estimasi Pesanan Tiba',
    'Estimasi Pengiriman',
    'Estimated Delivery',
  ],
}

const RETURNED = /\b(?:pengembalian|dikembalikan|refund|return)\b/i
const CANCELLED = /\b(?:dibatalkan|cancell?ed)\b/i
const ARRIVED_SUBJECT =
  /\b(?:sudahkah kamu menerima|(?:telah|sudah) (?:tiba|sampai|diterima)|delivered|pesanan selesai)\b/i
const ARRIVED = /\btelah tiba di alamat/i
const UNDER_WAY =
  /\b(?:dikonfirmasi|dikirim|dikemas|dalam perjalanan|confirmed|shipped)\b/i
const PAID_AT_DOOR = /\b(?:cod|bayar di tempat|cash on delivery)\b/i
const NUMBER = /#\s?([a-z0-9]{8,40})\b/i

function stateOf(subject: string, everything: string): ItemState | null {
  if (RETURNED.test(subject)) return null
  if (CANCELLED.test(subject)) return 'cancelled'
  if (ARRIVED_SUBJECT.test(subject) || ARRIVED.test(everything)) return 'done'
  return UNDER_WAY.test(subject) ? 'open' : null
}

function parcelsIn(lines: string[]): string[][] {
  const starts = lines.flatMap((line, index) =>
    textAfter([line, lines[index + 1] ?? ''], LABELS.number) &&
    !textAfter([lines[index + 1] ?? ''], LABELS.number)
      ? [index]
      : [],
  )
  return starts.map((start, index) => lines.slice(start, starts[index + 1]))
}

export function readOrder(subject: string, lines: string[], label: string): MailItem[] {
  const everything = lines.join(' ')
  const state = stateOf(subject, everything)
  if (!state) return []
  const paysCash = PAID_AT_DOOR.test(subject) || /\buang tunai\b/i.test(everything)
  const parcels = parcelsIn(lines)
  const found = (parcels.length > 0 ? parcels : [lines]).map((parcel) =>
    itemOf({
      kind: 'order',
      state,
      label,
      number:
        textAfter(parcel, LABELS.number)?.replace(/^#/, '') ??
        subject.match(NUMBER)?.[1] ??
        null,
      title: textAfter(parcel, LABELS.shop),
      day: readDay(textAfter(parcel, LABELS.expected) ?? ''),
      amount: rupiahOf(parcel, LABELS.total),
      paysCash,
    }),
  )
  const numbers = found.map(({ number }) => number)
  return found.filter(({ number }, index) => number && numbers.indexOf(number) === index)
}
