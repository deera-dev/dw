import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

const bill = (name: string) => ({
  type: 'bill',
  pocketId: name.toLowerCase(),
  name,
  amount: 375_000,
  category: name,
  dueOn: '2026-12-11',
  hasMoney: true,
})

const reminder = (title: string, time: string) => ({
  reminder_id: title,
  title,
  occurs_at: `2026-12-${time}:00+07:00`,
})

const expense = (id: string, amount: number, date: string) => ({
  id,
  account_id: 'bank',
  amount,
  category: 'Makan',
  description: 'Soto',
  type: 'pengeluaran',
  recorded_by: 'first',
  transaction_date: date,
  created_at: `${date}T08:00:00+07:00`,
})

function openAt(time: string, tables: Record<string, unknown> = {}) {
  vi.useFakeTimers({ now: new Date(`2026-12-10T${time}:00+07:00`), toFake: ['Date'] })
  setTables({
    profiles,
    money_todo: [],
    v_today_meals: [
      { id: 'lunch', meal_type: 'siang', menu_description: 'Soto ayam' },
      { id: 'dinner', meal_type: 'malam', menu_description: 'Sayur asem' },
    ],
    f_today_reminders: [
      reminder('Vitamin', '10T08:00'),
      reminder('Telepon tukang', '10T16:00'),
    ],
    f_upcoming_reminders: [reminder('Senam', '11T07:00')],
    ...tables,
  })
  return renderApp()
}

const isBefore = (first: HTMLElement, second: HTMLElement) =>
  Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING)

beforeEach(() => setSignedIn(true))

afterEach(() => {
  vi.useRealTimers()
})

test('the morning starts with what has to be done, three at most', async () => {
  openAt('07:00', {
    money_todo: ['Internet', 'Listrik', 'Air', 'Sampah'].map(bill),
  })
  const first = await screen.findByText(/Bayar Internet/)
  const today = await screen.findByRole('list', { name: 'Hari ini' })
  expect(isBefore(first, today)).toBe(true)
  expect(screen.queryByText(/Bayar Sampah/)).toBeNull()
  expect(screen.getByRole('link', { name: '1 lagi di Uang' })).toBeVisible()
  expect(today).toHaveTextContent('08.00 Vitamin')
  expect(today).toHaveTextContent('Soto ayam')
})

test('midday leads with lunch and leaves out what has passed', async () => {
  openAt('12:10')
  expect(await screen.findByRole('link', { name: /Makan siang/ })).toHaveTextContent(
    'Soto ayam',
  )
  const today = await screen.findByRole('list', { name: 'Hari ini' })
  expect(today).toHaveTextContent('16.00 Telepon tukang')
  expect(today).toHaveTextContent('1 sudah lewat')
  expect(today).toHaveTextContent('Malam Sayur asem')
  expect(within(today).queryByText('Vitamin')).toBeNull()
})

test('the afternoon asks for a dinner menu when there is none', async () => {
  const { user } = openAt('17:20', { v_today_meals: [] })
  const dinner = await screen.findByRole('link', { name: /Makan malam/ })
  expect(dinner).toHaveTextContent('Belum ada menu')
  await user.click(dinner)
  expect(await screen.findByRole('dialog', { name: 'Malam, Hari ini' })).toBeVisible()
})

test('the evening shows what went out today and what tomorrow brings', async () => {
  openAt('21:00', {
    transactions: [
      expense('today', 52_000, '2026-12-10'),
      expense('second', 20_000, '2026-12-10'),
      expense('yesterday', 90_000, '2026-12-09'),
    ],
  })
  const spent = await screen.findByRole('link', { name: /Keluar hari ini/ })
  expect(spent).toHaveTextContent('Rp72.000')
  const tomorrow = await screen.findByRole('list', { name: 'Besok' })
  await waitFor(() => expect(tomorrow).toHaveTextContent('07.00 Senam'))
  expect(tomorrow).toHaveTextContent('Belum ada menu')
})

test('exercise shows at the time it usually happens, until it is done', async () => {
  openAt('17:20')
  expect(
    await screen.findByRole('link', { name: /Olahraga .* gerakan lagi/ }),
  ).toBeVisible()
})

test('exercise stays out of the morning when it is done in the afternoon', async () => {
  openAt('07:00')
  await screen.findByRole('list', { name: 'Hari ini' })
  expect(screen.queryByRole('link', { name: /gerakan lagi/ })).toBeNull()
})
