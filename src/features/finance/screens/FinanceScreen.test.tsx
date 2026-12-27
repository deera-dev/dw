import { fireEvent, screen, waitFor } from '@testing-library/react-native'
import { useAuthStore } from '../../../shared/auth/authStore'
import { toDateKey } from '../../../shared/lib/localDate'
import { recordedWrites, setTables } from '../../../test/fakeSupabase'
import { profiles, session } from '../../../test/fixtures'
import { renderApp } from '../../../test/renderApp'
import { useTransactionFormStore } from '../store/transactionFormStore'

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

async function openMoney() {
  renderApp()
  fireEvent.press(await screen.findByRole('button', { name: /Uang/ }))
  await screen.findByRole('header', { name: 'Uang' })
}

beforeEach(() => {
  setTables({ profiles, transactions: [transaction], accounts: [account] })
  useAuthStore.setState({ session, loading: false, error: null })
  useTransactionFormStore.getState().finish()
})

test('shows who recorded each transaction and the total of the month', async () => {
  await openMoney()
  expect(await screen.findByLabelText('Belanja, 412.000, Wulan, BCA')).toBeOnTheScreen()
  expect(await screen.findByLabelText('Keluar bulan ini Rp412.000')).toBeOnTheScreen()
  expect(await screen.findByText('Rp588.000')).toBeOnTheScreen()
})

test('saves an expense to the usual account with today as its date', async () => {
  await openMoney()
  fireEvent.press(screen.getByRole('button', { name: 'Catat transaksi' }))
  fireEvent.changeText(await screen.findByLabelText('Jumlah'), '25000')
  expect(screen.getByLabelText('Jumlah')).toHaveProp('value', '25.000')
  fireEvent.press(await screen.findByLabelText('Belanja'))
  fireEvent.press(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(screen.queryByLabelText('Jumlah')).toBeNull())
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
  await openMoney()
  fireEvent.press(screen.getByRole('button', { name: 'Catat transaksi' }))
  await screen.findByRole('radio', { name: 'BCA' })
  fireEvent.press(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi jumlahnya.')).toBeOnTheScreen()
  expect(recordedWrites).toEqual([])
})

test('starts a new transaction empty after another one was opened', async () => {
  await openMoney()
  fireEvent.press(await screen.findByLabelText(/^Belanja, 412.000/))
  expect(await screen.findByLabelText('Jumlah')).toHaveProp('value', '412.000')
  fireEvent.press(screen.getByRole('button', { name: 'Batal' }))
  fireEvent.press(screen.getByRole('button', { name: 'Catat transaksi' }))
  expect(await screen.findByLabelText('Jumlah')).toHaveProp('value', '')
})
