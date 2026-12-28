import { screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import {
  recordedCalls,
  refuseNextCall,
  setSignedIn,
  setTables,
} from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

const transfer = {
  id: 'moved',
  from_account_id: 'bank',
  to_account_id: 'other',
  amount: 50_000,
  description: 'KAWAN CONTOH',
  transfer_date: '2026-12-10',
  recorded_by: 'first',
  created_at: '2026-12-10T08:00:00+07:00',
}

const mail = (direction: string) => ({
  transaction_id: null,
  transfer_id: 'moved',
  origin_id: null,
  is_category_guessed: false,
  direction,
  status: 'transfer',
})

async function open(directions: string[]) {
  const account = { type: 'bank', initial_balance: 0, is_balance_known: true }
  setTables({
    profiles,
    transactions: [],
    accounts: [
      { ...account, id: 'bank', name: 'Bank Contoh' },
      { ...account, id: 'other', name: 'Bank Lain' },
    ],
    account_transfers: [transfer],
    money_entries: directions.map(mail),
    correct_transfer: null,
  })
  const { user } = renderApp('/money')
  await user.click(
    await screen.findByRole('button', { name: /^Dari Bank Contoh ke Bank Lain/ }),
  )
  await screen.findByText(/tidak dihitung sebagai uang masuk atau uang keluar/)
  return user
}

const corrections = () => recordedCalls.filter(({ name }) => name === 'correct_transfer')

beforeEach(() => setSignedIn(true))

test('two mails taken for one transfer come back with one tap', async () => {
  const user = await open(['out', 'in'])
  expect(
    screen.getByText(/keluar dari Bank Contoh dan uang masuk ke Bank Lain/),
  ).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Ini dua transaksi' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(corrections()).toEqual([
    { name: 'correct_transfer', args: { p_transfer_id: 'moved' } },
  ])
})

test.each([
  ['in', 'Ini uang masuk', 'Ini uang keluar'],
  ['out', 'Ini uang keluar', 'Ini uang masuk'],
])('one mail about money going %s offers only that', async (direction, label, other) => {
  const user = await open([direction])
  expect(screen.queryByRole('button', { name: other })).toBeNull()
  await user.click(screen.getByRole('button', { name: label }))
  await waitFor(() =>
    expect(corrections()).toMatchObject([{ args: { p_direction: direction } }]),
  )
})

test('without a mail both are offered, and a failure is said', async () => {
  const user = await open([])
  expect(screen.getByRole('button', { name: 'Ini uang keluar' })).toBeVisible()
  refuseNextCall('correct_transfer')
  await user.click(screen.getByRole('button', { name: 'Ini uang masuk' }))
  expect(await screen.findByText(/Belum tersimpan|tidak tersimpan/i)).toBeVisible()
})
