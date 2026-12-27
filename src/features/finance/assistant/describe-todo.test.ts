import { expect, test } from 'vitest'
import { describeTodo } from './describe-todo'
import type { Todo } from './todo'

const TODAY = '2027-01-14'
const say = (todo: Todo) => {
  const { title, detail } = describeTodo(todo, TODAY)
  return `${title} | ${detail}`
}

const bill: Todo = {
  type: 'bill',
  pocketId: 'internet',
  name: 'Internet',
  amount: 375_000,
  category: 'Internet',
  dueOn: '2027-01-15',
  hasMoney: true,
}

const hold: Todo = {
  type: 'hold',
  pocketId: 'food',
  name: 'Makan',
  amount: 180_000,
  endsOn: '2027-01-31',
  perDay: 76_111,
  category: 'Makan di luar',
  usualTimes: 5,
  allowedTimes: 2,
}

test('a bill says when it is due and whether the money is there', () => {
  expect(say(bill)).toBe('Bayar Internet, 375.000 | Terakhir besok, uangnya sudah ada')
  expect(say({ ...bill, dueOn: '2027-01-12', hasMoney: false })).toBe(
    'Bayar Internet, 375.000 | Harusnya 12 Januari, uangnya belum disisihkan',
  )
})

test('holding back names the category, how often, and why', () => {
  expect(say(hold)).toBe(
    'Makan di luar 2 kali lagi saja | Makan kurang 180.000 buat sampai 31 Januari',
  )
  expect(say({ ...hold, allowedTimes: 0 })).toMatch(/^Tahan dulu Makan di luar \|/)
  expect(say({ ...hold, allowedTimes: null })).toMatch(/^Tahan dulu Makan di luar \|/)
})

test('an overspent pocket speaks about the pocket', () => {
  expect(say({ type: 'over', pocketId: 'home', name: 'Rumah', amount: 45_000 })).toBe(
    'Rumah lebih 45.000 | Tutup dari pos lain',
  )
})
