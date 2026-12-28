export type KnownQuestion =
  | { kind: 'left'; pocket: string }
  | { kind: 'schedule'; daysAhead: number }
  | { kind: 'waste' | 'spent'; period: 'week' | 'month' }
  | { kind: 'bills' }
  | { kind: 'last'; words: string }
  | { kind: 'shopping' }
  | { kind: 'balance'; account: string | null }
  | { kind: 'features' }

const DAYS: Record<string, number> = { 'hari ini': 0, besok: 1, lusa: 2 }
const FILLERS = /\b(?:dong|ya|sih|nih|deh|joji|jejen|dw|sekarang)\b/g

const LEFT =
  /^(?:berapa )?sisa (?:(?:uang|pos|jatah|budget|anggaran) )*(.+?)(?: (?:tinggal )?berapa)?(?: bulan ini)?$/
const DAY_FIRST =
  /^(hari ini|besok|lusa)(?: ada)? (?:jadwal|agenda|acara)(?: apa)?(?: aja| saja)?$/
const DAY_LAST =
  /^(?:ada )?(?:jadwal|agenda|acara)(?: apa)?(?: aja| saja)? (hari ini|besok|lusa)(?: apa)?(?: aja| saja)?$/
const WASTE =
  /^(minggu|bulan) ini (?:paling )?boros (?:di mana|dimana|di apa|buat apa)(?: aja| saja)?$/
const SPENT_FIRST =
  /^(minggu|bulan) ini (?:udah |sudah )?(?:habis|keluar|pengeluaran|pengeluarannya) berapa$/
const SPENT_LAST = /^(?:pengeluaran|uang keluar) (minggu|bulan) ini(?: berapa)?$/
const BILLS =
  /^tagihan(?: apa| mana)?(?: aja| saja)?(?: yang)? belum (?:di ?)?bayar(?: apa)?(?: aja| saja)?$/
const LAST =
  /^kapan terakhir(?: kali)?(?: aku| kita| kami)? (?:isi|beli|bayar|jajan) (.+)$/
const SHOPPING =
  /^(?:apa (?:aja|saja) yang (?:harus|perlu) dibeli|(?:isi )?daftar belanja(?:nya)?(?: ada)? apa(?: aja| saja)?)$/
const BALANCE = /^(?:berapa )?saldo(?:nya)?(?: (?!berapa)(.+?))?(?: berapa)?$/

const FEATURES =
  /^(?:(?:kamu|kalian|kucingnya|aplikasinya) )?(?:bisa (?:apa|ngapain|bantu apa)|fitur(?:nya)? (?:apa|ada apa)|ada fitur apa)(?: aja| saja)?$/

export function readKnownQuestion(message: string): KnownQuestion | null {
  const text = message
    .toLowerCase()
    .replace(/[?!.,]+/g, ' ')
    .replace(FILLERS, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const [, day] = DAY_FIRST.exec(text) ?? DAY_LAST.exec(text) ?? []
  if (day) return { kind: 'schedule', daysAhead: DAYS[day] ?? 0 }
  const [, wasteIn] = WASTE.exec(text) ?? []
  if (wasteIn) return { kind: 'waste', period: wasteIn === 'minggu' ? 'week' : 'month' }
  const [, spentIn] = SPENT_FIRST.exec(text) ?? SPENT_LAST.exec(text) ?? []
  if (spentIn) return { kind: 'spent', period: spentIn === 'minggu' ? 'week' : 'month' }
  if (FEATURES.test(text)) return { kind: 'features' }
  if (BILLS.test(text)) return { kind: 'bills' }
  if (SHOPPING.test(text)) return { kind: 'shopping' }
  const [, words] = LAST.exec(text) ?? []
  if (words) return { kind: 'last', words }
  const [, pocket] = LEFT.exec(text) ?? []
  if (pocket) return { kind: 'left', pocket }
  const balance = BALANCE.exec(text)
  return balance ? { kind: 'balance', account: balance[1] ?? null } : null
}
