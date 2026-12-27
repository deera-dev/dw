const WORDS = [
  ['obat', /\b(?:obat|vitamin|suplemen)\b/i],
  ['kontrol_dokter', /\b(?:kontrol|dokter|bidan|usg)\b/i],
  ['cek_kesehatan', /\b(?:timbang|tensi)\b/i],
  ['tagihan', /\b(?:bayar|tagihan|iuran)\b/i],
] as const

export type GuessedCategory = (typeof WORDS)[number][0] | 'umum'

export function guessCategory(title: string): GuessedCategory {
  return WORDS.find(([, words]) => words.test(title))?.[0] ?? 'umum'
}
