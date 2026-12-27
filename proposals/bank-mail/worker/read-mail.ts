import type { Email } from 'postal-mime'
import { fieldOf, linesOf } from './mail-text'
import { readMoment, readRupiah } from './values'

export type BankNews = {
  direction: 'in' | 'out'
  amount: number
  merchant: string | null
  isCash: boolean
  occurredAt: string
}

export type Reading = BankNews | 'code' | 'unread' | 'other'

const LABELS = {
  amount: [
    'Total Bayar',
    'Total Pembayaran',
    'Total Transaksi',
    'Total Payment',
    'Total',
    'Nominal Transaksi',
    'Nominal Transfer',
    'Nominal',
    'Transaction Amount',
    'Transfer Amount',
    'Jumlah',
    'Sejumlah',
    'Amount',
  ],
  payee: [
    'Merchant / ATM',
    'Nama Merchant',
    'Merchant Name',
    'Merchant',
    'Pembayaran Ke',
    'Payment To',
    'Nama Penerima',
    'Beneficiary Name',
    'Penerima',
    'Nama Perusahaan',
    'Company/Product Name',
  ],
  payer: ['Nama Pengirim', 'Sender Name', 'Pengirim', 'Dari', 'From'],
  moment: [
    'Tanggal & Waktu',
    'Tanggal Transaksi',
    'Transaction Date',
    'Waktu Transaksi',
    'Pada Tanggal',
    'Tanggal',
    'Date',
  ],
  time: ['Jam', 'Waktu', 'Time'],
  status: ['Status Transaksi', 'Transaction Status', 'Status'],
  kind: ['Jenis Transaksi', 'Transaction Type', 'Jenis Transfer', 'Transfer Type'],
}

const CODE =
  /\b(otp|kode (?:verifikasi|otentikasi|otorisasi|rahasia|akses)|verification code|one[- ]time)\b\D{0,60}\b\d{4,8}\b/i
const DONE = /\b(berhasil|sukses|successful|success|completed)\b/i
const FAILED =
  /\b(gagal|failed|ditolak|declined|dibatalkan|cancelled|tertunda|pending|diproses|tidak berhasil|belum berhasil|unsuccessful)\b/i
const INCOMING =
  /\b(dana masuk|uang masuk|transfer masuk|incoming|menerima (?:dana|transfer|uang)|received)\b/i
const CASH = /\b(tarik tunai|penarikan tunai|cash withdrawal)\b/i

function isDone(lines: string[]): boolean {
  const status = fieldOf(lines, LABELS.status)
  const said = status ?? lines.join(' ')
  return DONE.test(said) && !FAILED.test(said)
}

export function readMail(mail: Email): Reading {
  const lines = [mail.subject ?? '', ...linesOf(mail)]
  const everything = lines.join(' ')
  if (CODE.test(everything)) return 'code'
  const stated = fieldOf(lines, LABELS.amount)
  if (!stated) return /\b(?:rp|idr)\.?\s*\d/i.test(everything) ? 'unread' : 'other'
  const status = fieldOf(lines, LABELS.status)
  if (status && !isDone(lines)) return 'other'
  const amount = readRupiah(stated)
  const kind = fieldOf(lines, LABELS.kind) ?? ''
  if (!amount || !(isDone(lines) || kind)) return 'unread'

  const direction = INCOMING.test(`${mail.subject ?? ''} ${kind}`) ? 'in' : 'out'
  const day = fieldOf(lines, LABELS.moment) ?? ''
  const moment = readMoment(day) ?? readMoment(`${day} ${fieldOf(lines, LABELS.time)}`)
  const isCash = direction === 'out' && CASH.test(`${mail.subject ?? ''} ${kind}`)
  const other = fieldOf(lines, direction === 'in' ? LABELS.payer : LABELS.payee)
  return {
    direction,
    amount,
    merchant: (other ?? (kind || null))?.slice(0, 80) ?? null,
    isCash,
    occurredAt: moment ?? new Date(mail.date ?? Date.now()).toISOString(),
  }
}
