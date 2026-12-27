import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { addDays, toDateKey } from '@/shared/local-date'
import { recordedWrites, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

const today = toDateKey(new Date())
const tracked = {
  id: 'one',
  is_enabled: true,
  tracking_mode: 'hamil',
  pregnancy_start_date: addDays(today, -99),
  last_period_date: null,
  cycle_length_days: 28,
  updated_by: 'second',
}

beforeEach(() => {
  setTables({
    profiles,
    pregnancy_profile: [tracked],
    pregnancy_checklist_items: [{ id: 'bag', title: 'Tas', is_done: false }],
    pregnancy_emergency_contacts: [
      { id: 'clinic', name: 'Klinik', role: null, phone: '021 555 0100' },
    ],
  })
  setSignedIn(true)
})

test('shows how far along the pregnancy is and calls a contact', async () => {
  renderApp('/health/pregnancy')
  expect(await screen.findByText('14 minggu 1 hari')).toBeVisible()
  expect(screen.getByText('181 hari lagi')).toBeVisible()
  expect(await screen.findByRole('link', { name: 'Telepon Klinik' })).toHaveAttribute(
    'href',
    'tel:0215550100',
  )
})

test('switches tracking off without wiping the dates', async () => {
  const { user } = renderApp('/health/pregnancy')
  await user.click(await screen.findByRole('button', { name: 'Ubah' }))
  await user.click(await screen.findByRole('radio', { name: 'Tidak dulu' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(recordedWrites).toMatchObject([
    { action: 'update', value: { is_enabled: false, updated_by: 'first' } },
  ])
  expect(recordedWrites[0]?.value).not.toHaveProperty('pregnancy_start_date')
})

test('starts tracking the cycle from the last period', async () => {
  setTables({ profiles })
  const { user } = renderApp('/health/pregnancy')
  await user.click(await screen.findByRole('button', { name: 'Mulai pantau' }))
  const lastPeriod = addDays(today, -5)
  fireEvent.change(await screen.findByLabelText('Hari pertama haid terakhir'), {
    target: { value: lastPeriod },
  })
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(recordedWrites).toEqual([
    {
      table: 'pregnancy_profile',
      action: 'insert',
      value: {
        is_enabled: true,
        tracking_mode: 'siklus',
        cycle_length_days: 28,
        last_period_date: lastPeriod,
        updated_by: 'first',
      },
    },
  ])
})

const inCycle = (daysAgo: number) =>
  setTables({
    profiles,
    pregnancy_profile: [
      {
        ...tracked,
        tracking_mode: 'siklus',
        pregnancy_start_date: null,
        last_period_date: addDays(today, -daysAgo),
      },
    ],
  })

test('records a period that starts today in one tap', async () => {
  inCycle(29)
  const { user } = renderApp('/health/pregnancy')
  await user.click(await screen.findByRole('button', { name: 'Haid mulai hari ini' }))
  await waitFor(() =>
    expect(recordedWrites).toMatchObject([{ value: { last_period_date: today } }]),
  )
})

test('does not ask about a period halfway through the cycle', async () => {
  inCycle(12)
  renderApp('/health/pregnancy')
  await screen.findByText('Haid berikutnya')
  expect(screen.queryByRole('button', { name: 'Haid mulai hari ini' })).toBeNull()
})

test('ticks, adds and removes what has to be prepared', async () => {
  const { user } = renderApp('/health/pregnancy')
  await user.click(await screen.findByRole('checkbox', { name: 'Tas' }))
  await user.type(screen.getByLabelText('Tambah yang perlu disiapkan'), 'Popok{Enter}')
  await waitFor(() => expect(recordedWrites).toHaveLength(2))
  await user.click(screen.getByRole('button', { name: 'Ubah Tas' }))
  await user.click(await screen.findByRole('button', { name: 'Hapus' }))
  await user.click(screen.getByRole('button', { name: 'Hapus' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(recordedWrites).toMatchObject([
    { action: 'update', value: { is_done: true } },
    { action: 'insert', value: [{ title: 'Popok', created_by: 'first' }] },
    { action: 'delete' },
  ])
})
