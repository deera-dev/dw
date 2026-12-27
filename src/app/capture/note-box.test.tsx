import { cleanup, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { toDateKey } from '@/shared/local-date'
import {
  fakeSupabase,
  recordedCalls,
  recordedWrites,
  refuseNextCall,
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

const recordedMoney = () =>
  recordedCalls.flatMap(({ name, args }) =>
    name === 'record_money_entry' ? [(args as { p_entry: unknown }).p_entry] : [],
  )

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

test('one line that needs a look makes the whole note wait', async () => {
  const user = await write('minum 2 gelas, bensin 100 ribu')
  await screen.findByRole('dialog')
  expect(recordedWrites).toEqual([])
  await user.click(screen.getByRole('button', { name: 'Simpan semua' }))
  expect(await screen.findByText('Tersimpan: 2 catatan')).toBeVisible()
  expect(savedTables()).toEqual(['water_logs insert'])
  expect(recordedMoney()).toHaveLength(1)
})

test('closing the sheet saves nothing and keeps the note', async () => {
  const user = await write('bensin 100 ribu')
  await user.click(await screen.findByRole('button', { name: 'Tutup' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(screen.getByLabelText('Catat apa aja')).toHaveValue('bensin 100 ribu')
  expect(recordedWrites).toEqual([])
})

test('a note that is not saved yet is kept on the phone', async () => {
  const user = await write('bensin 100 ribu')
  await user.click(await screen.findByRole('button', { name: 'Tutup' }))
  cleanup()
  renderApp()
  expect(await screen.findByLabelText('Catat apa aja')).toHaveValue('bensin 100 ribu')
})

test('a retry after a lost connection saves only what is left', async () => {
  refuseNextCall('record_money_entry')
  const user = await write('minum 2 gelas, bensin 100 ribu')
  await user.click(await screen.findByRole('button', { name: 'Simpan semua' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Belum tersimpan')
  expect(savedTables()).toEqual(['water_logs insert'])
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Tersimpan: 2 catatan')).toBeVisible()
  expect(savedTables()).toEqual(['water_logs insert'])
  expect(recordedMoney()).toHaveLength(1)
})

test('a line the server already has counts as saved', async () => {
  refuseNextWrite('water_logs', '23505', 'Key (id)=(sample) already exists.')
  await write('minum 2 gelas')
  expect(await screen.findByText('Tersimpan: Minum, 2 gelas')).toBeVisible()
})

test('a note that is not clear is kept as it is, without asking the AI', async () => {
  await write('tadi ketemu teman lama')
  expect(await screen.findByText('Disimpan di Catatan.')).toBeVisible()
  expect(recordedWrites[0]).toMatchObject({
    table: 'notes',
    value: { body: 'tadi ketemu teman lama' },
  })
  expect(screen.queryByLabelText('Foto')).toBeNull()
})
