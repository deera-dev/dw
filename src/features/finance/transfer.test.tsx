import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { toDateKey } from '@/shared/local-date'
import { recordedWrites, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

const today = toDateKey(new Date())

beforeEach(() => {
  setTables({
    profiles,
    transactions: [],
    accounts: [
      { id: 'bank', name: 'Rekening', type: 'bank', initial_balance: 500_000 },
      { id: 'wallet', name: 'Dompet', type: 'cash', initial_balance: 0 },
    ],
    account_transfers: [
      {
        id: 'top-up',
        from_account_id: 'bank',
        to_account_id: 'wallet',
        amount: 200_000,
        description: null,
        transfer_date: today,
        recorded_by: 'first',
        created_at: `${today}T08:00:00+07:00`,
      },
    ],
  })
  setSignedIn(true)
})

test('a transfer is listed but not counted as spending', async () => {
  renderApp('/money')
  expect(
    await screen.findByRole('button', {
      name: 'Dari Rekening ke Dompet Pindah uang, bukan uang masuk atau keluar 200.000',
    }),
  ).toBeVisible()
  expect(screen.getByText('200.000').className).not.toContain('text-money')
  expect((await screen.findAllByText('Rp0')).length).toBeGreaterThan(0)
})

test('a transfer moves the balance of both accounts', async () => {
  renderApp('/money/accounts')
  expect(await screen.findByRole('button', { name: /Rekening.*Rp300.000/ })).toBeVisible()
  expect(screen.getByRole('button', { name: /Dompet.*Rp200.000/ })).toBeVisible()
  expect(screen.getByText('Rp500.000')).toBeVisible()
})

test('records a transfer from the form for a new transaction', async () => {
  const { user } = renderApp('/money')
  await user.click(await screen.findByRole('button', { name: 'Catat transaksi' }))
  await user.click(await screen.findByRole('radio', { name: 'Pindah uang' }))
  const from = await screen.findByRole('group', { name: 'Dari' })
  await user.type(screen.getByLabelText('Jumlah'), '75000')
  await user.click(from.querySelector('input') as HTMLInputElement)
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Pilih dua akun')
  const to = within(screen.getByRole('group', { name: 'Ke' }))
  expect(to.queryByRole('radio', { name: 'Rekening' })).toBeNull()
  await user.click(to.getByRole('radio', { name: 'Dompet' }))
  expect(screen.queryByRole('alert')).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(recordedWrites).toEqual([
    {
      table: 'account_transfers',
      action: 'insert',
      value: {
        amount: 75_000,
        from_account_id: 'bank',
        to_account_id: 'wallet',
        description: null,
        transfer_date: today,
      },
    },
  ])
})
