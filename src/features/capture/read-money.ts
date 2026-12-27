import { addDays } from '@/shared/local-date'
import { AMOUNT_PATTERN, readAmount } from './amount'
import type { MoneyNote } from './entry'

const PAID_FROM = /\s+(?:pakai|pake|dari|lewat|via)\s+(.+)$/
const YESTERDAY = /^kemarin\s+|\s+kemarin$/
const JUST_NOW = /^(?:tadi|barusan|hari ini)\s+|\s+(?:tadi|barusan|hari ini)$/
const LABEL_THEN_AMOUNT = new RegExp(`^(.+?)\\s+(${AMOUNT_PATTERN})$`)
const AMOUNT_THEN_LABEL = new RegExp(`^(${AMOUNT_PATTERN})\\s+(?:buat|untuk)\\s+(.+)$`)
const INCOME = /^(gaji|bonus|thr)(?: masuk)?$/
const PLAIN_LABEL = /^[a-z][a-z-]*(?: [a-z][a-z-]*){0,3}$/
const NOT_A_PLAIN_EXPENSE = new Set(
  `aku ambil anggaran balikin batal belum besok bonus budget bukan cashback dan dana danain
  dapat dapet denny dia dikasih gaji ganti gopay hampir hapus harga hutang ingatin ingatkan
  ingetin investasi jangan jual kalau kalo kamu kasih kembalian kirim kurang laku lebih lusa
  masing masuk minjem minus nabung nalangin nanti nitip ovo pemasukan per pinjam pinjemin
  plus refund rencana saldo sama saya sekitar setor shopeepay sisa suami istri talangin
  tarik terima tf thr titip top topup total transfer trf tunai ubah utang wulan x`.split(
    /\s+/,
  ),
)

type MoneyContext = { today: string; accountNames: string[] }

function readSides(text: string): { label: string; amount: number } | null {
  const [, before, last] = LABEL_THEN_AMOUNT.exec(text) ?? []
  const [, first, after] = AMOUNT_THEN_LABEL.exec(text) ?? []
  const label = before ?? after
  const amount = readAmount(last ?? first ?? '')
  return label && amount ? { label, amount } : null
}

export function readMoney(text: string, context: MoneyContext): MoneyNote | null {
  const [paidFrom, spokenAccount] = PAID_FROM.exec(text) ?? []
  const accountName =
    context.accountNames.find((name) => name.toLowerCase() === spokenAccount) ?? null
  if (spokenAccount && !accountName) return null

  const said = paidFrom ? text.slice(0, -paidFrom.length) : text
  const date = YESTERDAY.test(said) ? addDays(context.today, -1) : context.today
  const sides = readSides(said.replace(YESTERDAY, '').replace(JUST_NOW, ''))
  if (!sides) return null

  const income = INCOME.exec(sides.label)
  const label = income?.[1] ?? sides.label.replace(/^(?:beli|bayar|jajan) (?=.)/, '')
  const isPlain =
    PLAIN_LABEL.test(label) &&
    !label.split(' ').some((word) => NOT_A_PLAIN_EXPENSE.has(word))
  if (!income && !isPlain) return null

  return {
    kind: 'money',
    direction: income ? 'in' : 'out',
    amount: sides.amount,
    label,
    accountName,
    date,
  }
}
