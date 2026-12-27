import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { recordedWrites, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-10T07:00:00+07:00'), toFake: ['Date'] })
  const now = new Date().toISOString()
  setTables({
    profiles,
    v_current_balance: [{ balance: 4_850_000 }],
    v_current_month_expense: [{ total_pengeluaran_bulan_ini: 3_275_000 }],
    v_today_meals: [
      { id: 'dinner', meal_type: 'malam', menu_description: 'Sayur asem' },
      { id: 'lunch', meal_type: 'siang', menu_description: 'Soto ayam' },
    ],
    f_today_reminders: [
      { reminder_id: 'internet', title: 'Bayar internet', occurs_at: now },
    ],
    water_logs: [
      { id: 'one', created_by: 'first', amount_glasses: 2, recorded_at: now },
      { id: 'two', created_by: 'second', amount_glasses: 3, recorded_at: now },
    ],
  })
  setSignedIn(true)
})

afterEach(() => {
  vi.useRealTimers()
})

test('opens with the money, both people and the plan for today', async () => {
  renderApp()
  expect(await screen.findByText('Rp4.850.000')).toBeVisible()
  expect(await screen.findByText('Rp3.275.000')).toBeVisible()
  const denny = await screen.findByRole('region', { name: 'Denny' })
  const wulan = screen.getByRole('region', { name: 'Wulan' })
  await waitFor(() => expect(denny).toHaveTextContent('2 dari 8 gelas'))
  expect(wulan).toHaveTextContent('3 dari 8 gelas')
  expect(await screen.findByText('Bayar internet')).toBeVisible()
  const meals = screen.getAllByText(/Soto ayam|Sayur asem/)
  expect(meals.map((meal) => meal.textContent)).toEqual(['Soto ayam', 'Sayur asem'])
})

test('only the person who is signed in can add a glass', async () => {
  const { user } = renderApp()
  const denny = await screen.findByRole('region', { name: 'Denny' })
  const wulan = screen.getByRole('region', { name: 'Wulan' })
  expect(within(wulan).queryByRole('button')).toBeNull()
  await user.click(within(denny).getByRole('button', { name: 'Minum' }))
  await waitFor(() =>
    expect(recordedWrites).toEqual([
      {
        table: 'water_logs',
        action: 'insert',
        value: { created_by: 'first', amount_glasses: 1 },
      },
    ]),
  )
})
