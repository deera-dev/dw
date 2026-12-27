import { expect, test } from 'vitest'
import { recordedWrites, setTables } from '@/test/fake-supabase'
import { putBackBought } from './prices-api'

test('undoing a receipt puts back what it took off the list', async () => {
  const created_at = '2026-12-10T03:00:00.123456+00:00'
  setTables({ item_prices: [{ title: 'Telur', created_at }] })
  await putBackBought('entry')
  expect(recordedWrites).toEqual([
    {
      table: 'shopping_items',
      action: 'update',
      value: { is_done: false, cleared_at: null },
    },
  ])
})

test('a receipt without prices leaves the list alone', async () => {
  setTables({ item_prices: [] })
  await putBackBought('entry')
  expect(recordedWrites).toEqual([])
})
