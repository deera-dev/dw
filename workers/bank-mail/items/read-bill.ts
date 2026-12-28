import { readDay } from '../values'
import { itemOf, type MailItem } from './item'
import { daysIn, monthOf, readMonth, rupiahOf, textAfter } from './item-text'
import { type Biller, billerIn, type Settings } from './settings'

const LABELS = {
  due: [
    'Tanggal Jatuh Tempo',
    'Jatuh Tempo',
    'Batas Pembayaran',
    'Batas Akhir Pembayaran',
    'Due Date',
    'Payment Due Date',
  ],
  period: ['Bulan Tagihan', 'Periode Tagihan', 'Periode', 'Billing Month'],
  amount: [
    'Angsuran',
    'Jumlah Cicilan',
    'Tagihan Bulan ini',
    'Total Tagihan',
    'Jumlah Tagihan',
    'Current Charges',
    'Amount Due',
  ],
  customer: [
    'Nomor Pelanggan',
    'No Pelanggan',
    'No. Pelanggan',
    'ID Pelanggan',
    'Customer ID',
    'Nomor Perjanjian',
    'Nomor Kontrak',
  ],
}

const PAID =
  /\b(?:(?<!belum )lunas|pembayaran\b.{0,60}\bberhasil|payment\b.{0,40}\b(?:successful|received))\b/i
const UNPAID =
  /\b(?:menunggak|tunggakan|belum (?:di)?bayar(?:kan)?)\b.{0,160}?\bbulan ([a-z]+ \d{4})/i
const RENEWS =
  /^your subscription for (.+) will renew on|^langganan (.+?) (?:anda |kamu )?akan diperpanjang/i
const ENDED =
  /^your (.+) subscription (?:has been|was|is) cancell?ed|subscription (?:for|to) (.+?) (?:has been|was|is|will be) cancell?ed|langganan (.+?) (?:anda |kamu )?(?:telah |sudah )?dibatalkan/i

function detailsOf(lines: string[]) {
  const day = readDay(textAfter(lines, LABELS.due) ?? '')
  return {
    day,
    period: readMonth(textAfter(lines, LABELS.period) ?? '') ?? monthOf(day),
    amount: rupiahOf(lines, LABELS.amount),
    customer: textAfter(lines, LABELS.customer)?.replace(/\W/g, '') || null,
  }
}

export function readBill(
  subject: string,
  lines: string[],
  { label, repeats = false }: Biller,
): MailItem[] {
  const details = detailsOf(lines)
  const bill = { kind: 'bill', label, repeats, ...details } as const
  if (PAID.test(subject)) return [itemOf({ ...bill, state: 'done' })]
  const unpaid = readMonth(lines.join(' ').match(UNPAID)?.[1] ?? '')
  const period = details.period ?? unpaid
  return period ? [itemOf({ ...bill, period, state: 'open' })] : []
}

export function readBillReceipt(
  subject: string,
  lines: string[],
  settings: Settings,
): MailItem[] {
  const everything = [subject, ...lines].join(' ')
  const biller = PAID.test(everything) ? billerIn(everything, settings) : null
  if (!biller) return []
  const { label, repeats = false } = biller
  return [itemOf({ kind: 'bill', state: 'done', label, repeats, ...detailsOf(lines) })]
}

export function readRenewal(subject: string, lines: string[]): MailItem[] {
  const ended = subject.match(ENDED)
  const endedName = ended?.slice(1).find(Boolean)
  if (endedName) {
    return [itemOf({ kind: 'bill', state: 'cancelled', label: endedName })]
  }
  const renews = subject.match(RENEWS)
  const label = renews?.[1] ?? renews?.[2]
  const [day = null] = daysIn(
    [subject, textAfter(lines, ['Payment date', 'Tanggal pembayaran'])].join(' '),
  )
  if (!label || !day) return []
  const amount = rupiahOf(lines, ['Next payment', 'Pembayaran berikutnya'])
  return [
    itemOf({
      kind: 'bill',
      state: 'open',
      label,
      day,
      amount,
      period: monthOf(day),
      isAutomatic: true,
    }),
  ]
}

export function readNotice(subject: string, sentOn: string, label: string): MailItem[] {
  if (!/jatuh tempo/i.test(subject)) return []
  const period = `${sentOn.slice(0, 4)}-01-01`
  return [itemOf({ kind: 'bill', state: 'open', label, period, choices: [] })]
}
