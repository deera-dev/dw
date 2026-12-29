import { screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { recordedWrites, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

const coffee = {
  id: 'coffee',
  type: 'pengeluaran',
  amount: 18_000,
  category: 'Jajan',
  description: 'Kopi',
  account_id: 'cash',
  recorded_by: 'first',
  transaction_date: '2026-12-10',
  created_at: '2026-12-10T08:00:00+07:00',
}

const tables = {
  profiles,
  accounts: [
    { id: 'bank', name: 'BCA', type: 'bank', owner_id: null },
    { id: 'cash', name: 'Tunai', type: 'cash', owner_id: null },
  ],
  transactions: [
    coffee,
    { ...coffee, id: 'older', description: 'Roti', transaction_date: '2026-12-09' },
  ],
}

beforeEach(() => {
  setTables(tables)
  setSignedIn(true)
  vi.useFakeTimers({ now: new Date('2026-12-10T20:10:00+07:00'), toFake: ['Date'] })
})

afterEach(() => {
  vi.useRealTimers()
})

const writesTo = (table: string) =>
  recordedWrites.filter((write) => write.table === table).map(({ value }) => value)

test('one tap says nothing was missed', async () => {
  const { user } = renderApp('/money/missed?day=2026-12-10')
  await user.click(await screen.findByRole('button', { name: 'Nggak ada yang kelewat' }))
  await waitFor(() =>
    expect(writesTo('money_day_checks')).toEqual([{ day: '2026-12-10' }]),
  )
})

test('shows only what that day already holds', async () => {
  renderApp('/money/missed?day=2026-12-09')
  expect(await screen.findByText(/Roti/)).toBeVisible()
  expect(screen.queryByText(/Kopi/)).toBeNull()
})

test('an amount and one tap on the category are enough', async () => {
  const { user } = renderApp('/money/missed?day=2026-12-10')
  await user.type(await screen.findByLabelText('Jumlah'), '25000')
  expect(screen.getByRole('radio', { name: 'Tunai' })).toBeChecked()
  await user.click(screen.getByRole('button', { name: 'Jajan' }))
  await waitFor(() =>
    expect(writesTo('transactions')).toEqual([
      expect.objectContaining({
        type: 'pengeluaran',
        amount: 25_000,
        category: 'Jajan',
        account_id: 'cash',
        transaction_date: '2026-12-10',
      }),
    ]),
  )
  expect(await screen.findByText('Jajan Rp25.000 udah dicatat.')).toBeVisible()
  expect(screen.getByLabelText('Jumlah')).toHaveValue('')
  expect(writesTo('money_day_checks')).toEqual([{ day: '2026-12-10' }])
})

test('says so once one of them has answered, and still takes more', async () => {
  setTables({ ...tables, money_day_checks: [{ day: '2026-12-10' }] })
  renderApp('/money/missed?day=2026-12-10')
  expect(await screen.findByText('Sip, hari ini udah dicek.')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Nggak ada yang kelewat' })).toBeNull()
  expect(screen.getByLabelText('Jumlah')).toBeVisible()
})
