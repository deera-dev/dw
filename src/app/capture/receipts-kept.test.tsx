import { cleanup, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import {
  recordedCalls,
  recordedWrites,
  refuseNextCall,
  setTables,
} from '@/test/fake-supabase'
import { renderApp } from '@/test/render-app'
import { said } from '@/test/said'
import { reloadReceipts } from './receipt-store'
import {
  answerWith,
  invoke,
  lunch,
  recordedMoney,
  send,
  startReceipts,
  tables,
  today,
} from './test-support/receipts'

vi.mock('@/features/capture/shrink-picture', () => ({ shrinkPicture: vi.fn() }))

beforeEach(startReceipts)

const coffee = { ...lunch, amount: 20_000, printedTotal: '20.000' }

test('the bank mail of the same payment does not count twice', async () => {
  setTables({ ...tables, record_money_entry: { entry_id: 'entry', status: 'merged' } })
  answerWith({ ...coffee, account: null })
  await send('coffee')
  expect(
    await screen.findByText(
      said('Warung Contoh, -Rp20.000 sudah tercatat, jadi tidak dobel'),
    ),
  ).toBeVisible()
  expect(recordedMoney()[0]).toMatchObject({ account_id: 'bank' })
})

test('something that looks the same but was paid otherwise is asked', async () => {
  answerWith({ ...coffee, account: 'OVO' })
  const user = await send('coffee')
  await screen.findByText('Ini sama dengan Kopi Contoh, Rp20.000?')
  await user.click(screen.getByRole('button', { name: 'Beda, catat' }))
  await waitFor(() => expect(recordedMoney()).toHaveLength(1))
})

test('the same thing is not recorded again', async () => {
  answerWith({ ...coffee, account: 'OVO' })
  const user = await send('coffee')
  await user.click(
    await screen.findByRole('button', { name: 'Sama, jangan dicatat lagi' }),
  )
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(recordedMoney()).toEqual([])
})

test('the same picture is not recorded twice', async () => {
  const key = `picture-lunch:out:${today}:48500:1`
  setTables({ ...tables, money_entries: [{ source_key: key, status: 'recorded' }] })
  answerWith(lunch)
  await send('lunch')
  expect(await screen.findByText('1 catatan di foto ini sudah ada.')).toBeVisible()
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(invoke).not.toHaveBeenCalled()
})

test('a picture that was taken back can be recorded again', async () => {
  const key = `picture-lunch:out:${today}:48500:1`
  setTables({ ...tables, money_entries: [{ source_key: key, status: 'undone' }] })
  answerWith(lunch)
  await send('lunch')
  await waitFor(() => expect(recordedMoney()).toHaveLength(1))
  expect(recordedMoney()[0]).toMatchObject({ source_key: `${key}~1` })
})

test('several pictures end in one list and say which were not read', async () => {
  answerWith(lunch)
  await send('one', 'two', 'broken')
  expect(await screen.findByText('1 foto tidak bisa dibuka.')).toBeVisible()
  expect(
    await screen.findAllByText(said('Tersimpan: Warung Contoh, -Rp48.500')),
  ).toHaveLength(2)
  expect(invoke).toHaveBeenCalledTimes(2)
})

test('an answer that never comes says so, records nothing, and can be tried again', async () => {
  invoke.mockResolvedValue({ data: null, error: new Error('timeout') })
  const user = await send('lunch')
  expect(await screen.findByText(/^1 foto belum terbaca\. Claude lagi/)).toBeVisible()
  expect(recordedMoney()).toEqual([])
  answerWith(lunch)
  await user.click(screen.getByRole('button', { name: 'Coba lagi' }))
  expect(
    await screen.findByText(said('Tersimpan: Warung Contoh, -Rp48.500')),
  ).toBeVisible()
  expect(screen.queryByText(/belum terbaca/)).toBeNull()
})

test('a question that is closed waits on the phone', async () => {
  answerWith({ ...lunch, account: null })
  const user = await send('lunch')
  await user.click(await screen.findByRole('button', { name: 'Tutup' }))
  await screen.findByText('1 catatan dari foto belum disimpan')
  cleanup()
  reloadReceipts()
  const again = renderApp()
  await again.user.click(await screen.findByRole('button', { name: 'Lihat' }))
  expect(await screen.findByRole('dialog')).toHaveTextContent('Rp48.500')
})

test('a price that was read wrong can be left out afterwards', async () => {
  const item = { listName: null, quantity: 1, unit: 'piece' as const }
  answerWith({
    ...lunch,
    items: [
      { ...item, name: 'Telur Ayam', listName: 'Telur', quantity: 2, total: 28_500 },
      { ...item, name: 'Susu Contoh', total: 20_000 },
    ],
  })
  const user = await send('lunch')
  await user.click(await screen.findByRole('button', { name: 'Ubah' }))
  const prices = await screen.findByRole('region', {
    name: 'Harga barangnya ikut disimpan',
  })
  expect(prices).toHaveTextContent('Telur Ayam, Rp28.500')
  expect(prices).toHaveTextContent('Cocok sama Telur di daftar belanja')
  expect(prices).toHaveTextContent('2 buah, Rp14.250 per buah')
  await user.click(screen.getByRole('button', { name: 'Buang Susu Contoh' }))
  expect(prices).not.toHaveTextContent('Susu Contoh')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  const kept = () => recordedCalls.filter(({ name }) => name === 'record_receipt_items')
  await waitFor(() => expect(kept()).toHaveLength(2))
  expect(kept()[1]?.args).toEqual({
    p_entry_id: 'entry',
    p_items: [
      { ...item, name: 'Telur Ayam', listName: 'Telur', quantity: 2, total: 28_500 },
    ],
  })
})

test('the money stays saved when the prices are not', async () => {
  const eggs = { name: 'Telur', listName: null, quantity: 1, unit: 'piece' as const }
  answerWith({ ...lunch, items: [{ ...eggs, total: 48_500 }] })
  refuseNextCall('record_receipt_items')
  await send('lunch')
  expect(await screen.findByText('Harga barangnya belum tersimpan.')).toBeVisible()
  expect(screen.getByText(said('Tersimpan: Warung Contoh, -Rp48.500'))).toBeVisible()
  expect(recordedMoney()).toHaveLength(1)
})

test('taking a receipt back puts what it bought back on the list', async () => {
  const eggs = { name: 'Telur Ayam', listName: 'Telur', quantity: 1 }
  answerWith({ ...lunch, items: [{ ...eggs, unit: 'piece', total: 48_500 }] })
  setTables({
    ...tables,
    item_prices: [{ title: 'Telur', created_at: `${today}T12:45:00+07:00` }],
  })
  const user = await send('lunch')
  await user.click(await screen.findByRole('button', { name: 'Batalkan' }))
  expect(await screen.findByText('Dibatalkan')).toBeVisible()
  expect(recordedWrites).toEqual([
    {
      table: 'shopping_items',
      action: 'update',
      value: { is_done: false, cleared_at: null },
    },
  ])
})
