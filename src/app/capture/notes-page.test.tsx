import { screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { recordedWrites, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

const note = {
  id: 'one',
  body: 'minum 2 gelas',
  created_by: 'second',
  created_at: new Date().toISOString(),
  placed_at: null,
}

beforeEach(() => {
  setTables({ profiles, notes: [note] })
  setSignedIn(true)
})

async function openNote() {
  const { user } = renderApp('/notes')
  await user.click(await screen.findByRole('button', { name: /minum 2 gelas Wulan/ }))
  return user
}

test('a note can be changed and removed', async () => {
  const user = await openNote()
  const body = await screen.findByLabelText('Isinya')
  await user.clear(body)
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Isi catatannya.')
  await user.type(body, 'minum 3 gelas')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(recordedWrites).toEqual([
      { table: 'notes', action: 'update', value: { body: 'minum 3 gelas' } },
    ]),
  )
})

test('a note goes back through the box and leaves the list once it is saved', async () => {
  const user = await openNote()
  await user.click(
    await screen.findByRole('button', { name: 'Taruh lewat kotak catatan' }),
  )
  const box = await screen.findByLabelText('Tanya atau catat')
  expect(box).toHaveValue('minum 2 gelas')
  await user.type(box, '{Enter}')
  await waitFor(() => expect(recordedWrites).toHaveLength(2))
  expect(recordedWrites[0]?.table).toBe('water_logs')
  expect(recordedWrites[1]).toEqual({
    table: 'notes',
    action: 'update',
    value: { placed_at: expect.any(String) },
  })
  await user.click(screen.getByRole('button', { name: 'Batalkan' }))
  await waitFor(() => expect(recordedWrites).toHaveLength(4))
  expect(recordedWrites[3]?.value).toEqual({ placed_at: null })
})
