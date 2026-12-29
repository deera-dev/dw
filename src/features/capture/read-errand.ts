import type { ErrandNote } from './entry'
import { readMoment } from './read-moment'

export type NotePerson = { id: string; name: string; isMe: boolean }

const PARTNER_WORDS = ['istri', 'suami', 'pasangan']
const ANYONE = 'siapa aja'
const ASK =
  '(?:tolong |minta tolong |minta )?(?:titip(?:in)?|nitip|minta(?: tolong)?|suruh|bilang(?:in)?|ing[ae]tin|ing[ae]tkan|kasih tau|tugas)'
const LEFTOVER =
  /\b(?:rp|rb|ribu|juta|jam|tiap|setiap|depan|nanti|minggu|bulan|tahun|sampai|kecuali|sebelum|sesudah|senin|selasa|rabu|kamis|jumat|sabtu|besok|lusa|tanggal|atau|kalau|salam)\b/
const MINE = /^(?:tugasku|tugas aku|(?:aku|saya|gue) (?:harus|perlu)) (.+)$/
const HOUSE = /^tugas(?: rumah)?: (.+)$/

const plain = (name: string) => name.replace(/[^\p{L}\p{N} ]/gu, '')

function patternsFor(names: string) {
  return [
    new RegExp(
      `^${ASK}(?: ke| sama| buat)? (${names})(?: buat| untuk| biar| supaya)? (.+)$`,
    ),
    new RegExp(`^(${names}),? (?:tolong|minta tolong|titip) (.+)$`),
  ]
}

function split(text: string, people: NotePerson[]) {
  const me = people.find(({ isMe }) => isMe)
  const partner = people.find(({ isMe }) => !isMe)
  if (!me || !partner) return null
  const known = new Map<string, NotePerson | null>([
    [ANYONE, null],
    ...PARTNER_WORDS.map((word) => [word, partner] as const),
    ...people.map((person) => [person.name.toLowerCase(), person] as const),
  ])
  const names = [...known.keys()].map(plain).join('|')
  const last = new RegExp(`^(?:titip|nitip|minta tolong) (.+) (?:ke|sama) (${names})$`)
  const [, given, to] = last.exec(text) ?? []
  if (given && to) return { person: known.get(to) ?? null, what: given }
  for (const pattern of patternsFor(names)) {
    const [, who, what] = pattern.exec(text) ?? []
    if (who && what) return { person: known.get(who) ?? null, what }
  }
  const [, mine] = MINE.exec(text) ?? []
  if (mine) return { person: me, what: mine }
  const [, anyones] = HOUSE.exec(text) ?? []
  return anyones ? { person: null, what: anyones } : null
}

export function readErrand(
  text: string,
  now: Date,
  people: NotePerson[],
): ErrandNote | null {
  const asked = split(text, people)
  const moment = asked && readMoment(asked.what, now)
  if (!asked || moment?.recurrence !== 'sekali') return null
  const title = moment.rest.replace(/\s+/g, ' ').trim()
  if (!title || LEFTOVER.test(title)) return null
  return {
    kind: 'errand',
    title,
    assignedTo: asked.person?.id ?? null,
    forName: asked.person?.name ?? null,
    date: moment.date,
    time: moment.time,
    otherTime: moment.otherTime,
  }
}
