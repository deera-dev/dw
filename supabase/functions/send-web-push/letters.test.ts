import { expect, test } from 'vitest'
import { type Lines, NO_LINES } from './additions.ts'
import type { Facts, Occurrence, PushPerson } from './facts.ts'
import { empty, event, full, occurrence, occurrences, person } from './letter-sample.ts'
import { planLetters } from './letters.ts'
import type { MailBill } from './mail-messages.ts'

type Setting = {
  person?: Partial<PushPerson>
  facts?: Facts
  occurrences?: Occurrence[]
  mailBills?: MailBill[]
  more?: Lines
}

function lettersFor(setting: Setting = {}) {
  const letters = planLetters({
    now: new Date('2026-03-10T07:05:00+07:00'),
    person: { ...person, ...setting.person },
    facts: setting.facts ?? full,
    occurrences: setting.occurrences ?? occurrences,
    mailBills: setting.mailBills ?? [],
    more: setting.more ?? NO_LINES,
  })
  const read = (hour: number) => {
    const letter = letters.find((each) => each.hour === hour)
    return letter ? [letter.title, ...letter.body.split('\n')] : null
  }
  return { morning: read(7), evening: read(20) }
}

test('the morning holds the whole day', () => {
  expect(lettersFor().morning).toEqual([
    'Rencana hari ini',
    'Jadwal: 08.00 Vitamin, 17.00 Senam',
    'Tagihan: Listrik Rp1.000.000 besok, Internet Rp1.000.000 3 hari lagi',
    'Makan: sarapan Bubur, malam Soto',
    'Nunggu jawabanmu: 2 uang',
    'Belanja: 5 belum dibeli, baru Telur',
    'Sebentar lagi: Vaksin besok, Ulang tahun Wulan 7 hari lagi',
    'Baru: catatan dari Wulan',
  ])
})

test('the evening holds what was spent, what is left and tomorrow', () => {
  expect(lettersFor().evening).toEqual([
    'Hari ini keluar Rp250.000',
    'Sisa pos: Bensin habis, Jajan Rp100.000, Makan Rp300.000',
    'Masuk: Rp1.000.000',
    'Besok: 09.00 Vaksin',
    'Tagihan: Listrik Rp1.000.000 besok',
    'Makan besok: siang Rawon',
    'Nunggu jawabanmu: 2 uang',
    'Belanja: 5 belum dibeli, baru Telur',
    'Baru: catatan dari Wulan',
    'Ada uang keluar atau masuk yang kelewat? Pencet buat catat',
  ])
})

test('asks whether money was missed until one of them has answered', () => {
  const evening = (isChecked: boolean) =>
    planLetters({
      now: new Date('2026-03-10T20:05:00+07:00'),
      person,
      facts: { ...full, today: { ...full.today, isChecked } },
      occurrences,
      mailBills: [],
      more: NO_LINES,
    })[1]
  expect(evening(false)).toMatchObject({
    url: '/money/missed?day=2026-03-10',
    answers: [{ label: 'Nggak ada', kind: 'day', ref: '2026-03-10' }],
  })
  expect(evening(true)?.body).not.toContain('kelewat')
  expect(evening(true)?.url).toBe('/money')
  expect(evening(true)?.answers).toBeUndefined()
})

test('no amount is left when amounts are hidden', () => {
  const { morning, evening } = lettersFor({ person: { hidesAmounts: true } })
  expect([...(morning ?? []), ...(evening ?? [])].join(' ')).not.toContain('Rp')
  expect(evening?.slice(0, 2)).toEqual([
    'Rangkuman hari ini',
    'Sisa pos: Bensin habis, Jajan tinggal dikit, Makan aman',
  ])
})

test('an empty morning stays silent, a quiet evening still says so', () => {
  const { morning, evening } = lettersFor({ facts: empty, occurrences: [] })
  expect(morning).toBeNull()
  expect(evening).toEqual([
    'Hari ini nggak ada uang keluar',
    'Ada uang keluar atau masuk yang kelewat? Pencet buat catat',
  ])
})

test('what is switched off is left out of both', () => {
  const muted = ['money', 'bills', 'menu', 'review', 'shopping', 'dates', 'shared']
  expect(lettersFor({ person: { muted } })).toEqual({
    morning: ['Rencana hari ini', 'Jadwal: 08.00 Vitamin, 17.00 Senam'],
    evening: null,
  })
})

test('a finished list and a long day stay short', () => {
  const facts = { ...empty, events: [event({ kind: 'shopping_done' })] }
  const busy = [1, 2, 3, 4, 5, 6].map((hour) =>
    occurrence(`Acara ${hour}`, `10T0${hour}:00`),
  )
  expect(lettersFor({ facts, occurrences: busy }).morning).toEqual([
    'Rencana hari ini',
    'Jadwal: 01.00 Acara 1, 02.00 Acara 2, 03.00 Acara 3, 04.00 Acara 4, dan 2 lagi',
    'Belanja: udah beres semua',
  ])
})

test('someone without a habit is invited to move, without any figure', () => {
  const { morning } = lettersFor({ person: { needsExercise: true }, facts: empty })
  expect(morning?.at(-1)).toMatch(/^Olahraga: /)
})

test('a bill from the mail and the same bill in the plan are said once', () => {
  const bill = { id: 'one', isAutomatic: false, isEstimated: false }
  const mailBills = [
    { ...bill, name: 'Listrik PLN', amount: 350_000, day: '2026-03-11' },
    { ...bill, name: 'Sewa rumah', amount: 5, day: '2026-03-10' },
    { ...bill, name: 'Musik', amount: null, day: '2026-03-12', isAutomatic: true },
  ]
  const { morning } = lettersFor({
    mailBills,
    occurrences: [occurrence('Bayar Listrik PLN', '10T08:00', 'tagihan')],
    more: { morning: ['Paket: contoh'], evening: [] },
  })
  expect(morning?.slice(1, 4)).toEqual([
    'Tagihan: Listrik PLN Rp350.000 besok, Musik diperpanjang 2 hari lagi, Internet Rp1.000.000 3 hari lagi',
    'Makan: sarapan Bubur, malam Soto',
    'Nunggu jawabanmu: 2 uang',
  ])
  expect(morning).toContain('Paket: contoh')
})
