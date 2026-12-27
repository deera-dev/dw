import { screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { addDays, toDateKey, toIso } from '@/shared/local-date'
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
    travel_wishlist: [
      { id: 'dream', place_name: 'Labuan Bajo', notes: null, created_at: '' },
    ],
    transactions: [{ id: 'cost', amount: 0 }],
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
    {
      table: 'travel_checklist_items',
      action: 'insert',
      value: expect.arrayContaining([
        { title: 'Pesan penginapan', created_by: 'first', travel_plan_id: 'trip' },
      ]),
    },
  ])
})

test('picks a dream place without typing it', async () => {
  const { user } = renderApp('/travel')
  await user.click(await screen.findByRole('button', { name: 'Tambah rencana' }))
  await user.click(await screen.findByRole('button', { name: 'Labuan Bajo' }))
  expect(screen.getByLabelText('Mau ke mana?')).toHaveValue('Labuan Bajo')
})

test('sets the reminder to get ready in one tap', async () => {
  const day = addDays(toDateKey(new Date()), 5)
  setTables({ profiles, travel_plans: [{ ...trip, planned_date: day }] })
  const { user } = renderApp('/travel/trip')
  await user.click(await screen.findByRole('button', { name: 'Ingatkan siap-siap' }))
  await waitFor(() => expect(recordedWrites).toHaveLength(1))
  expect(recordedWrites).toMatchObject([
    {
      table: 'reminders',
      value: {
        title: 'Siap-siap ke Bandung',
        start_at: toIso(addDays(day, -1), '19:00'),
      },
    },
  ])
})

test('does not count a trip expense twice', async () => {
  setTables({
    profiles,
    travel_plans: [{ ...trip, planned_date: addDays(toDateKey(new Date()), -2) }],
    transactions: [{ id: 'hotel', amount: 700_000 }],
  })
  const { user } = renderApp('/travel/trip')
  await user.click(await screen.findByRole('button', { name: 'Sudah jalan' }))
  expect(await screen.findByText(/^Rp700.000 buat jalan-jalan/)).toBeVisible()
  expect(screen.getByLabelText('Habis berapa?')).toHaveValue('')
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
