import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { recordedWrites, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

const reminder = (id: string, patch: object) => ({
  id,
  title: id,
  category: 'umum',
  recurrence: 'sekali',
  start_at: '2026-03-10T10:00:00+07:00',
  daily_times: null,
  is_urgent: true,
  is_active: true,
  place: null,
  travel_minutes: null,
  bring: [],
  ...patch,
})

const at = (id: string, time: string) => ({
  reminder_id: id,
  title: id,
  category: 'umum',
  is_urgent: true,
  occurs_at: `2026-03-10T${time}:00+07:00`,
})

beforeEach(() => {
  vi.useFakeTimers({
    shouldAdvanceTime: true,
    now: new Date('2026-03-10T08:00:00+07:00'),
  })
  setTables({
    profiles,
    reminders: [
      reminder('Arisan', {
        place: 'Rumah Bu Contoh',
        travel_minutes: 45,
        bring: ['Kue'],
      }),
      reminder('Senam', { place: 'Lapangan' }),
      reminder('Vitamin', {}),
    ],
    f_upcoming_reminders: [
      at('Arisan', '10:00'),
      at('Senam', '16:00'),
      at('Vitamin', '19:00'),
    ],
  })
  setSignedIn(true)
})

afterEach(() => vi.useRealTimers())

test('home says when to leave and what to take, and asks the way once', async () => {
  const { user } = renderApp('/')
  const today = await screen.findByRole('region', { name: 'Siap-siap hari ini' })
  expect(within(today).getByText('Berangkat jam 09.15 ke Rumah Bu Contoh')).toBeVisible()
  expect(within(today).getByText('Bawa Kue')).toBeVisible()
  expect(within(today).queryByText('Vitamin')).toBeNull()
  await user.click(within(today).getByRole('button', { name: '30 menit' }))
  await waitFor(() =>
    expect(recordedWrites[0]).toMatchObject({
      table: 'reminders',
      value: { travel_minutes: 30 },
    }),
  )
})
