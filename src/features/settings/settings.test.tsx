import { screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { recordedWrites, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

beforeEach(() => {
  setTables({ profiles })
  setSignedIn(true)
})

test('changes the targets and leaves the smoking details alone', async () => {
  const { user } = renderApp('/settings')
  await user.click(await screen.findByRole('button', { name: 'Ubah target' }))
  const glasses = await screen.findByLabelText('Minum sehari (gelas)')
  await user.clear(glasses)
  await user.type(glasses, '10')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(recordedWrites).toEqual([
    {
      table: 'profiles',
      action: 'update',
      value: {
        daily_water_target_glasses: 10,
        weekly_exercise_target_minutes: 150,
        is_smoker: false,
      },
    },
  ])
})

test('turns the digest off with one tap', async () => {
  const { user } = renderApp('/settings')
  await user.click(await screen.findByRole('checkbox', { name: /^Kabar pagi/ }))
  await waitFor(() =>
    expect(recordedWrites).toMatchObject([{ value: { notify_digest: false } }]),
  )
})

test('prepares a copy of everything and saves it as a file', async () => {
  const createObjectURL = vi.fn((_file: File) => 'blob:copy')
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }))
  const { user } = renderApp('/settings')
  await user.click(await screen.findByRole('button', { name: 'Siapkan salinan' }))
  await user.click(await screen.findByRole('button', { name: 'Simpan berkas' }))
  const file = createObjectURL.mock.calls[0]?.[0]
  expect(file?.name).toMatch(/^dw-\d{4}-\d{2}-\d{2}\.json$/)
  expect(JSON.parse((await file?.text()) ?? '')).toMatchObject({ profiles })
  vi.unstubAllGlobals()
})
