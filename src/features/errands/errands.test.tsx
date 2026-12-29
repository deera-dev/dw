import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { addDays, toDateKey } from '@/shared/local-date'
import { recordedWrites, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'
import type { Errand } from './api'

const today = toDateKey(new Date())

function errand(title: string, patch: Partial<Errand> = {}): Errand {
  return {
    id: title,
    title,
    assigned_to: 'first',
    created_at: `${today}T08:00:00+07:00`,
    created_by: 'second',
    done_at: null,
    done_by: null,
    due_on: null,
    due_time: null,
    ...patch,
  }
}

const errands = [
  errand('Beli galon', { due_on: today, due_time: '17:00:00' }),
  errand('Urus pajak', { due_on: addDays(today, -2), created_by: 'first' }),
  errand('Kirim paket', { due_on: addDays(today, 3) }),
  errand('Setrika', { assigned_to: 'second', created_by: 'first' }),
  errand('Ganti lampu', { assigned_to: null }),
  errand('Cuci motor', { done_at: `${today}T01:00:00+07:00`, done_by: 'first' }),
]

beforeEach(() => {
  setTables({ profiles, errands })
  setSignedIn(true)
})

test('the page groups what is open by who has to do it', async () => {
  renderApp('/errands')
  const mine = await screen.findByRole('region', { name: 'Buat Denny' })
  expect(within(mine).getAllByRole('checkbox')).toHaveLength(3)
  expect(within(mine).getByText('Hari ini, jam 17.00, dari Wulan')).toBeVisible()
  expect(within(mine).getByText(/^Kelewat, /)).toBeVisible()
  const theirs = screen.getByRole('region', { name: 'Buat Wulan' })
  expect(within(theirs).getByRole('checkbox')).not.toBeChecked()
  expect(screen.getByRole('region', { name: 'Siapa aja' })).toBeVisible()
  expect(screen.getByRole('checkbox', { name: /Cuci motor/ })).toBeChecked()
})

test('the home page shows what is for now and one press finishes it', async () => {
  const { user } = renderApp('/')
  const now = await screen.findByRole('region', { name: 'Tugas kamu' })
  expect(within(now).queryByText('Kirim paket')).toBeNull()
  expect(within(now).queryByText('Setrika')).toBeNull()
  await user.click(within(now).getByLabelText(/Beli galon/))
  await waitFor(() =>
    expect(recordedWrites[0]).toMatchObject({
      table: 'errands',
      action: 'update',
      value: { done_by: 'first', done_at: expect.any(String) },
    }),
  )
})

test('a new errand is for the other one unless said otherwise', async () => {
  const { user } = renderApp('/errands')
  await user.click(await screen.findByRole('button', { name: 'Tambah tugas' }))
  await user.type(screen.getByLabelText('Harus ngapain?'), 'Beli gas')
  expect(screen.getByLabelText('Wulan')).toBeChecked()
  await user.click(screen.getByLabelText('Besok'))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(recordedWrites[0]).toEqual({
      table: 'errands',
      action: 'insert',
      value: {
        title: 'Beli gas',
        assigned_to: 'second',
        due_on: addDays(today, 1),
        due_time: null,
        created_by: 'first',
      },
    }),
  )
})
