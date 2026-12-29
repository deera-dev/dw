import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { recordedWrites, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

const transactions = Array.from({ length: 70 }, (_, index) => ({
  id: `t${index}`,
  account_id: 'bank',
  amount: 1_000 * (index + 1),
  category: index === 69 ? 'Bensin' : 'Belanja',
  description: null,
  type: 'pengeluaran',
  recorded_by: 'first',
  transaction_date: `2026-0${1 + (index % 9)}-10`,
  created_at: '2026-01-10T08:00:00+07:00',
}))

const rows = () => screen.queryAllByRole('button', { name: /^(Belanja|Bensin)/ })

beforeEach(() => {
  setTables({
    profiles,
    transactions,
    accounts: [{ id: 'bank', name: 'Rekening', type: 'bank', initial_balance: 0 }],
  })
  setSignedIn(true)
})

test('shows a part of a long list and the rest on request', async () => {
  const { user } = renderApp('/money')
  await waitFor(() => expect(rows()).toHaveLength(60))
  await user.click(screen.getByRole('button', { name: 'Tampilkan lagi' }))
  expect(rows()).toHaveLength(70)
})

test('finds one transaction by its category', async () => {
  const { user } = renderApp('/money')
  await user.type(await screen.findByLabelText('Cari transaksi'), 'bensin')
  expect(rows()).toHaveLength(1)
  await user.type(screen.getByLabelText('Cari transaksi'), ' xyz')
  expect(screen.getByText('Tidak ada yang cocok.')).toBeVisible()
})

test('the largest amounts come first, each with its own day', async () => {
  const { user } = renderApp('/money')
  await user.click(await screen.findByRole('button', { name: 'Saring dan urutkan' }))
  await user.click(await screen.findByRole('radio', { name: 'Terbesar' }))
  await user.click(screen.getByRole('button', { name: 'Lihat hasilnya' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(rows()[0]).toHaveAccessibleName(/^Bensin .*Rekening -70\.000$/)
})

test('offers to record the next one right after saving', async () => {
  const { user } = renderApp('/money')
  await user.click(await screen.findByRole('button', { name: 'Catat transaksi' }))
  expect(await screen.findByLabelText('Jumlah')).toHaveFocus()
  await user.keyboard('25000')
  await screen.findByRole('radio', { name: 'Rekening' })
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(recordedWrites).toHaveLength(1))
  const notice = await screen.findByRole('button', { name: 'Catat lagi' })
  await user.click(notice)
  const form = await screen.findByRole('dialog')
  expect(within(form).getByLabelText('Jumlah')).toHaveValue('')
})
