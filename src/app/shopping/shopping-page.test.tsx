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

function show(path: string, shopping: unknown[]) {
  setTables({
    profiles,
    accounts: [{ id: 'bank', name: 'Rekening', type: 'bank', initial_balance: 0 }],
    recipes: [{ id: 'soup', name: 'Soto', ingredients: 'Ayam\nKunyit\nGaram' }],
    meal_plans: [
      { id: 'm', meal_date: '2026-12-10', meal_type: 'malam', recipe_id: 'soup' },
    ],
    shopping_items: shopping,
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

test('puts the ingredients of the menu on the list, without what is already there', async () => {
  const cleared = { is_done: true, cleared_at: '2026-12-10T08:00:00Z' }
  const { user } = show('/meals/shopping', [item('ayam'), item('Garam', cleared)])
  await user.click(await screen.findByRole('button', { name: 'Masukkan 1 bahan' }))
  await waitFor(() =>
    expect(recordedWrites).toEqual([
      { table: 'shopping_items', action: 'insert', value: [{ title: 'Kunyit' }] },
    ]),
  )
  expect(screen.queryByText('Garam')).toBeNull()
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

test('the first page says what is still to buy', async () => {
  show('/', [item('Telur', { is_done: true }), item('Sabun'), item('Beras')])
  expect(
    await screen.findByRole('link', { name: 'Belanja 2 belum dibeli' }),
  ).toBeVisible()
})
