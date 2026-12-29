import { act, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import {
  recordedCalls,
  recordedFiles,
  recordedLogins,
  refuseLogin,
  setFiles,
  setSignedIn,
  setTables,
} from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

const CARD = 'a/front.jpg'
const PIN = '274951'
const shut = {
  hasPin: true,
  changedBy: 'second',
  changedAt: '2026-12-29T03:00:00Z',
  openSeconds: 0,
  lockedSeconds: 0,
}
const open = { ...shut, openSeconds: 300 }

const tables: Record<string, unknown> = {}

function prepare(next: Record<string, unknown>) {
  Object.assign(tables, next)
}

async function openCard() {
  const app = renderApp('/documents')
  await app.user.click(await screen.findByRole('button', { name: 'KTP Foto' }))
  return app
}

beforeEach(() => {
  prepare({
    profiles,
    documents: [{ id: 'a', title: 'KTP', owner_id: 'first', paths: [CARD] }],
    stray_document_files: [],
    document_access: shut,
    unlock_documents: 'right',
    set_document_pin: 'right',
  })
  setTables(tables)
  setFiles({ [CARD]: new Blob(['card'], { type: 'image/jpeg' }) })
  setSignedIn(true)
  URL.createObjectURL = () => 'blob:sample'
  URL.revokeObjectURL = () => undefined
})

test('the document stays shut until the sixth digit of the PIN', async () => {
  const { user } = await openCard()
  const field = await screen.findByLabelText('PIN dokumen')
  expect(screen.getByText('PIN ini dibuat Wulan, 29 Desember.')).toBeVisible()
  expect(screen.queryByRole('img', { name: 'KTP Denny' })).toBeNull()
  expect(recordedFiles).toEqual([])
  prepare({ document_access: open })
  await user.type(field, PIN)
  expect(await screen.findByRole('img', { name: 'KTP Denny' })).toBeVisible()
  expect(recordedCalls).toContainEqual({
    name: 'unlock_documents',
    args: { p_pin: PIN },
  })
})

test('a wrong PIN empties the field for the next try', async () => {
  prepare({ unlock_documents: 'wrong' })
  const { user } = await openCard()
  await user.type(await screen.findByLabelText('PIN dokumen'), PIN)
  expect(await screen.findByRole('alert')).toHaveTextContent('PIN salah.')
  expect(screen.getByLabelText('PIN dokumen')).toHaveValue('')
})

test('after too many tries it says how long to wait', async () => {
  prepare({ document_access: { ...shut, lockedSeconds: 290 } })
  await openCard()
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Salah 5 kali. Coba lagi 5 menit lagi.',
  )
  expect(screen.queryByLabelText('PIN dokumen')).toBeNull()
  expect(screen.getByRole('button', { name: 'Lupa PIN' })).toBeVisible()
})

test('the document shuts again when the five minutes are over', async () => {
  prepare({ document_access: open })
  await openCard()
  expect(await screen.findByRole('img', { name: 'KTP Denny' })).toBeVisible()
  const later = Date.now() + 301_000
  const clock = vi.spyOn(Date, 'now').mockReturnValue(later)
  act(() => void document.dispatchEvent(new Event('visibilitychange')))
  expect(screen.queryByRole('img', { name: 'KTP Denny' })).toBeNull()
  expect(screen.getByLabelText('PIN dokumen')).toBeVisible()
  clock.mockRestore()
})

test('a change in progress is kept while the PIN is asked again', async () => {
  prepare({ document_access: open })
  const { user } = await openCard()
  await user.click(await screen.findByRole('button', { name: 'Ubah' }))
  const name = await screen.findByLabelText('Nama dokumen')
  await user.clear(name)
  await user.type(name, 'KTP lama')
  const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 301_000)
  act(() => void document.dispatchEvent(new Event('visibilitychange')))
  expect(name).not.toBeVisible()
  clock.mockRestore()
  await user.type(screen.getByLabelText('PIN dokumen'), PIN)
  await waitFor(() => expect(name).toBeVisible())
  expect(name).toHaveValue('KTP lama')
})

test('the first one to open a document makes the PIN', async () => {
  prepare({ document_access: { ...shut, hasPin: false, changedBy: null } })
  const { user } = await openCard()
  expect(await screen.findByText('Satu PIN buat kalian berdua, 6 angka.')).toBeVisible()
  await user.type(screen.getByLabelText('PIN baru'), '12')
  await user.click(screen.getByRole('button', { name: 'Simpan PIN' }))
  expect(screen.getByRole('alert')).toHaveTextContent('PIN baru harus 6 angka.')
  await user.type(screen.getByLabelText('PIN baru'), '7493')
  prepare({ document_access: open })
  await user.click(screen.getByRole('button', { name: 'Simpan PIN' }))
  expect(await screen.findByRole('img', { name: 'KTP Denny' })).toBeVisible()
  expect(recordedCalls).toContainEqual({
    name: 'set_document_pin',
    args: { p_new: '127493' },
  })
})

test('a PIN that is easy to guess is refused', async () => {
  prepare({ document_access: open, set_document_pin: 'easy' })
  const { user } = renderApp('/documents')
  await user.click(await screen.findByRole('button', { name: 'Ganti PIN' }))
  await user.type(await screen.findByLabelText('PIN sekarang'), PIN)
  await user.type(screen.getByLabelText('PIN baru'), '123456')
  await user.click(screen.getByRole('button', { name: 'Simpan PIN' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Terlalu gampang ditebak.')
  expect(recordedCalls).toContainEqual({
    name: 'set_document_pin',
    args: { p_new: '123456', p_current: PIN },
  })
})

test('a forgotten PIN is replaced with the DW password', async () => {
  const { user } = await openCard()
  await user.click(await screen.findByRole('button', { name: 'Lupa PIN' }))
  await user.type(screen.getByLabelText('Kata sandi DW'), 'contoh')
  await user.type(screen.getByLabelText('PIN baru'), PIN)
  prepare({ document_access: open })
  await user.click(screen.getByRole('button', { name: 'Simpan PIN' }))
  expect(await screen.findByRole('img', { name: 'KTP Denny' })).toBeVisible()
  expect(recordedLogins).toEqual([{ email: 'denny@deera.id', password: 'contoh' }])
  expect(recordedCalls).toContainEqual({ name: 'set_document_pin', args: { p_new: PIN } })
})

test('a wrong password does not touch the PIN', async () => {
  refuseLogin('invalid_credentials')
  const { user } = await openCard()
  await user.click(await screen.findByRole('button', { name: 'Lupa PIN' }))
  await user.type(screen.getByLabelText('Kata sandi DW'), 'salah')
  await user.type(screen.getByLabelText('PIN baru'), PIN)
  await user.click(screen.getByRole('button', { name: 'Simpan PIN' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Kata sandi salah.')
  expect(recordedCalls.map(({ name }) => name)).not.toContain('set_document_pin')
})
