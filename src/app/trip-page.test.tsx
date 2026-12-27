import { screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { samplePlan, samplePocket } from '@/features/finance/plan/sample-plan'
import { recordedCalls, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

const trip = {
  id: 'trip',
  destination: 'Kota contoh',
  planned_date: '2027-03-15',
  budget: 2_000_000,
  status: 'rencana',
  expense_transaction_id: null,
  created_at: '2026-12-01T08:00:00+07:00',
}

function show(plan: unknown, patch = {}) {
  setTables({ profiles, travel_plans: [{ ...trip, ...patch }], money_plan: plan })
  return renderApp('/travel/trip')
}

beforeEach(() => {
  setSignedIn(true)
  vi.useFakeTimers({ now: new Date('2026-12-10T10:00:00+07:00'), toFake: ['Date'] })
})

afterEach(() => {
  vi.useRealTimers()
})

test('a trip says how much to set aside each month', async () => {
  const pocket = samplePocket('Liburan', {
    kind: 'goal',
    categories: ['Jalan-Jalan'],
    carried: 500_000,
  })
  show(samplePlan({ pockets: [pocket] }))
  const saving = await screen.findByRole('link', { name: /Terkumpul di Liburan/ })
  expect(saving).toHaveTextContent('Rp500.000')
  expect(saving).toHaveTextContent(
    'Kurang 1.500.000. Sisihkan 500.000 tiap bulan biar cukup sebelum 15 Maret.',
  )
})

test('a trip without a pocket becomes a target with one tap', async () => {
  const { user } = show(samplePlan())
  await user.click(await screen.findByRole('button', { name: 'Jadikan target' }))
  await waitFor(() => expect(JSON.stringify(recordedCalls)).toContain('"Jalan-Jalan"'))
})

test('says nothing about money without a budget', async () => {
  show(samplePlan(), { budget: null })
  expect(await screen.findByText('Kota contoh')).toBeVisible()
  expect(screen.queryByText('Uangnya')).toBeNull()
})
