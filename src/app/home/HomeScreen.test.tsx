import { fireEvent, screen } from '@testing-library/react-native'
import { useAuthStore } from '../../shared/auth/authStore'
import { recordedWrites, setTables } from '../../test/fakeSupabase'
import { profiles, session } from '../../test/fixtures'
import { renderApp } from '../../test/renderApp'

beforeEach(() => {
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
  useAuthStore.setState({ session, loading: false, error: null })
})

test('opens with the money, both people and the plan for today', async () => {
  renderApp()
  expect(await screen.findByText('Rp4.850.000')).toBeOnTheScreen()
  expect(await screen.findByText('Rp3.275.000')).toBeOnTheScreen()
  expect(await screen.findByLabelText('Denny, 2 dari 8 gelas')).toBeOnTheScreen()
  expect(await screen.findByLabelText('Wulan, 3 dari 8 gelas')).toBeOnTheScreen()
  expect(await screen.findByLabelText('Siang, Soto ayam')).toBeOnTheScreen()
  expect(await screen.findByLabelText(/Bayar internet/)).toBeOnTheScreen()
})

test('adds a glass for the person who is signed in', async () => {
  renderApp()
  fireEvent.press(await screen.findByRole('button', { name: 'Minum' }))
  await screen.findByRole('button', { name: 'Minum' })
  expect(recordedWrites).toEqual([
    {
      table: 'water_logs',
      action: 'insert',
      value: { created_by: 'first', amount_glasses: 1 },
    },
  ])
})
