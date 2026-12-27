import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { recordedWrites, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

const now = new Date().toISOString()
const reading = (id: string, person: string, systolic: number, diastolic: number) => ({
  id,
  created_by: person,
  systolic,
  diastolic,
  pulse: null,
  recorded_at: now,
})

const [denny, wulan] = profiles
const people = [
  { ...denny, gender: 'pria' },
  { ...wulan, gender: 'wanita' },
]

const tables = {
  profiles: people,
  weight_logs: [
    { id: 'mine', created_by: 'first', weight_kg: 70, recorded_at: now },
    { id: 'theirs', created_by: 'second', weight_kg: 70, recorded_at: now },
  ],
  blood_pressure_logs: [
    reading('bp1', 'first', 118, 76),
    reading('bp2', 'second', 150, 95),
  ],
}

beforeEach(() => {
  setTables(tables)
  setSignedIn(true)
})

test('records weight and height in one go', async () => {
  const { user } = renderApp('/health')
  await user.click(await screen.findByRole('button', { name: 'Catat berat' }))
  await user.type(await screen.findByLabelText('Berat (kg)'), '69,5')
  const height = screen.getByLabelText('Tinggi (cm)')
  await user.clear(height)
  await user.type(height, '171')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(recordedWrites).toEqual([
    { table: 'profiles', action: 'update', value: { height_cm: 171 } },
    {
      table: 'weight_logs',
      action: 'insert',
      value: { created_by: 'first', weight_kg: 69.5 },
    },
  ])
})

test('refuses a blood pressure that cannot be right', async () => {
  const { user } = renderApp('/health')
  await user.click(await screen.findByRole('button', { name: 'Catat tensi' }))
  await user.type(await screen.findByLabelText('Atas (sistol)'), '76')
  await user.type(screen.getByLabelText('Bawah (diastol)'), '118')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Isi angka atas dan bawah')
  expect(recordedWrites).toEqual([])
})

test('gives both of them a weight goal when nobody is pregnant', async () => {
  renderApp('/health')
  expect(await screen.findAllByText(/^Turun .* kg lagi/)).toHaveLength(2)
  expect(screen.queryByText(/Lagi hamil/)).toBeNull()
})

test('leaves weight goals and exercise to the doctor during a pregnancy', async () => {
  setTables({
    ...tables,
    pregnancy_profile: [{ id: 'one', is_enabled: true, tracking_mode: 'hamil' }],
  })
  const { user } = renderApp('/health')
  expect(await screen.findByText(/Selama hamil, soal berat/)).toBeVisible()
  expect(screen.getAllByText(/^Turun .* kg lagi/)).toHaveLength(1)
  expect(await screen.findByText(/Lagi hamil, tensi segini/)).toBeVisible()
  await user.click(screen.getByRole('link', { name: 'Olahraga' }))
  await user.click(await screen.findByRole('radio', { name: 'Wulan' }))
  expect(await screen.findByText(/Selama hamil, tanya dokter/)).toBeVisible()
  expect(screen.queryByRole('checkbox')).toBeNull()
})

test('ticks an exercise of the day, only for the person who is signed in', async () => {
  const { user } = renderApp('/health/exercise')
  await user.click(await screen.findByRole('checkbox', { name: /^Pemanasan/ }))
  await waitFor(() =>
    expect(recordedWrites).toMatchObject([
      { table: 'exercise_logs', action: 'insert', value: { created_by: 'first' } },
    ]),
  )
  await user.click(screen.getByRole('radio', { name: 'Wulan' }))
  await waitFor(() =>
    expect(screen.getByRole('checkbox', { name: /^Pemanasan/ })).toBeDisabled(),
  )
})

test('removes a glass that was added by mistake', async () => {
  setTables({
    ...tables,
    water_logs: [
      { id: 'glass', created_by: 'first', amount_glasses: 1, recorded_at: now },
    ],
  })
  const { user } = renderApp('/health')
  const [showWater] = await screen.findAllByRole('button', { name: 'Lihat catatan' })
  if (!showWater) throw new Error('no water section')
  await user.click(showWater)
  await user.click(await screen.findByRole('button', { name: /^1 gelas/ }))
  const dialog = await screen.findByRole('dialog', { name: 'Hapus catatan?' })
  await user.click(within(dialog).getByRole('button', { name: 'Hapus' }))
  await waitFor(() =>
    expect(recordedWrites).toMatchObject([{ table: 'water_logs', action: 'delete' }]),
  )
})
