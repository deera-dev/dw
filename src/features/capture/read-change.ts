import { addDays } from '@/shared/local-date'
import { readDay } from './read-day'
import { readTime } from './read-time'
import { restoreCase } from './restore-case'

export const CHANGEABLE = [
  'reminder',
  'date',
  'meal',
  'shopping',
  'trip',
  'errand',
  'fact',
] as const

export type ChangeableKind = (typeof CHANGEABLE)[number]
export type MealSlot = 'sarapan' | 'siang' | 'malam'

export type ChangeWish = {
  action: 'change' | 'cancel' | 'done'
  what: string
  kind: ChangeableKind | null
  meal: MealSlot | null
  onDay: string | null
  toDate: string | null
  toTime: string | null
  otherTime: string | null
  shift: { days: number } | { minutes: number } | null
  toTitle: string | null
}

const POLITE = /^(?:tolong |coba |eh |dong )+| (?:dong|ya|aja|deh|nih)$/g
const MOVE =
  /^(?:geser(?:in)?|pindah(?:in|kan)?|(?:di)?(?:undur|mundur)(?:in|kan)?|maju(?:in|kan)?|ganti|ubah) (.+?) (?:ke|jadi|menjadi) (.+)$/
const BECOMES =
  /^(.+?) (?:jadinya|jadi|pindah ke|(?:di)?(?:undur|geser|maju)(?:in)?(?: ke| jadi)) (.+)$/
const SHIFT =
  /^(undur(?:in|kan)?|mundur(?:in|kan)?|maju(?:in|kan)?) (.+?) (?:(\d{1,3}) |se)(menit|jam|hari|minggu)$/
const CANCEL =
  /^(?:batal(?:in|kan)|hapus(?:in)?|cancel|coret|(?:nggak|gak|ga) jadi) (.+)$/
const IS_OFF = /^(.+?) (?:batal|(?:nggak|gak|ga) jadi)$/
const DONE =
  /^(.+?) (?:udah|sudah) (?:di ?beli|kebeli|beres|selesai|kelar|di ?kerjain|di ?kerjakan)$/
const MENU =
  /^(?:ganti|ubah) (?:menu )?(?:makan )?(sarapan|siang|malam)(?: (ini|besok|lusa|hari ini))? (?:jadi|pakai|sama) (.+)$/
const NEXT_WEEK = /^(?:ke )?minggu depan$/
const UNCHANGEABLE =
  /\b(?:transaksi|akun|saldo|pos|uang|catatan|resep|obrolan|berat|tensi|olahraga|rokok|kategori|semua(?:nya)?)\b|\d{4,}|\b(?:rb|ribu|juta)\b/
const KIND_WORDS: [ChangeableKind, RegExp][] = [
  ['shopping', /\b(?:dari |di )?(?:daftar )?belanja(?:an)?\b/],
  ['trip', /\b(?:rencana )?(?:jalan-jalan|jalan jalan|liburan|trip)(?: ke)?\b/],
  ['date', /\btanggal penting\b/],
  ['errand', /\b(?:tugas|titipan)\b/],
  ['reminder', /\b(?:pengingat|jadwal|acara|agenda)\b/],
]
const MEAL_WORDS = /\b(?:menu )?(?:makan )?(sarapan|siang|malam)\b/
const EXTRA = /\b(?:hari|tanggal|yang|ini|di|buat)\b/g
const DAYS_AHEAD: Record<string, number> = { besok: 1, lusa: 2 }
const UNIT_MINUTES: Record<string, number> = { menit: 1, jam: 60 }
const UNIT_DAYS: Record<string, number> = { hari: 1, minggu: 7 }

const tidy = (text: string) => text.replace(/\s+/g, ' ').trim()

const NOTHING = {
  toDate: null,
  toTime: null,
  otherTime: null,
  shift: null,
  toTitle: null,
}

function readTarget(words: string, today: string) {
  if (UNCHANGEABLE.test(words)) return null
  const { date, recurrence, rest: named } = readDay(words, today)
  if (recurrence !== 'sekali') return null
  const [, slot] = /\bmenu\b/.test(named) ? (MEAL_WORDS.exec(named) ?? []) : []
  const isMeal = /\bmenu\b/.test(named)
  const [kind, said] = KIND_WORDS.find(([, pattern]) => pattern.test(named)) ?? [null, '']
  const rest = named
    .replace(said, ' ')
    .replace(isMeal ? /\bmenu\b/ : '', ' ')
    .replace(isMeal && slot ? MEAL_WORDS : '', ' ')
  const what = tidy(rest.replace(EXTRA, ' '))
  if (!what && !(isMeal && slot)) return null
  return {
    what,
    kind: isMeal ? ('meal' as const) : kind,
    meal: (slot ?? null) as MealSlot | null,
    onDay: date ?? (isMeal && slot ? today : null),
  }
}

function readWhen(words: string, today: string) {
  if (NEXT_WEEK.test(words)) return { ...NOTHING, shift: { days: 7 } }
  const spoken = readTime(words)
  const { date, recurrence, rest } = readDay(spoken?.rest ?? words, today)
  const isAll = tidy(rest.replace(EXTRA, ' ')) === ''
  if (!isAll || recurrence !== 'sekali' || (!date && !spoken)) return null
  return {
    ...NOTHING,
    toDate: date,
    toTime: spoken?.time ?? null,
    otherTime: spoken?.otherTime ?? null,
  }
}

function readMenu(text: string, today: string): ChangeWish | null {
  const [, slot, day = 'ini', menu] = MENU.exec(text) ?? []
  if (!slot || !menu || readWhen(menu, today)) return null
  return {
    ...NOTHING,
    action: 'change',
    what: '',
    kind: 'meal',
    meal: slot as MealSlot,
    onDay: addDays(today, DAYS_AHEAD[day] ?? 0),
    toTitle: menu,
  }
}

function readShift(text: string, today: string): ChangeWish | null {
  const [, verb, words, count = '1', unit = ''] = SHIFT.exec(text) ?? []
  const target = words && readTarget(words, today)
  if (!verb || !target) return null
  const amount = Number(count) * (verb.startsWith('maju') ? -1 : 1)
  const minutes = UNIT_MINUTES[unit]
  const shift = minutes
    ? { minutes: amount * minutes }
    : { days: amount * (UNIT_DAYS[unit] ?? 1) }
  return { ...NOTHING, ...target, action: 'change', shift }
}

function readMove(text: string, today: string): ChangeWish | null {
  for (const pattern of [MOVE, BECOMES]) {
    const [, words, after] = pattern.exec(text) ?? []
    const when = after && readWhen(after, today)
    const target = words && when && readTarget(words, today)
    if (target) return { ...when, ...target, action: 'change' }
  }
  return null
}

export function readChange(message: string, today: string): ChangeWish | null {
  const text = tidy(message.toLowerCase().replace(/[.!?]+$/, '')).replace(POLITE, '')
  const changed = readMenu(text, today) ?? readShift(text, today) ?? readMove(text, today)
  if (changed) {
    const { toTitle } = changed
    return { ...changed, toTitle: toTitle && restoreCase(toTitle, message) }
  }
  const [, done] = DONE.exec(text) ?? []
  const [, off] = CANCEL.exec(text) ?? IS_OFF.exec(text) ?? []
  const target = readTarget(done ?? off ?? '', today)
  if (!target) return null
  return { ...NOTHING, ...target, action: done ? 'done' : 'cancel' }
}
