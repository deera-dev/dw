import { cleanup, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import {
  recordedCalls,
  recordedWrites,
  refuseNextCall,
  setTables,
} from '@/test/fake-supabase'
import { renderApp } from '@/test/render-app'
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

test('something that looks the same as an older record is pointed out', async () => {
  answerWith({ ...lunch, amount: 20_000, printedTotal: '20.000' })
  await send('coffee')
  expect(
    await screen.findByText('Mirip yang sudah tercatat: Kopi Contoh, Rp20.000.'),
  ).toBeVisible()
})

test('the same picture is not recorded twice', async () => {
  const key = `picture-lunch:out:${today}:48500:1`
  setTables({ ...tables, money_entries: [{ source_key: key, status: 'recorded' }] })
  answerWith(lunch)
  await send('lunch')
  expect(await screen.findByText('1 transaksi di foto ini sudah tercatat.')).toBeVisible()
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(invoke).not.toHaveBeenCalled()
})

test('a picture that was taken back can be recorded again', async () => {
  const key = `picture-lunch:out:${today}:48500:1`
  setTables({ ...tables, money_entries: [{ source_key: key, status: 'undone' }] })
  answerWith(lunch)
  const user = await send('lunch')
  await user.click(await screen.findByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(recordedMoney()).toHaveLength(1))
  expect(recordedMoney()[0]).toMatchObject({ source_key: `${key}~1` })
})

test('several pictures end in one list and say which were not read', async () => {
  answerWith(lunch)
  await send('one', 'two', 'broken')
  const sheet = await screen.findByRole('dialog')
  expect(within(sheet).getAllByRole('listitem')).toHaveLength(2)
  expect(sheet).toHaveTextContent('1 foto tidak bisa dibuka.')
  expect(invoke).toHaveBeenCalledTimes(2)
})

test('an answer that never comes says so, records nothing, and can be tried again', async () => {
  invoke.mockResolvedValue({ data: null, error: new Error('timeout') })
  const user = await send('lunch')
  expect(await screen.findByText(/^1 foto belum terbaca\. Claude lagi/)).toBeVisible()
  expect(recordedMoney()).toEqual([])
  answerWith(lunch)
  await user.click(screen.getByRole('button', { name: 'Coba lagi' }))
  expect(await screen.findByRole('dialog')).toHaveTextContent('Rp48.500')
  expect(screen.queryByText(/belum terbaca/)).toBeNull()
})

test('a list that is closed waits on the phone', async () => {
  answerWith(lunch)
  const user = await send('lunch')
  await user.click(await screen.findByRole('button', { name: 'Tutup' }))
  await screen.findByText('1 transaksi dari foto belum disimpan')
  cleanup()
  reloadReceipts()
  const again = renderApp()
  await again.user.click(await screen.findByRole('button', { name: 'Lihat' }))
  expect(await screen.findByRole('dialog')).toHaveTextContent('Rp48.500')
})

test('a price that was read wrong can be left out before saving', async () => {
  const item = { listName: null, quantity: 1, unit: 'piece' as const }
  answerWith({
    ...lunch,
    items: [
      { ...item, name: 'Telur Ayam', listName: 'Telur', quantity: 2, total: 28_500 },
      { ...item, name: 'Susu Contoh', total: 20_000 },
    ],
  })
  const user = await send('lunch')
  const prices = await screen.findByRole('region', {
    name: 'Harga barangnya ikut disimpan',
  })
  expect(prices).toHaveTextContent('Telur Ayam, Rp28.500')
  expect(prices).toHaveTextContent('Cocok sama Telur di daftar belanja')
  expect(prices).toHaveTextContent('2 buah, Rp14.250 per buah')
  await user.click(screen.getByRole('button', { name: 'Buang Susu Contoh' }))
  expect(prices).not.toHaveTextContent('Susu Contoh')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Tersimpan: Uang keluar, Rp48.500')).toBeVisible()
  expect(recordedCalls.find(({ name }) => name === 'record_receipt_items')?.args).toEqual(
    {
      p_entry_id: 'entry',
      p_items: [
        { ...item, name: 'Telur Ayam', listName: 'Telur', quantity: 2, total: 28_500 },
      ],
    },
  )
})

test('the money stays saved when the prices are not', async () => {
  const eggs = { name: 'Telur', listName: null, quantity: 1, unit: 'piece' as const }
  answerWith({ ...lunch, items: [{ ...eggs, total: 48_500 }] })
  const user = await send('lunch')
  refuseNextCall('record_receipt_items')
  await user.click(await screen.findByRole('button', { name: 'Simpan' }))
  expect(
    await screen.findByText(
      'Tersimpan: Uang keluar, Rp48.500. Harga barangnya belum tersimpan.',
    ),
  ).toBeVisible()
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
  await user.click(await screen.findByRole('button', { name: 'Simpan' }))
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
