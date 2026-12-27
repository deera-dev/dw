import { screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { toDateKey } from '@/shared/local-date'
import { recordedWrites, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

const trip = {
  id: 'trip',
  destination: 'Bandung',
  planned_date: null,
  budget: 1_500_000,
  status: 'rencana',
  expense_transaction_id: null,
  created_at: new Date().toISOString(),
}

beforeEach(() => {
  setTables({
    profiles,
    travel_plans: [trip],
    transactions: [{ id: 'cost' }],
    accounts: [{ id: 'bank', name: 'BCA' }],
  })
  setSignedIn(true)
})

test('plans a trip with only a destination', async () => {
  const { user } = renderApp('/travel')
  await user.click(await screen.findByRole('button', { name: 'Tambah rencana' }))
  await user.type(await screen.findByLabelText('Mau ke mana?'), 'Yogyakarta')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(recordedWrites).toEqual([
    {
      table: 'travel_plans',
      action: 'insert',
      value: {
        destination: 'Yogyakarta',
        planned_date: null,
        budget: null,
        created_by: 'first',
      },
    },
  ])
})

test('records what the trip cost when it is over', async () => {
  const { user } = renderApp('/travel')
  await user.click(await screen.findByRole('button', { name: /^Bandung/ }))
  await user.click(await screen.findByRole('button', { name: 'Sudah jalan' }))
  expect(await screen.findByLabelText('Habis berapa?')).toHaveValue('1.500.000')
  await screen.findByRole('radio', { name: 'BCA' })
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(recordedWrites).toMatchObject([
    {
      table: 'transactions',
      action: 'insert',
      value: {
        amount: 1_500_000,
        account_id: 'bank',
        transaction_date: toDateKey(new Date()),
      },
    },
    {
      table: 'travel_plans',
      action: 'update',
      value: { expense_transaction_id: 'cost' },
    },
  ])
})

test('removes the expense when a finished trip is planned again', async () => {
  setTables({
    profiles,
    travel_plans: [{ ...trip, status: 'selesai', expense_transaction_id: 'cost' }],
  })
  const { user } = renderApp('/travel/trip')
  await user.click(await screen.findByRole('button', { name: 'Rencanakan lagi' }))
  await waitFor(() => expect(recordedWrites).toHaveLength(2))
  expect(recordedWrites).toMatchObject([
    {
      table: 'travel_plans',
      value: { status: 'rencana', expense_transaction_id: null },
    },
    { table: 'transactions', action: 'delete' },
  ])
})
