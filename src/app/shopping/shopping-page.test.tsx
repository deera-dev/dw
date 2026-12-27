import { screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { sampleAdvice } from '@/features/finance/assistant/sample-advice'
import {
  recordedCalls,
  recordedWrites,
  setSignedIn,
  setTables,
} from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

const item = (title: string, patch = {}) => ({
  id: title,
  title,
  is_done: false,
  cleared_at: null,
  ...patch,
})

const price = (title: string, amount: number) => ({
  title,
  unit: 'piece',
  price: amount,
  total: amount,
  bought_on: '2026-12-08',
})

function show(path: string, shopping: unknown[], prices: unknown[] = []) {
  setTables({
    profiles,
    accounts: [{ id: 'bank', name: 'Rekening', type: 'bank', initial_balance: 0 }],
    recipes: [
      { id: 'soup', name: 'Soto', ingredients: 'Ayam\nKunyit\nGaram' },
      { id: 'tempeh', name: 'Tempe goreng', ingredients: 'Tempe\nGaram' },
    ],
    meal_plans: [
      {
        id: 'm',
        meal_date: '2026-12-10',
        meal_type: 'malam',
        menu_description: 'Soto',
        recipe_id: 'soup',
      },
    ],
    shopping_items: shopping,
    latest_item_prices: prices,
    purchase_advice: sampleAdvice(),
    record_purchase: { id: 'x', status: 'recorded' },
  })
  return renderApp(path)
}

beforeEach(() => {
  setSignedIn(true)
  vi.useFakeTimers({ now: new Date('2026-12-10T16:00:00+07:00'), toFake: ['Date'] })
})

afterEach(() => {
  vi.useRealTimers()
})

test('what the menu needs is on the list by itself, and one tap keeps it', async () => {
  const cleared = { is_done: true, cleared_at: '2026-12-10T08:00:00Z' }
  const { user } = show('/meals/shopping', [item('ayam'), item('Garam', cleared)])
  await user.click(await screen.findByRole('checkbox', { name: /^Kunyit Dari menu/ }))
  await waitFor(() =>
    expect(recordedWrites).toEqual([
      {
        table: 'shopping_items',
        action: 'insert',
        value: [{ title: 'Kunyit', is_done: true }],
      },
    ]),
  )
  expect(screen.queryByRole('checkbox', { name: /Garam/ })).toBeNull()
})

test('an ingredient that is still at home leaves the list', async () => {
  const { user } = show('/meals/shopping', [item('ayam'), item('Garam')])
  await user.click(await screen.findByRole('button', { name: 'Ubah Kunyit' }))
  await user.click(await screen.findByRole('button', { name: 'Hapus' }))
  await user.click(await screen.findByRole('button', { name: 'Hapus' }))
  await waitFor(() =>
    expect(recordedWrites).toMatchObject([
      {
        action: 'insert',
        value: [{ title: 'Kunyit', is_done: true, cleared_at: expect.any(String) }],
      },
    ]),
  )
})

test('what a receipt or bank mail recorded is only taken off the list', async () => {
  const { user } = show('/meals/shopping', [item('Telur', { is_done: true })])
  await user.click(await screen.findByRole('button', { name: 'Belanja selesai' }))
  await user.click(await screen.findByRole('button', { name: 'Coret dari daftar aja' }))
  await waitFor(() => expect(recordedWrites).toHaveLength(1))
  expect(recordedCalls.some(({ name }) => name === 'record_purchase')).toBe(false)
  expect(await screen.findByText('Udah dicoret dari daftar.')).toBeVisible()
})

test('finishing records one expense and clears only what was bought', async () => {
  const { user } = show('/meals/shopping', [
    item('Telur', { is_done: true }),
    item('Sabun'),
  ])
  await user.click(await screen.findByRole('button', { name: 'Belanja selesai' }))
  await user.type(await screen.findByLabelText('Jumlah'), '85000')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(recordedWrites).toHaveLength(1))
  expect(
    recordedCalls.find(({ name }) => name === 'record_purchase')?.args,
  ).toMatchObject({ p_purchase: { name: 'Belanja', price: 85_000, category: 'Belanja' } })
  expect(recordedWrites[0]).toMatchObject({
    table: 'shopping_items',
    action: 'update',
    value: { cleared_at: expect.any(String) },
  })
})

test('fills in the amount only when every price is known', async () => {
  const basket = [item('Telur', { is_done: true }), item('Beras', { is_done: true })]
  const known = [price('Telur', 28_000), price('Beras', 70_000)]
  const { user } = show('/meals/shopping', basket, known)
  await user.click(await screen.findByRole('button', { name: 'Belanja selesai' }))
  expect(await screen.findByLabelText('Jumlah')).toHaveValue('98.000')
})

test('the first page says what is still to buy', async () => {
  show('/', [item('Telur', { is_done: true }), item('Sabun'), item('Beras')])
  expect(
    await screen.findByRole('link', { name: 'Belanja 5 belum dibeli' }),
  ).toBeVisible()
})

test('adds up the prices of the last receipts and says what it does not know', async () => {
  show(
    '/meals/shopping',
    [item('Telur satu papan'), item('Sabun')],
    [price('Telur', 28_000)],
  )
  expect(await screen.findByText('Sekitar 28.000')).toBeVisible()
  expect(
    screen.getByText(
      'Kira-kira Rp28.000 buat 1 dari 5 barang. Sisanya belum ada harganya.',
    ),
  ).toBeVisible()
})

test('warns when the list costs more than what is left for it', async () => {
  show('/meals/shopping', [item('Beras')], [price('Beras', 9_000_000)])
  expect(await screen.findByText(/^Kurang Rp.* dari yang bisa dipakai\.$/)).toBeVisible()
})

test('offers a cheaper recipe only when the list costs too much', async () => {
  const prices = [price('Ayam', 9_000_000), price('Tempe', 8_000)]
  const { user } = show('/meals/shopping', [item('Ayam'), item('Garam')], prices)
  expect(await screen.findByText('Soto jadi Tempe goreng')).toBeVisible()
  await user.click(
    screen.getByRole('button', { name: 'Ganti menunya jadi Tempe goreng' }),
  )
  await waitFor(() => expect(recordedWrites).toHaveLength(2))
  expect(recordedWrites).toMatchObject([
    {
      table: 'meal_plans',
      action: 'upsert',
      value: [{ meal_date: '2026-12-10', meal_type: 'malam', recipe_id: 'tempeh' }],
    },
    { table: 'shopping_items', action: 'delete' },
  ])
})

test('keeps the menu when the list fits what is left', async () => {
  const prices = [price('Ayam', 20_000), price('Tempe', 8_000)]
  show('/meals/shopping', [item('Ayam'), item('Garam')], prices)
  expect(await screen.findByText('Sekitar 20.000')).toBeVisible()
  expect(screen.queryByText('Menu yang lebih murah')).toBeNull()
})

test('something taken off the list by mistake can be put back', async () => {
  const cleared = { is_done: true, cleared_at: '2026-12-10T08:00:00Z' }
  const { user } = show('/meals/shopping', [item('Garam', cleared)])
  await user.click(await screen.findByText('Baru dibeli, 1 barang'))
  await user.click(screen.getByRole('button', { name: 'Balikin Garam' }))
  await waitFor(() =>
    expect(recordedWrites).toEqual([
      {
        table: 'shopping_items',
        action: 'update',
        value: { is_done: false, cleared_at: null },
      },
    ]),
  )
})
