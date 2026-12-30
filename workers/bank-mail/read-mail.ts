import type { Email } from 'postal-mime'
import { fieldOf, linesOf } from './mail-text'
import { type Direction, otherPartyOf } from './other-party'
import { readMoment, readRupiah } from './values'

export type BankNews = {
  direction: Direction
  amount: number
  merchant: string | null
  isCash: boolean
  occurredAt: string
}

export type Reading = BankNews | 'code' | 'unread' | 'other'

const LABELS = {
  total: ['Total Bayar', 'Total Pembayaran', 'Total Transaksi', 'Total Payment', 'Total'],
  amount: [
    'Nominal Transaksi',
    'Nominal Transfer',
    'Nominal Tujuan',
    'Nominal',
    'Transaction Amount',
    'Transfer Amount',
    'Jumlah',
    'Sejumlah',
    'Amount',
  ],
  fee: ['Biaya', 'Biaya Admin', 'Biaya Transaksi', 'Fee', 'Admin Fee'],
  moment: [
    'Tanggal & Waktu',
    'Tgl & Jam Transaksi',
    'Tanggal Transaksi',
    'Transaction Date',
    'Waktu Transaksi',
    'Pada Tanggal',
    'Tanggal',
    'Date',
  ],
  time: ['Jam', 'Waktu', 'Time'],
  status: ['Status Transaksi', 'Transaction Status', 'Status'],
  kind: [
    'Jenis Transaksi',
    'Tipe Transaksi',
    'Transaction Type',
    'Jenis Transfer',
    'Transfer Type',
  ],
}

const CODE =
  /\b(otp|kode (?:verifikasi|otentikasi|otorisasi|rahasia|akses)|verification code|one[- ]time)\b\D{0,60}\b\d{4,8}\b/i
const WITHOUT_CODE = /\btanpa otp\b/gi
const DONE = /\b(berhasil|sukses|successful|success|completed)\b/i
const FAILED =
  /\b(gagal|failed|ditolak|declined|dibatalkan|cancelled|tertunda|pending|diproses|tidak berhasil|belum berhasil|unsuccessful)\b/i
const INCOMING =
  /\b((?:dana|uang|transfer|transaksi|udah|sudah|telah) masuk|setor(?:an)? tunai|cash deposit|incoming|menerima (?:dana|transfer|uang)|received)\b/i
const CASH = /\b((?:tarik|penarikan|setor|setoran) tunai|cash (?:withdrawal|deposit))\b/i

export function hasCode(text: string): boolean {
  return CODE.test(text.replace(WITHOUT_CODE, ''))
}

function isDone(lines: string[]): boolean {
  const status = fieldOf(lines, LABELS.status)
  const said = status ?? lines.join(' ')
  return DONE.test(said) && !FAILED.test(said)
}

function amountOf(lines: string[]): number | null {
  const total = fieldOf(lines, LABELS.total)
  if (total) return readRupiah(total)
  const amount = readRupiah(fieldOf(lines, LABELS.amount) ?? '')
  return amount && amount + (readRupiah(fieldOf(lines, LABELS.fee) ?? '') ?? 0)
}

function momentOf(lines: string[]): string | null {
  const day = fieldOf(lines, LABELS.moment) ?? ''
  const stated = readMoment(day) ?? readMoment(`${day} ${fieldOf(lines, LABELS.time)}`)
  return stated ?? lines.map(readMoment).find(Boolean) ?? null
}

export function readMail(mail: Email): Reading {
  const subject = mail.subject ?? ''
  const lines = [subject, ...linesOf(mail)]
  const everything = lines.join(' ')
  if (hasCode(everything)) return 'code'
  if (!fieldOf(lines, [...LABELS.total, ...LABELS.amount])) {
    return /\b(?:rp|idr)\.?\s*\d/i.test(everything) ? 'unread' : 'other'
  }
  const status = fieldOf(lines, LABELS.status)
  if (status ? !isDone(lines) : FAILED.test(subject)) return 'other'
  const amount = amountOf(lines)
  const kind = fieldOf(lines, LABELS.kind) ?? ''
  const direction = INCOMING.test(`${subject} ${kind}`) ? 'in' : 'out'
  if (!amount || !(isDone(lines) || kind || direction === 'in')) return 'unread'

  const isCash = CASH.test(`${subject} ${kind}`)
  const other = isCash ? null : otherPartyOf(lines, direction)
  return {
    direction,
    amount,
    merchant: (other ?? (kind || null))?.slice(0, 80) ?? null,
    isCash,
    occurredAt: momentOf(lines) ?? new Date(mail.date ?? Date.now()).toISOString(),
  }
}
