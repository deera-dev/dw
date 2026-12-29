import { act, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { toDateKey } from '@/shared/local-date'
import { recordedWrites, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

const today = toDateKey(new Date())

const transaction = {
  id: 'groceries',
  account_id: 'bank',
  amount: 412_000,
  category: 'Belanja',
  description: null,
  type: 'pengeluaran',
  recorded_by: 'second',
  transaction_date: today,
  created_at: `${today}T08:00:00+07:00`,
}

const account = { id: 'bank', name: 'BCA', type: 'bank', initial_balance: 1_000_000 }

beforeEach(() => {
  setTables({ profiles, transactions: [transaction], accounts: [account] })
  setSignedIn(true)
})

test('shows shared money without telling who spent it', async () => {
  renderApp('/money')
  expect(
    await screen.findByRole('button', { name: 'Belanja BCA -412.000' }),
  ).toBeVisible()
  expect(await screen.findByText('Rp412.000')).toBeVisible()
  expect(await screen.findByText('Rp588.000')).toBeVisible()
  expect(screen.queryByText(/Denny|Wulan/)).toBeNull()
})

test('saves an expense to the usual account with today as its date', async () => {
  const { user } = renderApp('/money')
  await screen.findByRole('button', { name: /^Belanja/ })
  await user.click(screen.getByRole('button', { name: 'Catat transaksi' }))
  await user.type(await screen.findByLabelText('Jumlah'), '25000')
  expect(screen.getByLabelText('Jumlah')).toHaveValue('25.000')
  await user.click(await screen.findByRole('button', { name: 'Belanja' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(recordedWrites).toEqual([
    {
      table: 'transactions',
      action: 'insert',
      value: {
        type: 'pengeluaran',
        amount: 25_000,
        category: 'Belanja',
        description: null,
        account_id: 'bank',
        recorded_by: 'first',
        transaction_date: today,
      },
    },
  ])
})

test('asks for the amount and saves nothing without it', async () => {
  const { user } = renderApp('/money')
  await user.click(await screen.findByRole('button', { name: 'Catat transaksi' }))
  await screen.findByRole('radio', { name: 'BCA' })
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Isi jumlahnya.')
  expect(recordedWrites).toEqual([])
})

test('starts a new transaction empty after another one was opened', async () => {
  const { user } = renderApp('/money')
  await user.click(await screen.findByRole('button', { name: /^Belanja/ }))
  expect(await screen.findByLabelText('Jumlah')).toHaveValue('412.000')
  await user.click(screen.getByRole('button', { name: 'Tutup' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  await user.click(screen.getByRole('button', { name: 'Catat transaksi' }))
  expect(await screen.findByLabelText('Jumlah')).toHaveValue('')
})

test('the back button closes the form and stays on the page', async () => {
  const { user, history } = renderApp('/money')
  await user.click(await screen.findByRole('button', { name: 'Catat transaksi' }))
  await screen.findByRole('dialog')
  act(() => history.back())
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(screen.getByRole('heading', { name: 'Uang' })).toBeVisible()
})

test('asks once more before a transaction is removed', async () => {
  const { user } = renderApp('/money')
  await user.click(await screen.findByRole('button', { name: /^Belanja/ }))
  await user.click(await screen.findByRole('button', { name: 'Hapus' }))
  expect(recordedWrites).toEqual([])
  expect(screen.getByRole('alert')).toHaveTextContent('Hapus transaksi?')
  await user.click(screen.getByRole('button', { name: 'Hapus' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(recordedWrites).toMatchObject([{ table: 'transactions', action: 'delete' }])
})

test('an account that still has transactions is not removed', async () => {
  const { user } = renderApp('/money/accounts')
  await user.click(await screen.findByRole('button', { name: /^BCA/ }))
  await user.click(await screen.findByRole('button', { name: 'Hapus' }))
  await user.click(screen.getByRole('button', { name: 'Hapus' }))
  expect(await screen.findByText(/Masih ada 1 transaksi/)).toBeVisible()
  expect(recordedWrites).toEqual([])
})
