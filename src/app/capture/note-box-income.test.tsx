import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { toDateKey } from '@/shared/local-date'
import { recordedCalls, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'
import { said } from '@/test/said'
import { invoke, startStandIn } from '@/test/stand-in-claude'

const today = toDateKey(new Date())

const account = { type: 'bank', initial_balance: 0 }

const tables = {
  profiles,
  transactions: [],
  accounts: [
    { ...account, id: 'bca', name: 'BCA' },
    { ...account, id: 'blu', name: 'blu' },
  ],
  record_money_entry: { entry_id: 'entry', status: 'recorded' },
}

beforeEach(() => {
  vi.restoreAllMocks()
  startStandIn()
  setTables(tables)
  setSignedIn(true)
})

async function write(note: string) {
  const { user } = renderApp()
  await screen.findByRole('region', { name: 'Denny' })
  await user.type(screen.getByLabelText('Tanya atau catat'), `${note}{Enter}`)
  return user
}

const recordedMoney = () =>
  recordedCalls.flatMap(({ name, args }) =>
    name === 'record_money_entry' ? [(args as { p_entry: unknown }).p_entry] : [],
  )

test('a first salary is saved at once, without Claude', async () => {
  await write('gaji masuk 5 juta ke BCA')
  expect(await screen.findByText(said('Tersimpan: Gaji, +Rp5.000.000'))).toBeVisible()
  expect(recordedMoney()).toEqual([
    expect.objectContaining({
      direction: 'in',
      amount: 5_000_000,
      category: 'Gaji',
      account_id: 'bca',
    }),
  ])
  expect(invoke).not.toHaveBeenCalled()
})

test('money from somebody only asks its category, without Claude', async () => {
  const user = await write('uang masuk 500 ribu dari budi ke blu')
  const sheet = await screen.findByRole('dialog', { name: 'Tinggal ini' })
  expect(within(sheet).queryByText('Masuk ke mana?')).toBeNull()
  await user.click(within(sheet).getByRole('button', { name: 'Lainnya' }))
  expect(
    await screen.findByText(said('Tersimpan: Uang dari budi, +Rp500.000')),
  ).toBeVisible()
  expect(recordedMoney()[0]).toMatchObject({ direction: 'in', account_id: 'blu' })
  expect(invoke).not.toHaveBeenCalled()
})

test('money between two accounts is moved', async () => {
  await write('pindah 200 ribu dari BCA ke blu')
  expect(await screen.findByText('Tersimpan: Pindah uang, Rp200.000')).toBeVisible()
  expect(recordedMoney()[0]).toMatchObject({
    direction: 'transfer',
    category: null,
    account_id: 'bca',
    to_account_id: 'blu',
  })
})

test('money that a bank mail may have recorded already is asked first', async () => {
  const mailed = {
    id: 'mailed',
    account_id: 'bca',
    amount: 200_000,
    category: 'Lainnya',
    description: 'Transfer keluar',
    type: 'pengeluaran',
    recorded_by: 'first',
    transaction_date: today,
    created_at: `${today}T08:00:00+07:00`,
  }
  setTables({ ...tables, transactions: [mailed] })
  const user = await write('pindah 200 ribu dari BCA ke blu')
  expect(
    await screen.findByText('Ini sama dengan Transfer keluar, Rp200.000?'),
  ).toBeVisible()
  expect(recordedMoney()).toEqual([])
  await user.click(screen.getByRole('button', { name: 'Beda, catat' }))
  await waitFor(() => expect(recordedMoney()).toHaveLength(1))
})
