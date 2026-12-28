import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { addDays, toDateKey, toIso } from '@/shared/local-date'
import { recordedWrites, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

const today = toDateKey(new Date())
const tomorrow = addDays(today, 1)

const vitamin = {
  id: 'vitamin',
  title: 'Vitamin',
  category: 'obat',
  recurrence: 'harian',
  start_at: toIso(today, '07:00'),
  daily_times: ['07:00:00', '19:00:00'],
  is_urgent: true,
}

beforeEach(() => {
  setTables({
    profiles,
    reminders: [vitamin],
    f_upcoming_reminders: [
      { reminder_id: 'vitamin', title: 'Vitamin', occurs_at: toIso(tomorrow, '07:00') },
    ],
  })
  setSignedIn(true)
})

test('shows what is coming up and opens the reminder behind it', async () => {
  const { user } = renderApp('/calendar')
  await user.click(await screen.findByRole('button', { name: 'Vitamin 07.00' }))
  expect(await screen.findByLabelText('Jam ke-2')).toHaveValue('19:00')
})

test('saves a reminder for the chosen date and time', async () => {
  const { user } = renderApp('/calendar/reminders')
  await user.click(await screen.findByRole('button', { name: 'Tambah pengingat' }))
  await user.type(await screen.findByLabelText('Ingatkan soal apa?'), 'Bayar listrik')
  fireEvent.change(screen.getByLabelText('Tanggal'), { target: { value: tomorrow } })
  fireEvent.change(screen.getByLabelText('Jam'), { target: { value: '09:30' } })
  await user.click(screen.getByRole('radio', { name: 'Tiap bulan' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(recordedWrites).toEqual([
    {
      table: 'reminders',
      action: 'insert',
      value: {
        title: 'Bayar listrik',
        category: 'tagihan',
        recurrence: 'bulanan',
        start_at: toIso(tomorrow, '09:30'),
        daily_times: null,
        is_urgent: true,
        place: null,
        travel_minutes: null,
        bring: [],
        created_by: 'first',
      },
    },
  ])
})

test('fills a whole reminder from one tap', async () => {
  const { user } = renderApp('/calendar/reminders')
  await user.click(await screen.findByRole('button', { name: 'Tambah pengingat' }))
  await user.click(await screen.findByRole('button', { name: 'Bayar listrik' }))
  expect(screen.queryByRole('button', { name: 'Bayar internet' })).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(recordedWrites).toHaveLength(1))
  expect(recordedWrites).toMatchObject([
    { value: { title: 'Bayar listrik', category: 'tagihan', recurrence: 'bulanan' } },
  ])
})

test('saves the birthdays that DW already knows in one tap', async () => {
  const [denny, wulan] = profiles
  setTables({
    profiles: [
      { ...denny, birth_date: '1990-03-04', marriage_date: '2020-08-09' },
      { ...wulan, birth_date: '1991-05-06', marriage_date: '2020-08-09' },
    ],
    reminders: [
      {
        ...vitamin,
        id: 'birthday',
        title: 'Ultah',
        category: 'tanggal_penting',
        start_at: toIso('2026-03-04', '08:00'),
      },
    ],
  })
  const { user } = renderApp('/calendar/dates')
  await user.click(await screen.findByRole('button', { name: 'Ingatkan tiap tahun' }))
  await waitFor(() => expect(recordedWrites).toHaveLength(1))
  expect(recordedWrites[0]?.value).toMatchObject([
    { title: 'Ulang tahun Wulan', recurrence: 'tahunan' },
    { title: 'Ulang tahun pernikahan', category: 'tanggal_penting' },
  ])
})

test('refuses a single reminder in the past', async () => {
  const { user } = renderApp('/calendar/reminders')
  await user.click(await screen.findByRole('button', { name: 'Tambah pengingat' }))
  await user.type(await screen.findByLabelText('Ingatkan soal apa?'), 'Terlambat')
  fireEvent.change(screen.getByLabelText('Tanggal'), { target: { value: '2020-01-01' } })
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Waktu itu sudah lewat')
  expect(recordedWrites).toEqual([])
})

test('keeps every hour of a daily reminder', async () => {
  const { user } = renderApp('/calendar/reminders')
  await user.click(await screen.findByRole('button', { name: /^Vitamin/ }))
  await user.click(await screen.findByRole('button', { name: 'Tambah jam' }))
  fireEvent.change(screen.getByLabelText('Jam ke-3'), { target: { value: '13:00' } })
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(recordedWrites).toMatchObject([
    { action: 'update', value: { daily_times: ['07:00', '13:00', '19:00'] } },
  ])
})

test('saves an important date as a yearly reminder', async () => {
  const { user } = renderApp('/calendar/dates')
  await user.click(await screen.findByRole('button', { name: 'Tambah tanggal' }))
  await user.type(await screen.findByLabelText('Tanggal apa?'), 'Hari jadi')
  fireEvent.change(screen.getByLabelText('Tanggal'), { target: { value: tomorrow } })
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(recordedWrites).toMatchObject([
    {
      action: 'insert',
      value: {
        category: 'tanggal_penting',
        recurrence: 'tahunan',
        start_at: toIso(tomorrow, '08:00'),
      },
    },
  ])
})

test('an important date leads to the question about the gift', async () => {
  setTables({
    profiles,
    reminders: [
      {
        id: 'birthday',
        title: 'Ulang tahun contoh',
        category: 'tanggal_penting',
        recurrence: 'tahunan',
        start_at: '2026-06-01T01:00:00Z',
        daily_times: null,
        is_urgent: false,
      },
    ],
  })
  const { user } = renderApp('/calendar/dates')
  await user.click(await screen.findByRole('button', { name: /Ulang tahun contoh/ }))
  await user.click(await screen.findByRole('link', { name: 'Cek uang buat kado' }))
  expect(await screen.findByLabelText('Mau beli apa?')).toHaveValue(
    'Kado: Ulang tahun contoh',
  )
  expect(screen.getByLabelText('Kategori')).toHaveValue('Kado')
})
