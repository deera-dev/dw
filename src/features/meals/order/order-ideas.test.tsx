import { screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import {
  recordedCalls,
  recordedWrites,
  setSignedIn,
  setTables,
} from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'
import { GRAB_FOOD } from './grab-address'

const TITLE = 'Mau order apa buat makan siang?'

const show = (path: string, patch = {}) => {
  setTables({
    profiles,
    order_ideas: {
      date: '2026-12-10',
      meal: 'siang',
      isChosen: false,
      room: 150_000,
      ideas: [
        {
          name: 'Warung Contoh',
          kind: 'shop',
          price: 40_000,
          lastOn: '2026-12-01',
          dishes: ['Nasi ayam'],
        },
        { name: 'Soto', kind: 'dish', price: null, lastOn: null, dishes: [] },
      ],
      ...patch,
    },
  })
  return renderApp(path)
}

const at = (hour: string) =>
  vi.useFakeTimers({ now: new Date(`2026-12-10T${hour}:00+07:00`), toFake: ['Date'] })

beforeEach(() => {
  setSignedIn(true)
  at('11:00')
})

afterEach(() => {
  vi.useRealTimers()
})

test('one tap sets the menu, copies the name and opens GrabFood', async () => {
  const { user } = show('/')
  const pick = await screen.findByRole('link', {
    name: 'Order Warung Contoh di GrabFood',
  })
  expect(pick).toHaveAttribute('href', GRAB_FOOD)
  expect(screen.getByText(/^Nasi ayam, sekitar 40\.000, terakhir/)).toBeVisible()
  await user.click(pick)
  await waitFor(() => expect(recordedWrites).toHaveLength(1))
  expect(recordedWrites[0]).toMatchObject({
    table: 'meal_plans',
    action: 'upsert',
    value: [
      {
        meal_date: '2026-12-10',
        meal_type: 'siang',
        menu_description: 'Warung Contoh',
        is_ordered: true,
      },
    ],
  })
  expect(await navigator.clipboard.readText()).toBe('Warung Contoh')
})

test('not this one is remembered', async () => {
  const { user } = show('/meals')
  await user.click(await screen.findByRole('button', { name: 'Jangan Soto' }))
  await waitFor(() =>
    expect(recordedCalls).toContainEqual({
      name: 'skip_order_idea',
      args: { p_name: 'Soto' },
    }),
  )
})

test('home stays quiet between meals and once the meal is chosen', async () => {
  at('08:00')
  show('/')
  await waitFor(() =>
    expect(recordedCalls.some(({ name }) => name === 'order_ideas')).toBe(true),
  )
  expect(screen.queryByText(TITLE)).toBeNull()
})

test('says nothing once the meal is chosen', async () => {
  show('/meals', { isChosen: true })
  await screen.findByRole('button', { name: /Malam/ })
  expect(screen.queryByText(TITLE)).toBeNull()
})

test('the address is the one Grab uses on its own site', () => {
  expect(new URL(GRAB_FOOD).hostname).toBe('grab.onelink.me')
  expect(new URL(GRAB_FOOD).searchParams.get('af_dp')).toBe(
    'grab://open?screenType=GRABFOOD',
  )
})
