import { screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { recordedCalls, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'
import type { MoneyPlan } from '../plan'
import { samplePlan, samplePocket } from '../sample-plan'

const row = (day: string, category: string, amount: number) => ({
  id: `${day} ${category}`,
  account_id: 'bank',
  amount,
  category,
  description: null,
  type: 'pengeluaran',
  recorded_by: 'first',
  transaction_date: day,
  created_at: `${day}T08:00:00+07:00`,
})

function show(plan: MoneyPlan | null, transactions: unknown[], patch = {}) {
  setTables({
    profiles,
    transactions,
    accounts: [
      {
        id: 'bank',
        name: 'Rekening',
        type: 'bank',
        initial_balance: 3_000_000,
        ...patch,
      },
    ],
    account_transfers: [],
    money_plan: plan,
    save_pocket: 'created',
  })
  return renderApp('/money/plan')
}

const callsOf = (name: string) =>
  recordedCalls.filter((call) => call.name === name).map(({ args }) => args)

beforeEach(() => {
  setSignedIn(true)
  vi.useFakeTimers({ now: new Date('2026-12-10T16:00:00+07:00'), toFake: ['Date'] })
})

afterEach(() => {
  vi.useRealTimers()
})

test('one tap divides a new month, with a pocket for what had none', async () => {
  const plan = samplePlan({
    isAllocated: false,
    pockets: [samplePocket('Belanja', { previousAllocated: 1_000_000 })],
  })
  const { user } = show(plan, [
    row('2026-11-02', 'Belanja', 900_000),
    row('2026-11-05', 'Internet', 375_000),
    row('2026-11-06', 'Internet', 20_000),
  ])
  await user.click(await screen.findByRole('button', { name: 'Pakai pembagian ini' }))
  await waitFor(() => expect(callsOf('save_allocations')).toHaveLength(1))
  expect(callsOf('save_pocket')).toMatchObject([
    { p_id: null, p_name: 'Internet', p_categories: ['Internet'] },
  ])
  expect(callsOf('save_allocations')).toEqual([
    { p_month: '2026-12-01', p_amounts: { Belanja: 1_000_000, created: 400_000 } },
  ])
  expect(callsOf('save_budget_settings')).toEqual([])
})

test('the first draft shows the money it divides', async () => {
  show(null, [row('2026-11-02', 'Belanja', 900_000)])
  expect(
    await screen.findByText('Uang sekarang Rp2.100.000, dari saldo akun.'),
  ).toBeVisible()
  expect(screen.getByText('Sisa Rp1.200.000 belum dibagi.')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Bagi sendiri' })).toBeVisible()
})

test('asks for a balance that DW does not know before the first draft', async () => {
  show(null, [row('2026-11-02', 'Belanja', 900_000)], { is_balance_known: false })
  expect(await screen.findByText(/^Isi dulu saldo Rekening di Akun/)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Pakai pembagian ini' })).toBeNull()
})

test('a later month is drafted even when a balance is unknown', async () => {
  const plan = samplePlan({ isAllocated: false })
  show(plan, [], { is_balance_known: false })
  expect(await screen.findByRole('button', { name: 'Pakai pembagian ini' })).toBeVisible()
})

test('with too few records it says when the draft comes', async () => {
  show(null, [row('2026-12-08', 'Belanja', 900_000)])
  expect(await screen.findByText(/^Mulai .*1 Feb/)).toBeVisible()
})
