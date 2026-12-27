import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import {
  recordedCalls,
  recordedWrites,
  setSignedIn,
  setTables,
} from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

const bank = {
  id: 'bank',
  name: 'Bank Contoh',
  type: 'bank',
  initial_balance: 0,
  is_balance_known: false,
}
const cash = {
  id: 'cash',
  name: 'Dompet',
  type: 'cash',
  initial_balance: 100_000,
  is_balance_known: true,
}
const spent = {
  id: 'spent',
  account_id: 'bank',
  amount: 15_000,
  category: 'Jajan',
  description: 'RISOLES CONTOH',
  type: 'pengeluaran',
  recorded_by: 'first',
  transaction_date: '2026-12-10',
  created_at: '2026-12-10T08:00:00+07:00',
}
const entry = {
  transaction_id: 'spent',
  transfer_id: null,
  origin_id: 'origin',
  is_category_guessed: true,
  status: 'recorded',
}

function show(path: string, patch: Record<string, unknown> = {}) {
  setTables({
    profiles,
    accounts: [bank, cash],
    transactions: [spent],
    money_entries: [entry],
    mail_origins: [
      {
        id: 'origin',
        bank: 'Contoh',
        account_id: 'bank',
        last_mail_at: '2026-12-10T12:10:00+07:00',
        unread_count: 0,
      },
    ],
    ...patch,
  })
  return renderApp(path)
}

beforeEach(() => setSignedIn(true))

test('shows what was recorded by itself and says that the category is a guess', async () => {
  const { user } = show('/money')
  await user.click(
    await screen.findByRole('button', { name: /^Jajan .*RISOLES CONTOH · Otomatis/ }),
  )
  expect(
    await screen.findByText(/^Dicatat otomatis dari email Contoh\./),
  ).toHaveTextContent('tebakan DW')
})

test('says nothing about guessing once the category was told', async () => {
  const known = { ...entry, is_category_guessed: false }
  const { user } = show('/money', { money_entries: [known] })
  await user.click(await screen.findByRole('button', { name: /^Jajan .*Otomatis/ }))
  expect(
    await screen.findByText(/^Dicatat otomatis dari email Contoh\./),
  ).not.toHaveTextContent('tebakan')
})

test('an unknown balance is never shown as an amount nor counted', async () => {
  show('/money/accounts')
  expect(
    await screen.findByRole('button', { name: /^Bank Contoh .*Saldo belum diisi$/ }),
  ).toBeVisible()
  expect(
    screen.getByText('Belum termasuk Bank Contoh, saldonya belum diisi.'),
  ).toBeVisible()
  expect(screen.getAllByText('Rp100.000')).toHaveLength(2)
})

test('there is no total while no balance is known', async () => {
  show('/money/accounts', { accounts: [bank] })
  expect(await screen.findAllByText('Saldo belum diisi')).toHaveLength(2)
})

test('the balance is told once, as it is now', async () => {
  const { user } = show('/money/accounts')
  await user.click(await screen.findByRole('button', { name: /^Bank Contoh/ }))
  const balance = await screen.findByLabelText('Saldo sekarang')
  expect(balance).toHaveValue('')
  await user.type(balance, '85000')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(recordedWrites).toMatchObject([
    { table: 'accounts', action: 'update', value: { name: 'Bank Contoh', type: 'bank' } },
  ])
  expect(recordedCalls).toContainEqual({
    name: 'set_account_balance',
    args: { p_account_id: 'bank', p_balance: 85_000 },
  })
})

test('a new name alone leaves the balance as it was', async () => {
  const { user } = show('/money/accounts')
  await user.click(await screen.findByRole('button', { name: /^Dompet/ }))
  expect(await screen.findByLabelText('Saldo sekarang')).toHaveValue('100.000')
  await user.type(screen.getByLabelText('Nama akun'), ' kecil')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(recordedCalls.map(({ name }) => name)).not.toContain('set_account_balance')
})

test('another account for a bank shows its new balance and how to correct it', async () => {
  const { user } = show('/money/automation')
  await user.click(await screen.findByRole('button', { name: /^Contoh: Bank Contoh/ }))
  await user.click(await screen.findByRole('radio', { name: 'Dompet' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  const sheet = within(await screen.findByRole('dialog'))
  expect(await sheet.findByText(/Saldo Dompet sekarang Rp100\.000/)).toBeVisible()
  await user.click(sheet.getByRole('button', { name: 'Betulkan saldonya' }))
  expect(await screen.findByLabelText('Saldo sekarang')).toHaveValue('100.000')
})
