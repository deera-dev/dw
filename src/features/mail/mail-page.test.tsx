import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { MailItem } from '@/features/mail/api'
import { recordedWrites, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { mailItem, parcel, trip } from '@/test/mail-items'
import { renderApp } from '@/test/render-app'

function show(items: MailItem[]) {
  setTables({ profiles, mail_items: items })
  return renderApp('/mail')
}

const saved = (value: unknown) =>
  waitFor(() =>
    expect(recordedWrites).toEqual([{ table: 'mail_items', action: 'update', value }]),
  )

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-10T09:00:00+07:00'), toFake: ['Date'] })
  setSignedIn(true)
})

afterEach(() => {
  vi.useRealTimers()
})

test('shows what came by mail and that DW filled it in', async () => {
  show([mailItem('bill'), parcel('parcel', { pays_cash: true }), trip('trip')])
  expect(await screen.findByText(/Diisi DW dari email/)).toBeVisible()
  expect(screen.getByRole('list', { name: 'Tagihan' })).toHaveTextContent(
    'Internet Contoh Jatuh tempo Sabtu, 12 Des Rp250.000',
  )
  expect(screen.getByRole('list', { name: 'Paket' })).toHaveTextContent(
    'Toko Satu Di jalan · Siapkan Rp85.000 tunai',
  )
  expect(screen.getByRole('list', { name: 'Tiket dan janji' })).toHaveTextContent(
    'Kereta A ke B Senin, 14 Des, 09.30 · Stasiun A',
  )
})

test('a bill is closed or undone from its own sheet', async () => {
  const { user } = show([mailItem('bill')])
  await user.click(await screen.findByRole('button', { name: /^Internet Contoh/ }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Internet Contoh' }))
  expect(sheet.getByText('Rp250.000')).toBeVisible()
  expect(sheet.getByRole('button', { name: 'Sudah dibayar' })).toBeEnabled()
  await user.click(sheet.getByRole('button', { name: 'Hapus dari DW' }))
  await saved({ status: 'removed' })
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
})

test('what was removed can come back', async () => {
  const { user } = show([mailItem('bill', { status: 'removed' })])
  await user.click(await screen.findByRole('button', { name: /^Internet Contoh/ }))
  await user.click(await screen.findByRole('button', { name: 'Kembalikan' }))
  await saved({ status: 'open' })
})

test('an unclear day is answered by one tap', async () => {
  const { user } = show([
    trip('trip', {
      status: 'asking',
      day: null,
      starts_at: null,
      choices: ['2027-02-03', '2027-03-02'],
    }),
  ])
  expect(await screen.findByText('Kereta A ke B tanggal berapa?')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Selasa, 2 Mar' }))
  await saved({ status: 'open', day: '2027-03-02', starts_at: null })
})

test('a bill without a day asks for it', async () => {
  const { user } = show([
    mailItem('tax', {
      label: 'Pajak kendaraan',
      status: 'asking',
      day: null,
      choices: [],
    }),
  ])
  expect(
    await screen.findByText('Pajak kendaraan jatuh tempo tanggal berapa?'),
  ).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Simpan' })).toBeNull()
  fireEvent.change(screen.getByLabelText('Tanggal'), { target: { value: '2027-01-15' } })
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await saved({ status: 'open', day: '2027-01-15', starts_at: null })
})

test('says so when nothing came yet', async () => {
  show([])
  expect(await screen.findByText(/Belum ada tagihan, paket, atau tiket/)).toBeVisible()
})
