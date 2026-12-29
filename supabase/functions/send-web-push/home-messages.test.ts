import { expect, test } from 'vitest'
import { type HomeFacts, planHome } from './home-messages.ts'
import { person } from './letter-sample.ts'

const order = {
  date: '2026-03-10',
  meal: 'siang',
  askAt: '11:15',
  isChosen: false,
  ideas: [
    { name: 'Ayam Contoh', kind: 'shop', price: 45_000 },
    { name: 'Soto', kind: 'dish', price: null },
  ],
}
const home: HomeFacts = {
  order,
  staples: { added: ['Galon', 'Susu'], ask: 'Beras' },
}
const at = (clock: string) => new Date(`2026-03-10T${clock}:00+07:00`)
const askedAt = (clock: string, facts = home, asked = person) =>
  planHome(at(clock), facts).messages(asked)

test('offers what to order shortly before the meal', () => {
  expect(askedAt('11:14')).toEqual([])
  expect(askedAt('11:15')).toMatchObject([
    {
      key: 'order:2026-03-10:siang',
      title: 'Mau order apa buat makan siang?',
      body: 'Ayam Contoh, sekitar Rp45.000\nSoto',
    },
  ])
  expect(askedAt('12:45')).toEqual([])
})

test('stays quiet once the meal is chosen or there is nothing to offer', () => {
  expect(askedAt('11:20', { ...home, order: { ...order, isChosen: true } })).toEqual([])
  expect(askedAt('11:20', { ...home, order: { ...order, ideas: [] } })).toEqual([])
})

test('leaves the price out when amounts are hidden', () => {
  const [asked] = askedAt('11:20', home, { ...person, hidesAmounts: true })
  expect(asked?.body).toBe('Ayam Contoh\nSoto')
})

test('what runs out is a line in the morning, and a question in the evening', () => {
  const { lines } = planHome(at('07:00'), home)
  expect(lines(person)).toEqual({
    morning: ['Mau habis, udah masuk daftar belanja: Galon, Susu'],
    evening: ['Beras masih ada? Jawab di Beranda'],
  })
  expect(lines({ ...person, muted: ['shopping'] })).toEqual({ morning: [], evening: [] })
})

test('a part that could not be read leaves the others', () => {
  const { messages, lines } = planHome(at('11:20'), { ...home, staples: null })
  expect(messages(person)).toHaveLength(1)
  expect(lines(person)).toEqual({ morning: [], evening: [] })
  expect(askedAt('11:20', { ...home, order: null })).toEqual([])
})
