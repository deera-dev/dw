import type { Email } from 'postal-mime'
import { fieldOf, linesOf } from './mail-text'
import type { BankNews } from './read-mail'
import { readMoment, readRupiah } from './values'

export type Receipt = BankNews & { order: string | null }

const LABELS = {
  paidWith: ['Detail Pembayaran', 'Metode Pembayaran', 'Payment Method'],
  paid: ['Anda membayar', 'Total (Including tax)', 'Total (Incl. tax)', 'Total'],
  shop: ['Pesanan Dari', 'Dipesan dari', 'Order From'],
  service: ['Jenis Kendaraan', 'Dipesan dengan'],
  order: ['Pesanan ID', 'No. Order (Pesanan)', 'Booking ID'],
}
const SHORT_YEAR = /^(\d{1,2} [a-z]{3}) (\d{2}) (\d{2}:\d{2})\b/i

export function readReceipt(mail: Email, paidWith: string): Receipt | 'unread' | 'other' {
  const lines = linesOf(mail)
  const [method] = fieldOf(lines, LABELS.paidWith)?.split(':') ?? []
  if (method?.trim().toLowerCase() !== paidWith.toLowerCase()) return 'other'
  const amount = readRupiah(fieldOf(lines, LABELS.paid) ?? '')
  const order = fieldOf(lines, LABELS.order)
  if (!amount || !order) return 'unread'
  const stated = lines
    .map((line) => readMoment(line.replace(SHORT_YEAR, '$1 20$2 $3')))
    .find(Boolean)
  return {
    direction: 'out',
    amount,
    merchant:
      (fieldOf(lines, LABELS.shop) ?? fieldOf(lines, LABELS.service))?.slice(0, 80) ??
      null,
    isCash: false,
    occurredAt: stated ?? new Date(mail.date ?? Date.now()).toISOString(),
    order,
  }
}
