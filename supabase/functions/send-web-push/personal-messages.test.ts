import { expect, test } from 'vitest'
import type { PushPerson } from './facts.ts'
import { empty, occurrence, person } from './letter-sample.ts'
import { joinMessages } from './message.ts'
import type { Errand, PersonalFacts } from './personal-facts.ts'
import { planPersonal } from './personal-messages.ts'
import { planFor } from './plan.ts'

const nothing: PersonalFacts = {
  errands: [],
  facts: [],
  outings: [],
  trips: [],
  area: null,
}
const wulan: PushPerson = { ...person, id: 'wulan', name: 'wulan' }

function errand(title: string, patch: Partial<Errand> = {}): Errand {
  return {
    id: title,
    title,
    assignedTo: 'denny',
    assignedName: 'denny',
    createdBy: 'wulan',
    createdName: 'wulan',
    createdAt: '2026-03-10T09:00:00+07:00',
    dueOn: null,
    dueTime: null,
    doneAt: null,
    doneBy: null,
    doneName: null,
    ...patch,
  }
}

const at = (clock: string) => new Date(`2026-03-10T${clock}:00+07:00`)
const plan = (clock: string, facts: Partial<PersonalFacts>, occurrences = [visit]) =>
  planPersonal(at(clock), { ...nothing, ...facts }, occurrences)

const visit = occurrence('Arisan', '11T09:00')
const outing = {
  reminderId: 'Arisan',
  place: 'Rumah Bu Contoh',
  travelMinutes: 45,
  bring: ['kue', 'payung'],
}

test('an errand is told to who gets it, with a button', () => {
  const { messages } = plan('09:01', {
    errands: [errand('Beli galon', { dueOn: '2026-03-10', dueTime: '17:00' })],
  })
  expect(messages(wulan)).toEqual([])
  expect(messages(person)).toMatchObject([
    {
      title: 'Wulan nitip: Beli galon',
      body: 'Buat hari ini jam 17.00.',
      switch: 'errands',
      answers: [{ kind: 'errand', ref: 'Beli galon', answer: 'yes' }],
    },
  ])
})

test('an errand for anyone reaches the other one, and rings at its time', () => {
  const errands = [
    errand('Ambil paket', {
      assignedTo: null,
      createdBy: 'denny',
      dueOn: '2026-03-10',
      dueTime: '17:00',
    }),
  ]
  const titles = (clock: string, who: PushPerson) =>
    plan(clock, { errands })
      .messages(who)
      .map(({ title }) => title)
  expect(titles('17:05', person)).toEqual(['Ambil paket'])
  expect(titles('17:05', wulan)).toEqual(['Wulan nitip: Ambil paket', 'Ambil paket'])
  expect(titles('17:20', person)).toEqual([])
})

test('who asked hears that it is done, but not about their own work', () => {
  const doneAt = '2026-03-10T12:00:00+07:00'
  const errands = [errand('Beli galon', { doneAt, doneBy: 'denny', doneName: 'denny' })]
  const { messages } = plan('12:01', { errands })
  expect(messages(person)).toEqual([])
  expect(messages(wulan)).toMatchObject([
    { title: 'Udah beres: Beli galon', body: 'Dikerjain Denny.' },
  ])
})

test('the letters follow an errand until it is done', () => {
  const errands = [
    errand('Beli galon', { dueOn: '2026-03-10' }),
    errand('Urus pajak', { dueOn: '2026-03-08' }),
    errand('Ganti lampu'),
    errand('Kirim paket', { dueOn: '2026-03-11' }),
    errand('Kapan-kapan', { dueOn: '2026-03-20' }),
  ]
  const { lines } = plan('07:00', { errands }, [])
  expect(lines(person)).toEqual({
    morning: ['Tugas: Beli galon, Urus pajak (kelewat 2 hari), Ganti lampu'],
    evening: ['Belum beres: Beli galon, Urus pajak', 'Tugas besok: Kirim paket'],
  })
  expect(lines(wulan)).toEqual({
    morning: [],
    evening: ['Denny belum sempat: Beli galon, Urus pajak'],
  })
  expect(lines({ ...person, muted: ['errands'] })).toEqual({ morning: [], evening: [] })
})

test('the evening before says when to leave and what to bring', () => {
  const trips = [
    { id: 't', destination: 'Bandung', day: '2026-03-11', left: ['Charger'] },
  ]
  expect(plan('20:00', { outings: [outing], trips }).lines(person)).toEqual({
    morning: [],
    evening: [
      'Berangkat: jam 08.15 ke Rumah Bu Contoh',
      'Bawa: kue, payung',
      'Belum siap buat ke Bandung: Charger',
    ],
  })
})

test('leaving rings a quarter of an hour before, also in quiet hours', () => {
  const flight = occurrence('Pesawat', '10T05:30')
  const early = { ...outing, reminderId: 'Pesawat', place: 'Bandara', travelMinutes: 90 }
  const noticesAt = (clock: string) => {
    const messages = planFor(person, {
      now: at(clock),
      facts: empty,
      occurrences: [flight],
      additions: [plan(clock, { outings: [early] }, [flight])],
    })
    return joinMessages(messages).map(({ notice }) => [notice.title, notice.body])
  }
  expect(noticesAt('03:44')).toEqual([])
  expect(noticesAt('03:45')).toEqual([
    ['Berangkat jam 04.00', 'Pesawat jam 05.30 di Bandara.\nBawa: kue, payung.'],
  ])
  expect(noticesAt('04:00')).toEqual([])
})

test('the lock screen keeps the place and the things of a health visit away', () => {
  const doctor = occurrence('Kontrol', '10T09:00', 'kontrol_dokter')
  const visitToDoctor = { ...outing, reminderId: 'Kontrol', place: 'RS Contoh' }
  const { messages, lines } = plan('08:05', { outings: [visitToDoctor] }, [doctor])
  const said = JSON.stringify([messages(person), lines(person)])
  expect(said).toContain('Berangkat: jam 08.15 buat Kontrol')
  expect(said).not.toMatch(/RS Contoh|payung/)
})

test('a document speaks up early, then every week, then in the last days', () => {
  const told = (dueOn: string) =>
    plan('07:00', {
      facts: [{ id: 'f', kind: 'document', title: 'STNK motor', dueOn, remindDays: 30 }],
    }).lines(person).morning
  expect(told('2026-04-09')).toEqual(['Perlu diurus: STNK motor 30 hari lagi'])
  expect(told('2026-04-08')).toEqual([])
  expect(told('2026-03-24')).toEqual(['Perlu diurus: STNK motor 14 hari lagi'])
  expect(told('2026-03-13')).toEqual(['Perlu diurus: STNK motor 3 hari lagi'])
  expect(told('2026-03-03')).toEqual(['Perlu diurus: STNK motor kelewat 7 hari'])
})
