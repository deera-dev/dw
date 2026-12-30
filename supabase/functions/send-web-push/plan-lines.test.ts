import { expect, test } from 'vitest'
import { planHome } from './home-messages.ts'
import { person } from './letter-sample.ts'
import { type PlanFacts, planLines } from './plan-lines.ts'

const monday = new Date('2026-03-09T07:05:00+07:00')
const tuesday = new Date('2026-03-10T07:05:00+07:00')
const plan: PlanFacts = { status: 'waiting', isOn: true, isUndone: false, filledAt: null }
const filled: PlanFacts = {
  ...plan,
  status: 'divided',
  filledAt: '2026-03-10T05:30:00+07:00',
}

test('says once that the month was divided', () => {
  const said = ['Uang bulan ini udah aku bagi per pos, masih bisa kamu ubah']
  expect(planLines(tuesday, filled, person)).toEqual(said)
  expect(planLines(new Date('2026-03-11T07:05:00+07:00'), filled, person)).toEqual([])
})

test('what is missing is said on Mondays only', () => {
  const short: PlanFacts = { ...plan, status: 'short', left: -250_000 }
  const unknown: PlanFacts = {
    ...plan,
    status: 'needs_balance',
    withoutBalance: ['BCA', 'blu'],
  }
  expect(planLines(monday, short, person)).toEqual([
    'Uang bulan ini belum cukup buat dibagi, kurang Rp250.000',
  ])
  expect(planLines(monday, short, { ...person, hidesAmounts: true })[0]).not.toMatch(/\d/)
  expect(planLines(monday, unknown, person)).toEqual([
    'Isi saldo BCA, blu dulu, biar uangnya bisa aku bagi',
  ])
  expect(planLines(tuesday, short, person)).toEqual([])
})

test('stays quiet while waiting, switched off, taken back, or muted', () => {
  const short: PlanFacts = { ...plan, status: 'short', left: -1 }
  expect(planLines(monday, plan, person)).toEqual([])
  expect(planLines(monday, { ...short, isOn: false }, person)).toEqual([])
  expect(planLines(monday, { ...short, isUndone: true }, person)).toEqual([])
  const { lines } = planHome(tuesday, { staples: null, order: null, plan: filled })
  expect(lines({ ...person, muted: ['money'] }).morning).toEqual([])
  expect(lines(person).morning).toHaveLength(1)
})
