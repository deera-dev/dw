import { screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { recordedCalls, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'
import type { MoneyPlan } from './plan'
import { samplePlan } from './sample-plan'

const transaction = {
  id: 'groceries',
  account_id: 'bank',
  amount: 412_000,
  category: 'Belanja',
  description: null,
  type: 'pengeluaran',
  recorded_by: 'second',
  transaction_date: '2026-12-10',
  created_at: '2026-12-10T08:00:00+07:00',
}

const account = { id: 'bank', name: 'Rekening', type: 'bank', initial_balance: 0 }

function show(plan: MoneyPlan | null, path = '/money/plan') {
  setTables({
    profiles,
    transactions: [transaction, { ...transaction, id: 'parking', category: 'Parkir' }],
    accounts: [account],
    money_plan: plan,
  })
  return renderApp(path)
}

const lastCall = (name: string) =>
  recordedCalls.filter((call) => call.name === name).at(-1)?.args

const closed = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

beforeEach(() => setSignedIn(true))

test('shows what is left in every pocket', async () => {
  show(samplePlan())
  expect(await screen.findByText('Rp300.000')).toBeVisible()
  expect(screen.getByRole('link', { name: /^Makan Sisa 490.000/ })).toBeVisible()
  expect(screen.getByRole('link', { name: /^Jajan Wulan Lebih 60.000/ })).toBeVisible()
  expect(
    screen.getByRole('link', {
      name: /^Dana darurat 9.000.000 dari 18.000.000, bulan ini 1.500.000/,
    }),
  ).toBeVisible()
})

test('divides the money of the month and shows what is left while typing', async () => {
  const { user } = show(samplePlan())
  await user.click(await screen.findByRole('button', { name: 'Bagi uang' }))
  const food = await screen.findByLabelText('Makan')
  expect(food).toHaveValue('2.800.000')
  await user.clear(food)
  await user.type(food, '2900000')
  expect(screen.getByRole('status')).toHaveTextContent('Rp200.000')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await closed()
  expect(lastCall('save_allocations')).toEqual({
    p_month: '2026-12-01',
    p_amounts: {
      Internet: 375_000,
      Makan: 2_900_000,
      'Jajan Wulan': 500_000,
      'Dana darurat': 1_500_000,
    },
  })
})

test('a month that is not divided yet starts with the amounts of last month', async () => {
  const { user } = show(samplePlan({ isAllocated: false }))
  await user.click(await screen.findByRole('button', { name: 'Bagi uang' }))
  expect(await screen.findByLabelText('Makan')).toHaveValue('2.600.000')
})

test('a new pocket without a category takes its own name as one', async () => {
  const { user } = show(samplePlan())
  await user.click(await screen.findByRole('button', { name: 'Tambah pos' }))
  await user.type(await screen.findByLabelText('Nama pos'), 'Listrik')
  await user.click(screen.getByRole('radio', { name: 'Tagihan' }))
  await user.type(screen.getByLabelText('Tanggal jatuh tempo'), '20')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await closed()
  expect(lastCall('save_pocket')).toEqual({
    p_id: null,
    p_name: 'Listrik',
    p_kind: 'bill',
    p_owner_id: null,
    p_leftover: 'return',
    p_due_day: 20,
    p_target_amount: null,
    p_categories: ['Listrik'],
  })
})

test('refuses a pocket name that is taken', async () => {
  const { user } = show(samplePlan())
  await user.click(await screen.findByRole('button', { name: 'Tambah pos' }))
  await user.type(await screen.findByLabelText('Nama pos'), 'makan')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Nama itu sudah dipakai.')
  expect(lastCall('save_pocket')).toBeUndefined()
})

test('gives spending without a pocket a pocket', async () => {
  const { user } = show(samplePlan())
  await user.click(await screen.findByRole('button', { name: /^Parkir/ }))
  await user.click(await screen.findByRole('radio', { name: 'Makan' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await closed()
  expect(lastCall('assign_category')).toEqual({
    p_category: 'Parkir',
    p_pocket_id: 'Makan',
  })
})

test('covers a pocket only from places that have enough', async () => {
  const { user } = show(samplePlan(), '/money/plan/Jajan%20Wulan')
  await user.click(await screen.findByRole('button', { name: 'Tutup kelebihan' }))
  expect(await screen.findAllByRole('radio')).toHaveLength(4)
  await user.click(screen.getByRole('radio', { name: 'Belum dibagi, sisa 300.000' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await closed()
  expect(lastCall('move_between_pockets')).toEqual({
    p_month: '2026-12-01',
    p_from: null,
    p_to: 'Jajan Wulan',
    p_amount: 60_000,
  })
})

test('a pocket lists only its own transactions of the month', async () => {
  show(samplePlan(), '/money/plan/Makan')
  expect(await screen.findByRole('button', { name: /^Belanja Wulan/ })).toBeVisible()
  expect(screen.queryByRole('button', { name: /^Parkir/ })).toBeNull()
})

test('asks for the start of the month before the first plan', async () => {
  const { user } = show(null)
  await user.click(await screen.findByRole('button', { name: 'Atur awal bulan' }))
  const day = await screen.findByLabelText('Tanggal bulan kalian mulai')
  await user.clear(day)
  await user.type(day, '31')
  await user.type(screen.getByLabelText('Uang yang mau dibagi sekarang'), '2000000')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Isi tanggal 1 sampai 28.')
  await user.clear(day)
  await user.type(day, '25')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await closed()
  expect(lastCall('save_budget_settings')).toMatchObject({
    p_month_start_day: 25,
    p_money_now: 2_000_000,
  })
})
