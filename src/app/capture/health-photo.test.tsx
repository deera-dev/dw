import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { toLogId } from '@/features/capture/check-display'
import type { DisplayAnswer } from '@/features/capture/display-answer'
import { closeTable, recordedWrites, setTables } from '@/test/fake-supabase'
import {
  invoke,
  send,
  sendFiles,
  showDisplay,
  startReceipts,
  tables,
} from './test-support/receipts'

vi.mock('@/features/capture/shrink-picture', () => ({ shrinkPicture: vi.fn() }))

beforeEach(startReceipts)

const pressure: DisplayAnswer = {
  kind: 'pressure',
  systolic: 118,
  diastolic: 76,
  pulse: 70,
  isPulseShown: true,
  isClear: true,
}

const inserted = (name: string) =>
  recordedWrites.flatMap(({ table, action, value }) =>
    table === name && action === 'insert' ? [value] : [],
  )

test('a sharp reading is saved for the person who took the picture', async () => {
  showDisplay(pressure)
  await send('monitor')
  expect(await screen.findByText(/^Tersimpan: Tensi, 118\/76/)).toBeVisible()
  expect(screen.getByText(/^Hari ini, .*Denny, nadi 70$/)).toBeVisible()
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(inserted('blood_pressure_logs')).toEqual([
    {
      id: toLogId('monitor'),
      created_by: 'first',
      recorded_at: expect.any(String),
      systolic: 118,
      diastolic: 76,
      pulse: 70,
    },
  ])
})

test('a figure that is not sharp is never filled in and waits for the person', async () => {
  showDisplay({ ...pressure, systolic: null })
  const user = await send('monitor')
  const sheet = await screen.findByRole('dialog', { name: 'Tinggal ini' })
  expect(within(sheet).getByText('Angkanya kurang jelas. Berapa?')).toBeVisible()
  expect(inserted('blood_pressure_logs')).toEqual([])
  await user.click(within(sheet).getByRole('button', { name: 'Ketik angkanya' }))
  const upper = within(sheet).getByLabelText('Atas (sistol)')
  expect(upper).toHaveValue('')
  await user.type(upper, '121')
  await user.click(within(sheet).getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(inserted('blood_pressure_logs')).toHaveLength(1))
  expect(inserted('blood_pressure_logs')[0]).toMatchObject({ systolic: 121, pulse: 70 })
})

test('a doubtful reading that is possible is confirmed with one tap', async () => {
  showDisplay({ kind: 'weight', kilograms: 72.4, isClear: false })
  const user = await send('scale')
  expect(await screen.findByText('Angkanya benar segini?')).toBeVisible()
  await user.click(screen.getByRole('button', { name: '72,4 kg' }))
  await waitFor(() => expect(inserted('weight_logs')).toHaveLength(1))
})

test('the partner gets it with one tap, as a note while their log is closed', async () => {
  showDisplay(pressure)
  const user = await send('monitor')
  const button = await screen.findByRole('button', { name: 'Punya Wulan' })
  closeTable('blood_pressure_logs')
  await user.click(button)
  expect(await screen.findByText(/ditaruh di Catatan\. Wulan tinggal/)).toBeVisible()
  expect(recordedWrites).toContainEqual(
    expect.objectContaining({ table: 'blood_pressure_logs', action: 'delete' }),
  )
  expect(inserted('notes')).toEqual([
    { id: toLogId('monitor'), created_by: 'first', body: 'tensi 118/76 nadi 70' },
  ])
})

test('a weight like the partner asks whose it is', async () => {
  setTables({
    ...tables,
    weight_logs: [
      {
        id: 'a',
        created_by: 'first',
        weight_kg: 72,
        recorded_at: '2026-12-20T00:00:00Z',
      },
      {
        id: 'b',
        created_by: 'second',
        weight_kg: 55,
        recorded_at: '2026-12-20T00:00:00Z',
      },
    ],
  })
  showDisplay({ kind: 'weight', kilograms: 55.4, isClear: true })
  const user = await send('scale')
  expect(await screen.findByText('Ini punya siapa?')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Wulan' }))
  await waitFor(() => expect(inserted('weight_logs')).toHaveLength(1))
  expect(inserted('weight_logs')[0]).toMatchObject({ created_by: 'second' })
})

test('an old picture asks when it was taken', async () => {
  showDisplay(pressure)
  const taken = new Date('2026-12-01T07:30:00+07:00')
  const file = new File(['old'], 'old', {
    type: 'image/png',
    lastModified: taken.getTime(),
  })
  const user = await sendFiles([file])
  expect(await screen.findByText('Kapan diukurnya?')).toBeVisible()
  const [first] = within(
    screen.getByRole('group', { name: 'Kapan diukurnya?' }),
  ).getAllByRole('button')
  if (first) await user.click(first)
  await waitFor(() => expect(inserted('blood_pressure_logs')).toHaveLength(1))
  expect(inserted('blood_pressure_logs')[0]).toMatchObject({
    recorded_at: taken.toISOString(),
  })
})

test('the same picture is not sent or saved twice', async () => {
  setTables({ ...tables, blood_pressure_logs: [{ id: toLogId('monitor') }] })
  showDisplay(pressure)
  await send('monitor')
  expect(await screen.findByText('1 catatan di foto ini sudah ada.')).toBeVisible()
  expect(invoke).not.toHaveBeenCalled()
})
