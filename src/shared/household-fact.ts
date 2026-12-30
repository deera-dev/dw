import { addDays, addMonths } from './local-date'

export const FACT_KINDS = [
  'document',
  'service',
  'vaccination',
  'size',
  'preference',
  'other',
] as const

export type FactKind = (typeof FACT_KINDS)[number]
export type FactRule = {
  kind: FactKind
  repeatMonths: number | null
  remindDays: number
}

const DATED: FactKind[] = ['document', 'service', 'vaccination']
const USUAL_DAYS = 14

const RULES: [RegExp, FactKind, number | null, number][] = [
  [/\bvaksin|\bimunisasi/, 'vaccination', null, USUAL_DAYS],
  [/\b(?:stnk|pajak (?:motor|mobil|kendaraan))\b/, 'document', 12, 30],
  [/\bsim\b/, 'document', 60, 30],
  [/\bpaspor\b/, 'document', 120, 210],
  [/\b(?:pajak|asuransi|kontrak|sewa|visa|garansi|surat|kartu)\b/, 'document', 12, 30],
  [/\bmobil\b/, 'service', 6, 7],
  [/\b(?:servis|service|oli|filter|kuras|cuci|freon|motor|ac|toren)\b/, 'service', 3, 7],
  [/\bukuran\b/, 'size', null, USUAL_DAYS],
  [/\b(?:suka|favorit)\b/, 'preference', null, USUAL_DAYS],
]

export const hasDate = (kind: FactKind) => DATED.includes(kind)

export function guessRule(title: string): FactRule {
  const words = title.toLowerCase()
  const [, kind, repeatMonths, remindDays] = RULES.find(([pattern]) =>
    pattern.test(words),
  ) ?? [null, 'other' as const, null, USUAL_DAYS]
  return { kind, repeatMonths, remindDays }
}

export function monthsLater(day: string, months: number): string {
  const month = addMonths(day.slice(0, 7), months)
  const wanted = `${month}-${day.slice(8)}`
  const lastDay = addDays(`${addMonths(month, 1)}-01`, -1)
  return wanted < lastDay ? wanted : lastDay
}

const NUMBERS = /\d(?:[ .-]?\d){8,}|[a-z][ -]?\d{6,}/i

export const holdsNumber = (...words: (string | null)[]) =>
  words.some((each) => each !== null && NUMBERS.test(each))
