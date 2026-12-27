import { screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import {
  recordedCalls,
  recordedWrites,
  setSignedIn,
  setTables,
} from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'
import { samplePlan } from '../plan/sample-plan'
import { sampleAdvice } from './sample-advice'

const ASK = '/money/ask?name=Sepatu&price=480000&category=Jajan'

function show(path: string, tables: Record<string, unknown> = {}) {
  setTables({
    profiles,
    transactions: [
      {
        id: 'old',
        account_id: 'bank',
        amount: 20_000,
        category: 'Jajan',
        description: 'Kopi',
        type: 'pengeluaran',
        recorded_by: 'first',
        transaction_date: '2026-12-10',
        created_at: '2026-12-10T08:00:00+07:00',
      },
    ],
    accounts: [{ id: 'bank', name: 'Rekening', type: 'bank', initial_balance: 0 }],
    money_plan: samplePlan(),
    money_todo: [],
    purchase_advice: sampleAdvice(),
    record_purchase: { id: 'x', status: 'recorded' },
    ...tables,
  })
  return renderApp(path)
}

const callsTo = (name: string) =>
  recordedCalls.filter((call) => call.name === name).map(({ args }) => args)

beforeEach(() => setSignedIn(true))

test('asks with the usual category filled in and shows the answer', async () => {
  const { user } = show('/money/ask')
  await user.type(await screen.findByLabelText('Mau beli apa?'), 'Kopi')
  await user.type(screen.getByLabelText('Harganya'), '480000')
  await waitFor(() => expect(screen.getByLabelText('Kategori')).toHaveValue('Jajan'))
  await user.click(screen.getByRole('button', { name: 'Tanya' }))
  expect(await screen.findByText('Tunggu 1 Februari')).toBeVisible()
  expect(callsTo('purchase_advice').at(-1)).toMatchObject({
    p_price: 480_000,
    p_category: 'Jajan',
  })
})

test('a wish typed in the note box goes straight to the answer', async () => {
  const { user } = show('/')
  await user.type(
    await screen.findByLabelText('Tanya atau catat'),
    'mau beli kopi 480 ribu{Enter}',
  )
  expect(await screen.findByRole('heading', { name: 'Kopi' })).toBeVisible()
  expect(await screen.findByText('Tunggu 1 Februari')).toBeVisible()
  expect(recordedWrites).toEqual([])
})

describe('a wait', () => {
  test('puts a reminder on the day', async () => {
    const { user } = show(ASK)
    await user.click(await screen.findByRole('button', { name: 'Ingatkan 1 Februari' }))
    expect(await screen.findByText('Diingatkan 1 Februari')).toBeVisible()
    expect(callsTo('wait_for_purchase')).toEqual([
      {
        p_name: 'Sepatu',
        p_price: 480_000,
        p_category: 'Jajan',
        p_ready_on: '2027-02-01',
        p_reminder_title: 'Sepatu sudah boleh dibeli',
      },
    ])
  })

  test('can still be bought after choosing what covers it, and undone', async () => {
    const { user } = show(ASK)
    await user.click(await screen.findByRole('button', { name: 'Tetap beli' }))
    await user.click(await screen.findByRole('button', { name: 'Simpan' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Pilih mau diambil dari mana.',
    )
    await user.click(
      screen.getByRole('radio', { name: 'Liburan, mundur dari 1 April ke 1 Mei' }),
    )
    await user.click(screen.getByRole('button', { name: 'Simpan' }))
    await user.click(await screen.findByRole('button', { name: 'Batalkan' }))
    expect(await screen.findByText('Dibatalkan')).toBeVisible()
    const [bought] = callsTo('record_purchase') as {
      p_purchase: Record<string, unknown>
    }[]
    expect(bought?.p_purchase).toMatchObject({
      name: 'Sepatu',
      price: 480_000,
      category: 'Jajan',
      account_id: 'bank',
      cover: 'trip',
    })
    expect(callsTo('undo_purchase')).toEqual([{ p_id: bought?.p_purchase.id }])
  })
})

test('a no can become a target', async () => {
  const { user } = show(ASK, {
    purchase_advice: sampleAdvice({
      verdict: 'no',
      readyOn: null,
      savedOn: '2027-07-01',
    }),
  })
  await user.click(await screen.findByRole('button', { name: 'Jadikan target' }))
  expect(await screen.findByText('Tersimpan')).toBeVisible()
  expect(callsTo('save_pocket')).toMatchObject([
    { p_name: 'Sepatu', p_kind: 'goal', p_target_amount: 480_000 },
  ])
})

test('above the limit the other one is asked first', async () => {
  const { user } = show(ASK, {
    purchase_advice: sampleAdvice({ verdict: 'yes', needsAgreement: true }),
  })
  await user.click(await screen.findByRole('button', { name: 'Minta persetujuan Wulan' }))
  expect(await screen.findByText('Menunggu Wulan setuju')).toBeVisible()
  expect(recordedWrites).toEqual([
    {
      table: 'purchases',
      action: 'insert',
      value: { name: 'Sepatu', price: 480_000, category: 'Jajan', status: 'asking' },
    },
  ])
})

test('without a plan it leads to the plan', async () => {
  show(ASK, { purchase_advice: { verdict: 'unknown', reason: 'plan', price: 480_000 } })
  expect(await screen.findByText('Belum bisa jawab')).toBeVisible()
  expect(screen.getByRole('link', { name: 'Buka Rencana' })).toBeVisible()
})
