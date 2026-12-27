import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { recordedWrites, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-10T07:00:00+07:00'), toFake: ['Date'] })
  setTables({
    profiles,
    accounts: [{ id: 'cash', name: 'Dompet', type: 'cash', initial_balance: 0 }],
  })
  setSignedIn(true)
})

afterEach(() => {
  vi.useRealTimers()
})

test.each([
  ['Transaksi', 'Transaksi baru'],
  ['Pengingat', 'Pengingat baru'],
  ['Berat', 'Catat berat'],
  ['Tensi', 'Catat tensi'],
])('%s opens its form with one tap', async (label, title) => {
  const { user } = renderApp()
  await user.click(await screen.findByRole('link', { name: label }))
  expect(await screen.findByRole('dialog', { name: title })).toBeVisible()
})

test('saving goes back to the first page and offers the next entry', async () => {
  const { user, history } = renderApp()
  await user.click(await screen.findByRole('link', { name: 'Tensi' }))
  const sheet = within(await screen.findByRole('dialog'))
  await user.type(sheet.getByLabelText(/^Atas/), '118{Enter}')
  expect(sheet.getByLabelText(/^Bawah/)).toHaveFocus()
  await user.keyboard('76{Enter}{Enter}')
  await waitFor(() => expect(recordedWrites).toHaveLength(1))
  await waitFor(() => expect(history.location.pathname).toBe('/'))
  await user.click(await screen.findByRole('button', { name: 'Catat lagi' }))
  expect(await screen.findByRole('dialog', { name: 'Catat tensi' })).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Catat lagi' })).toBeNull()
})

test('closing the form without saving says nothing', async () => {
  const { user, history } = renderApp()
  await user.click(await screen.findByRole('link', { name: 'Berat' }))
  await user.click(await screen.findByRole('button', { name: 'Tutup' }))
  await waitFor(() => expect(history.location.pathname).toBe('/'))
  expect(screen.queryByText('Tersimpan')).toBeNull()
})

test('a planned meal opens from the first page', async () => {
  setTables({
    profiles,
    v_today_meals: [{ id: 'lunch', meal_type: 'siang', menu_description: 'Soto ayam' }],
  })
  const { user } = renderApp()
  await user.click(await screen.findByRole('link', { name: 'Siang Soto ayam' }))
  expect(await screen.findByRole('dialog', { name: 'Siang, Hari ini' })).toBeVisible()
})
