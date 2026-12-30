import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { monthsLater } from '@/shared/household-fact'
import { addDays, toDateKey } from '@/shared/local-date'
import { recordedWrites, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'
import type { Fact } from './api'

const today = toDateKey(new Date())

const fact = (title: string, patch: Partial<Fact>): Fact => ({
  id: title,
  title,
  kind: 'service',
  detail: null,
  due_on: null,
  last_done_on: null,
  repeat_months: null,
  remind_days: 7,
  created_at: `${today}T08:00:00+07:00`,
  created_by: 'first',
  ...patch,
})

const cooler = fact('Servis AC', { due_on: addDays(today, 3), repeat_months: 3 })
const papers = { kind: 'document', due_on: addDays(today, 200) } as const

beforeEach(() => {
  setTables({
    profiles,
    household_facts: [
      cooler,
      fact('STNK motor', papers),
      fact('Ukuran sepatu Wulan', { kind: 'size', detail: '38' }),
    ],
  })
  setSignedIn(true)
})

test('what is close shows at home, is done in one press and can be taken back', async () => {
  const { user } = renderApp('/')
  const now = await screen.findByRole('region', { name: 'Udah waktunya' })
  expect(within(now).queryByText('STNK motor')).toBeNull()
  await user.click(within(now).getByRole('button', { name: 'Udah: Servis AC' }))
  await user.click(
    await within(now).findByRole('button', { name: 'Batalkan: Servis AC' }),
  )
  await waitFor(() => expect(recordedWrites).toHaveLength(2))
  expect(recordedWrites.map(({ value }) => value)).toEqual([
    { last_done_on: today, due_on: monthsLater(today, 3) },
    { last_done_on: null, due_on: cooler.due_on },
  ])
})

test('a known thing only needs its date', async () => {
  const { user } = renderApp('/facts')
  expect(await screen.findByRole('region', { name: 'Ukuran' })).toHaveTextContent('38')
  expect(screen.queryByRole('button', { name: 'Servis AC' })).toBeNull()
  await user.click(screen.getByRole('button', { name: 'SIM' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi dulu tanggalnya.')).toBeVisible()
  await user.type(screen.getByLabelText('Habis tanggal berapa?'), '2030-08-12')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(recordedWrites[0]?.value).toMatchObject({
      title: 'SIM',
      kind: 'document',
      due_on: '2030-08-12',
      repeat_months: 60,
      remind_days: 30,
    }),
  )
})

test('the number of a paper is refused', async () => {
  const { user } = renderApp('/facts')
  await user.click(await screen.findByRole('button', { name: 'Tambah hal penting' }))
  await user.type(screen.getByLabelText('Apa yang perlu diinget?'), 'Paspor A1234567')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText(/Nomornya nggak usah ditulis/)).toBeVisible()
  expect(recordedWrites).toEqual([])
})
