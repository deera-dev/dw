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
import { said } from '@/test/said'
import { invoke, startStandIn, toReply } from '@/test/stand-in-claude'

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

const tables = {
  profiles,
  transactions: [fuel],
  accounts,
  record_money_entry: recorded,
}

beforeEach(() => {
  vi.restoreAllMocks()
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

test('money that is clear is saved at once and can be taken back', async () => {
  const user = await write('bensin 100 ribu')
  expect(await screen.findByText(said('Tersimpan: Bensin, -Rp100.000'))).toBeVisible()
  expect(screen.getByText('Hari ini, BCA, Transport')).toBeVisible()
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(screen.getByLabelText('Tanya atau catat')).toHaveValue('')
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
      remember: false,
    },
  ])
  await user.click(screen.getByRole('button', { name: 'Batalkan' }))
  expect(await screen.findByText('Dibatalkan')).toBeVisible()
  expect(recordedCalls).toContainEqual({
    name: 'undo_money_entry',
    args: { p_entry_id: 'entry' },
  })
})

test('an account that is not certain is asked with one tap', async () => {
  const byWulan = { ...fuel, id: 'later', account_id: 'cash', recorded_by: 'second' }
  setTables({ ...tables, transactions: [byWulan, fuel] })
  const user = await write('bensin 100 ribu')
  const sheet = await screen.findByRole('dialog', { name: 'Tinggal ini' })
  expect(sheet).not.toHaveTextContent('Denny')
  expect(within(sheet).queryByRole('button', { name: 'Simpan' })).toBeNull()
  expect(recordedMoney()).toEqual([])
  await user.click(within(sheet).getByRole('button', { name: 'Dompet' }))
  expect(await screen.findByText('Hari ini, Dompet, Transport')).toBeVisible()
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(recordedMoney()).toHaveLength(1)
})

test('a new word gets its category from Claude', async () => {
  startStandIn()
  setTables({ ...tables, accounts: [accounts[0]] })
  invoke.mockResolvedValue(toReply({ categories: ['Transport'] }))
  await write('parkir 5 ribu')
  expect(await screen.findByText(said('Tersimpan: Parkir, -Rp5.000'))).toBeVisible()
  expect(recordedMoney()[0]).toMatchObject({ category: 'Transport' })
})

test('a category that nobody knows is asked with one tap', async () => {
  startStandIn()
  setTables({ ...tables, accounts: [accounts[0]] })
  invoke.mockResolvedValue(toReply({ categories: [null] }))
  const user = await write('parkir 5 ribu')
  await user.click(await screen.findByRole('button', { name: 'Transport' }))
  expect(await screen.findByText('Hari ini, BCA, Transport')).toBeVisible()
})

test('what was saved can be changed, and only then the old one goes', async () => {
  const user = await write('bensin 100 ribu')
  await user.click(await screen.findByRole('button', { name: 'Ubah' }))
  await screen.findByRole('dialog', { name: 'Ubah yang tersimpan' })
  const amount = screen.getByLabelText('Jumlah')
  await user.clear(amount)
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Isi jumlahnya.')
  const undone = () => recordedCalls.filter(({ name }) => name === 'undo_money_entry')
  expect(undone()).toEqual([])
  await user.type(amount, '120000')
  await user.click(screen.getByRole('radio', { name: 'Dompet' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText(said('Tersimpan: Bensin, -Rp120.000'))).toBeVisible()
  expect(undone()).toHaveLength(1)
  const [first, second] = recordedMoney() as { source_key: string }[]
  expect(second).toMatchObject({ amount: 120_000, account_id: 'cash' })
  expect(second?.source_key).not.toBe(first?.source_key)
})

test('money that was already recorded is not called saved', async () => {
  setTables({ ...tables, record_money_entry: { ...recorded, status: 'merged' } })
  await write('bensin 100 ribu')
  expect(
    await screen.findByText(said('Bensin, -Rp100.000 sudah tercatat, jadi tidak dobel')),
  ).toBeVisible()
  expect(screen.queryByText(/^Tersimpan/)).toBeNull()
})
