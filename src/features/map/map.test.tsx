import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { recordedWrites, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'
import { useDeviceSharing } from './device-sharing'

const now = new Date().toISOString()
const position = (id: string, latitude: number) => ({
  profile_id: id,
  latitude,
  longitude: 106.8,
  speed_mps: null,
  is_sharing: true,
  arrived_at: now,
  updated_at: now,
})

const watchPosition = vi.fn()

beforeEach(() => {
  watchPosition.mockReset()
  vi.stubGlobal('navigator', {
    ...navigator,
    geolocation: { watchPosition, clearWatch: vi.fn(), getCurrentPosition: vi.fn() },
  })
  useDeviceSharing.setState({ isOn: false, isRefused: false })
  setTables({
    profiles,
    locations: [position('first', -6.2), position('second', -6.3)],
    saved_places: [
      {
        id: 'home',
        name: 'Rumah kita',
        category: 'rumah',
        latitude: -6.2,
        longitude: 106.8,
      },
    ],
  })
  setSignedIn(true)
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('tells where both of them are and how far apart', async () => {
  renderApp('/map')
  expect(await screen.findByText('Di rumah')).toBeVisible()
  expect(screen.getByText('Terpisah 11,1 km')).toBeVisible()
  expect(screen.getByRole('link', { name: 'Rute ke Rumah kita' })).toHaveAttribute(
    'href',
    'https://www.google.com/maps/search/?api=1&query=-6.2,106.8',
  )
})

test('asks for the location only after sharing is turned on', async () => {
  setTables({ profiles, locations: [position('second', -6.3)], saved_places: [] })
  const { user } = renderApp('/map')
  await user.click(await screen.findByRole('button', { name: 'Bagikan lokasiku' }))
  expect(watchPosition).toHaveBeenCalledOnce()
  const report = watchPosition.mock.calls[0]?.[0]
  act(() =>
    report({ coords: { latitude: -6.4, longitude: 106.8, speed: 1 }, timestamp: 1 }),
  )
  await waitFor(() =>
    expect(recordedWrites).toMatchObject([
      {
        table: 'locations',
        action: 'upsert',
        value: { profile_id: 'first', latitude: -6.4, is_sharing: true },
      },
    ]),
  )
})

test('stops showing the last position of a phone that is no longer sending', async () => {
  const { user } = renderApp('/map')
  await user.click(await screen.findByRole('button', { name: 'Berhenti berbagi lokasi' }))
  await waitFor(() =>
    expect(recordedWrites).toMatchObject([
      { table: 'locations', action: 'update', value: { is_sharing: false } },
    ]),
  )
})

test('does not watch the location before anyone asks for it', async () => {
  renderApp('/map')
  await screen.findByText('Di rumah')
  expect(watchPosition).not.toHaveBeenCalled()
})

test('saves a place from a Google Maps link', async () => {
  const { user } = renderApp('/map')
  await user.click(await screen.findByRole('button', { name: 'Simpan tempat' }))
  fireEvent.change(await screen.findByLabelText('Tempel link Google Maps'), {
    target: {
      value: 'https://www.google.com/maps/place/Kopi+Pojok/data=!3d-6.25!4d106.85',
    },
  })
  expect(screen.getByLabelText('Nama tempat')).toHaveValue('Kopi Pojok')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(recordedWrites).toEqual([
    {
      table: 'saved_places',
      action: 'insert',
      value: {
        name: 'Kopi Pojok',
        category: 'resto_cafe',
        notes: null,
        latitude: -6.25,
        longitude: 106.85,
        created_by: 'first',
      },
    },
  ])
})
