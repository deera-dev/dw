import { screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { samplePlan, samplePocket } from '@/features/finance/plan/sample-plan'
import { addDays } from '@/shared/local-date'
import { setTables } from '@/test/fake-supabase'
import { invoke } from '@/test/stand-in-claude'
import { ask, startChat, tables, today } from './test-support/chat'

beforeEach(startChat)
afterEach(() => expect(invoke).not.toHaveBeenCalled())

const pay = (id: string, day: string, amount: number, category: string) => ({
  id,
  account_id: 'bank',
  amount,
  category,
  description: null,
  type: 'pengeluaran',
  recorded_by: 'first',
  transaction_date: day,
  created_at: `${day}T08:00:00+07:00`,
})

test('what is left in a pocket', async () => {
  const pocket = samplePocket('Jajan', { allocated: 300_000, spent: 50_000 })
  setTables({ ...tables, money_plan: samplePlan({ pockets: [pocket] }) })
  await ask('sisa uang jajan berapa?')
  expect(await screen.findByText('Sisa Rp250.000.')).toBeVisible()
  expect(screen.getByText('Jatahnya Rp300.000, kepakai Rp50.000.')).toBeVisible()
  expect(screen.getByText('Joji')).toBeVisible()
})

test('a pocket that ran over makes Joji hiss', async () => {
  const pocket = samplePocket('Jajan', { allocated: 100_000, spent: 150_000 })
  setTables({ ...tables, money_plan: samplePlan({ pockets: [pocket] }) })
  await ask('sisa jajan berapa?')
  expect(await screen.findByText('Hsss, lebih Rp50.000.')).toBeVisible()
})

test('where the money of this week went', async () => {
  setTables({
    ...tables,
    transactions: [
      pay('now', today, 90_000, 'Jajan'),
      pay('before', addDays(today, -7), 40_000, 'Jajan'),
      pay('long ago', addDays(today, -60), 1_000, 'Lama'),
    ],
  })
  await ask('minggu ini boros di mana?')
  expect(await screen.findByText('Hsss, Jajan.')).toBeVisible()
  expect(screen.getByText('Rp80.000 di atas biasanya.')).toBeVisible()
  expect(screen.getByText('Rp90.000, biasanya Rp10.000')).toBeVisible()
})

test('when something was bought last, and what is in the accounts', async () => {
  setTables({ ...tables, transactions: [pay('fuel', today, 100_000, 'Bensin')] })
  const user = await ask('kapan terakhir isi bensin?')
  expect(await screen.findByText('Hari ini.')).toBeVisible()
  await user.type(screen.getByLabelText('Tanya atau catat'), 'saldo BCA berapa?{Enter}')
  expect(await screen.findByText('-Rp100.000, menurut catatan DW.')).toBeVisible()
})

test('what still has to be bought', async () => {
  const item = { id: 'eggs', title: 'Telur', is_done: false, cleared_at: null }
  setTables({
    ...tables,
    shopping_items: [item, { ...item, id: 'rice', title: 'Beras', is_done: true }],
  })
  await ask('apa aja yang harus dibeli?')
  expect(await screen.findByText('Ada 1 yang belum dibeli.')).toBeVisible()
  expect(screen.getByText('Telur.')).toBeVisible()
})
