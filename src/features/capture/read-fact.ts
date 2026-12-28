import { guessRule, holdsNumber, monthsLater } from '@/shared/household-fact'
import type { FactNote } from './entry'
import { readAnyDate } from './read-any-date'
import type { NotePerson } from './read-errand'

const WEARABLE =
  '(?:sepatu|sandal|baju|kaos|kaus|kemeja|celana|rok|jeans|jaket|cincin|helm|topi|gamis|dress|daster|bra|bh)'
const SIZE = '(\\d{1,3}(?:[.,]5)?|xs|s|m|l|xl|xxl|\\dxl)'
const SIZE_FIRST = new RegExp(
  `^(?:ukuran|nomor) (${WEARABLE}.*?) (?:itu |jadi |sekarang )?${SIZE}$`,
)
const SIZE_LAST = new RegExp(`^(${WEARABLE}.*?) (?:ukuran|nomor)(?:nya)? ${SIZE}$`)
const LIKES = /^(.+?) ((?:nggak|gak|ga|tidak|enggak) suka|(?:paling )?suka|alergi) (.+)$/
const HABIT = /\b(?:lupa|telat|marah|sakit|ngantuk|capek|kalau|karena|sama)\b/
const FAVOURITE = /^(.+) favorit (.+?) (?:itu |adalah )?(.+)$/
const ENDS =
  /^(.+?) (?:(?:udah|sudah|bakal|akan) )?(?:habis|berlaku|berakhir|jatuh tempo|mati|kedaluwarsa|expired?)(?:nya)?(?: masa berlakunya)?(?: sampai| sampe| di| pada)? (.+)$/
const PAPERS =
  /\b(?:stnk|sim|paspor|pajak|asuransi|kontrak|sewa|visa|garansi|surat|kartu)\b/
const CARE =
  '(?:(?:servis|service|vaksin|imunisasi) .+|(?:ganti|kuras|cuci|bersihin|isi) (?:oli|aki|ban|kampas|filter|toren|ac|freon|gas ac)\\b.*?)'
const LAST = new RegExp(
  `^(?:terakhir(?: kali)?|baru(?: aja)?|udah|sudah|abis|habis) (?:di)?(${CARE})$`,
)
const LAST_AFTER = new RegExp(`^(${CARE}) terakhir (.+)$`)
const NEXT_VACCINE =
  /^((?:vaksin|imunisasi) .+?) (?:lagi|berikutnya|selanjutnya)(?: tanggal)? (.+)$/
const EXTRA = /\b(?:tanggal|tgl|pada|di|itu|nya|jadi)\b/g
const SHORT_CODES = /\b(?:stnk|sim|ac|ktp|bpjs)\b/g
const LONGEST_WORDS = 6

const tidy = (text: string) => text.replace(/\s+/g, ' ').trim()
const inTitle = (text: string) =>
  tidy(text)
    .replace(SHORT_CODES, (code) => code.toUpperCase())
    .replace(/^./, (first) => first.toUpperCase())

const CATS = ['Joji', 'Jejen']

function withNames(title: string, people: NotePerson[]): string {
  const names = [...CATS, ...people.map(({ name }) => name)]
  return title
    .split(' ')
    .map(
      (word) => names.find((name) => name.toLowerCase() === word.toLowerCase()) ?? word,
    )
    .join(' ')
}

function factOf(title: string, patch: Partial<FactNote>): FactNote | null {
  const { kind, repeatMonths, remindDays } = guessRule(title)
  if (holdsNumber(title, patch.detail ?? null)) return null
  return {
    kind: 'fact',
    title: inTitle(title),
    factKind: kind,
    detail: null,
    dueOn: null,
    lastDoneOn: null,
    repeatMonths,
    remindDays,
    ...patch,
  }
}

function readSize(text: string): FactNote | null {
  const [, what, size] = SIZE_FIRST.exec(text) ?? SIZE_LAST.exec(text) ?? []
  if (!what || !size) return null
  const detail = /\d$/.test(size) ? size : size.toUpperCase()
  return factOf(`ukuran ${what}`, { factKind: 'size', detail })
}

function readTaste(text: string, people: NotePerson[]): FactNote | null {
  const nameOf = (word: string) =>
    people.find(({ name, isMe }) =>
      ['aku', 'saya', 'gue'].includes(word) ? isMe : name.toLowerCase() === word,
    )?.name
  const [, , thing, liked] = FAVOURITE.exec(text) ?? []
  const [, who = '', feeling = '', what = ''] = LIKES.exec(text) ?? []
  const name = nameOf(thing ?? who)
  const isShort = text.split(' ').length <= LONGEST_WORDS + 2
  if (!name || !isShort || HABIT.test(what) || /\d/.test(text)) return null
  if (thing && liked) {
    const [words = ''] = text.split(` ${thing}`)
    return factOf(`${words} ${name}`, { factKind: 'preference', detail: liked })
  }
  const spoken = /^(?:gak|ga|tidak|enggak) /.test(feeling) ? 'nggak suka' : feeling
  return factOf(`${name} ${spoken} ${what}`, { factKind: 'preference' })
}

function readPapers(text: string, today: string): FactNote | null {
  const [, what, when] = ENDS.exec(text) ?? []
  const day = what && when && PAPERS.test(what) && readAnyDate(when, today, false)
  if (!day || tidy(day.rest.replace(EXTRA, ' '))) return null
  return factOf(what, { factKind: 'document', dueOn: day.date })
}

function readService(text: string, today: string): FactNote | null {
  const [, title, after] = LAST_AFTER.exec(text) ?? []
  const [, spoken] = LAST.exec(text) ?? []
  const day = readAnyDate(after ?? spoken ?? '', today, true)
  if (!day || day.date > today) return null
  const rest = tidy(day.rest.replace(EXTRA, ' '))
  const what = title ?? rest
  if (
    !what ||
    (title && rest) ||
    /\d/.test(what) ||
    what.split(' ').length > LONGEST_WORDS
  )
    return null
  const { repeatMonths } = guessRule(what)
  const dueOn = repeatMonths && monthsLater(day.date, repeatMonths)
  return factOf(what, { lastDoneOn: day.date, dueOn: dueOn || null })
}

function readVaccine(text: string, today: string): FactNote | null {
  const [, what, when] = NEXT_VACCINE.exec(text) ?? []
  const day = what && when && readAnyDate(when, today, false)
  if (!day || tidy(day.rest.replace(EXTRA, ' '))) return null
  return factOf(what, { dueOn: day.date })
}

export function readFact(
  text: string,
  today: string,
  people: NotePerson[],
): FactNote | null {
  const fact =
    readSize(text) ??
    readPapers(text, today) ??
    readVaccine(text, today) ??
    readService(text, today) ??
    readTaste(text, people)
  return fact && { ...fact, title: withNames(fact.title, people) }
}
