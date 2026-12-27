import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { toDateKey } from '@/shared/local-date'
import {
  fakeSupabase,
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

beforeEach(() => {
  vi.restoreAllMocks()
  setTables({
    profiles,
    transactions: [fuel],
    accounts,
  })
  setSignedIn(true)
})

async function write(note: string) {
  const { user } = renderApp()
  await screen.findByRole('region', { name: 'Denny' })
  await user.type(screen.getByLabelText('Catat apa aja'), `${note}{Enter}`)
  return user
}

function refuseNextWrite(table: string, code: string, details = '') {
  const from = fakeSupabase.from
  let isRefused = false
  vi.spyOn(fakeSupabase, 'from').mockImplementation((name) => {
    const query = from(name)
    if (name !== table || isRefused) return query
    const insert = () => {
      isRefused = true
      return Promise.resolve({ data: null, error: { code, message: code, details } })
    }
    return { ...query, insert }
  })
}

const savedTables = () => recordedWrites.map(({ table, action }) => `${table} ${action}`)

test('water is saved at once and can be taken back', async () => {
  const user = await write('minum 2 gelas')
  expect(await screen.findByText('Tersimpan: Minum, 2 gelas')).toBeVisible()
  expect(screen.getByLabelText('Catat apa aja')).toHaveValue('')
  expect(recordedWrites[0]).toMatchObject({
    table: 'water_logs',
    value: { created_by: 'first', amount_glasses: 2 },
  })
  await user.click(screen.getByRole('button', { name: 'Batalkan' }))
  expect(await screen.findByText('Dibatalkan')).toBeVisible()
  expect(savedTables()).toEqual(['water_logs insert', 'water_logs delete'])
  expect(screen.queryByRole('button', { name: 'Batalkan' })).toBeNull()
})

test('an undo that the server ignored is not called undone', async () => {
  const user = await write('minum 2 gelas')
  await screen.findByText('Tersimpan: Minum, 2 gelas')
  setTables({ profiles, water_logs: [{ id: 'kept' }] })
  await user.click(screen.getByRole('button', { name: 'Batalkan' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Belum dibatalkan')
  expect(screen.getByRole('button', { name: 'Batalkan' })).toBeVisible()
})

test('money is shown first with the usual account and category', async () => {
  const user = await write('bensin 100 ribu')
  const sheet = await screen.findByRole('dialog', { name: 'Sebelum disimpan' })
  expect(sheet).toHaveTextContent('Rp100.000')
  expect(sheet).toHaveTextContent('Hari ini, BCA, Transport')
  expect(recordedWrites).toEqual([])
  await user.click(within(sheet).getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(recordedWrites).toHaveLength(1)
  expect(recordedWrites[0]?.value).toMatchObject({
    type: 'pengeluaran',
    amount: 100_000,
    category: 'Transport',
    account_id: 'bank',
    recorded_by: 'first',
    transaction_date: today,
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
  await waitFor(() => expect(recordedWrites).toHaveLength(1))
  expect(recordedWrites[0]?.value).toMatchObject({ amount: 120_000, account_id: 'cash' })
})

test('one line that needs a look makes the whole note wait', async () => {
  const user = await write('minum 2 gelas, bensin 100 ribu')
  await screen.findByRole('dialog')
  expect(recordedWrites).toEqual([])
  await user.click(screen.getByRole('button', { name: 'Simpan semua' }))
  expect(await screen.findByText('Tersimpan: 2 catatan')).toBeVisible()
  expect(savedTables()).toEqual(['water_logs insert', 'transactions insert'])
})

test('closing the sheet saves nothing and keeps the note', async () => {
  const user = await write('bensin 100 ribu')
  await user.click(await screen.findByRole('button', { name: 'Batal' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(screen.getByLabelText('Catat apa aja')).toHaveValue('bensin 100 ribu')
  expect(recordedWrites).toEqual([])
})

test('a note that is not clear stays in the box, also after reopening', async () => {
  await write('hapus transaksi bensin')
  expect(await screen.findByRole('alert')).toHaveTextContent('Belum ketaruh')
  expect(recordedWrites).toEqual([])
  expect(screen.getByLabelText('Catat apa aja')).toHaveValue('hapus transaksi bensin')
  expect(localStorage.getItem('dw-note-draft-first')).toContain('hapus transaksi bensin')
})

test('a retry after a lost connection saves only what is left', async () => {
  refuseNextWrite('transactions', 'offline')
  const user = await write('minum 2 gelas, bensin 100 ribu')
  await user.click(await screen.findByRole('button', { name: 'Simpan semua' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Belum tersimpan')
  expect(savedTables()).toEqual(['water_logs insert'])
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Tersimpan: 2 catatan')).toBeVisible()
  expect(savedTables()).toEqual(['water_logs insert', 'transactions insert'])
})

test('a line the server already has counts as saved', async () => {
  refuseNextWrite('water_logs', '23505', 'Key (id)=(sample) already exists.')
  await write('minum 2 gelas')
  expect(await screen.findByText('Tersimpan: Minum, 2 gelas')).toBeVisible()
})
