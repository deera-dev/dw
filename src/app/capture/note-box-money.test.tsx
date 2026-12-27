import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { toDateKey } from '@/shared/local-date'
import {
  recordedCalls,
  recordedWrites,
  setSignedIn,
  setTables,
} from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

const today = toDateKey(new Date())

const account = { type: 'bank', initial_balance: 0 }

const accounts = [
  { ...account, id: 'bank', name: 'BCA' },
  { ...account, id: 'cash', name: 'Dompet' },
]

const fuel = {
  id: 'fuel',
  account_id: 'bank',
  amount: 80_000,
  category: 'Transport',
  description: 'bensin',
  type: 'pengeluaran',
  recorded_by: 'first',
  transaction_date: today,
  created_at: `${today}T08:00:00+07:00`,
}

const recorded = { entry_id: 'entry', status: 'recorded' }

beforeEach(() => {
  vi.restoreAllMocks()
  setTables({
    profiles,
    transactions: [fuel],
    accounts,
    record_money_entry: recorded,
  })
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

test('money is shown first with the usual account and category', async () => {
  const user = await write('bensin 100 ribu')
  const sheet = await screen.findByRole('dialog', { name: 'Sebelum disimpan' })
  expect(sheet).toHaveTextContent('Rp100.000')
  expect(sheet).toHaveTextContent('Hari ini, BCA, Transport')
  expect(recordedWrites).toEqual([])
  await user.click(within(sheet).getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(recordedWrites).toEqual([])
  expect(recordedMoney()).toEqual([
    {
      source: 'note',
      source_key: expect.stringMatching(/^[\da-f-]{36}$/),
      direction: 'out',
      amount: 100_000,
      merchant: null,
      note: 'bensin',
      category: 'Transport',
      account_id: 'bank',
      to_account_id: null,
      occurred_at: expect.stringMatching(/Z$/),
    },
  ])
  await user.click(screen.getByRole('button', { name: 'Batalkan' }))
  expect(await screen.findByText('Dibatalkan')).toBeVisible()
  expect(recordedCalls).toContainEqual({
    name: 'undo_money_entry',
    args: { p_entry_id: 'entry' },
  })
})

test('money is shared, so it shows no person and follows what both used last', async () => {
  const byWulan = { ...fuel, id: 'later', account_id: 'cash', recorded_by: 'second' }
  setTables({ profiles, transactions: [byWulan, fuel], accounts })
  await write('bensin 100 ribu, minum 2 gelas')
  const [money, water] = within(await screen.findByRole('dialog')).getAllByRole(
    'listitem',
  )
  expect(money).toHaveTextContent('Hari ini, Dompet, Transport')
  expect(money).not.toHaveTextContent('Denny')
  expect(water).toHaveTextContent('Minum, Denny')
})

test('the amount and the account can be changed before saving', async () => {
  const user = await write('bensin 100 ribu')
  await user.click(await screen.findByRole('button', { name: 'Ubah bensin' }))
  const amount = screen.getByLabelText('Jumlah')
  await user.clear(amount)
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Isi jumlahnya.')
  await user.type(amount, '120000')
  await user.click(screen.getByRole('radio', { name: 'Dompet' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(recordedMoney()).toHaveLength(1))
  expect(recordedMoney()[0]).toMatchObject({ amount: 120_000, account_id: 'cash' })
})

test('money that was already recorded is not called saved', async () => {
  setTables({
    profiles,
    accounts,
    transactions: [fuel],
    record_money_entry: { ...recorded, status: 'merged' },
  })
  const user = await write('bensin 100 ribu')
  await user.click(await screen.findByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('1 sudah tercatat, jadi tidak dobel.')).toBeVisible()
  expect(screen.queryByText(/^Tersimpan/)).toBeNull()
})
