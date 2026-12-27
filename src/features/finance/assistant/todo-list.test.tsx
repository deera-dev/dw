import { screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import {
  recordedCalls,
  recordedWrites,
  setSignedIn,
  setTables,
} from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'
import { samplePlan } from '../plan/sample-plan'

const PURCHASE = '00000000-0000-4000-8000-0000000000c1'

const todos = [
  {
    type: 'bill',
    pocketId: 'internet',
    name: 'Internet',
    amount: 375_000,
    category: 'Internet',
    dueOn: '2026-12-11',
    hasMoney: true,
  },
  {
    type: 'asking',
    purchaseId: PURCHASE,
    name: 'Kursi',
    amount: 1_850_000,
    category: 'Perabot',
  },
]

function show(tables: Record<string, unknown> = {}) {
  setTables({
    profiles,
    transactions: [],
    accounts: [{ id: 'bank', name: 'Rekening', type: 'bank', initial_balance: 0 }],
    money_plan: samplePlan(),
    money_todo: todos,
    record_purchase: { id: 'x', status: 'recorded' },
    assistant_settings: { agreement_above: 500_000, exempt_categories: ['Belanja'] },
    ...tables,
  })
  return renderApp('/money/plan')
}

const callsTo = (name: string) =>
  recordedCalls.filter((call) => call.name === name).map(({ args }) => args)

beforeEach(() => {
  setSignedIn(true)
  vi.useFakeTimers({ now: new Date('2026-12-10T10:00:00+07:00'), toFake: ['Date'] })
})

afterEach(() => {
  vi.useRealTimers()
})

test('a bill can be recorded as paid, with another amount', async () => {
  const { user } = show()
  expect(await screen.findByText('Bayar Internet, 375.000')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Sudah dibayar' }))
  const amount = await screen.findByLabelText('Jumlah')
  await user.clear(amount)
  await user.type(amount, '380000')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(callsTo('record_purchase')).toMatchObject([
      { p_purchase: { name: 'Internet', price: 380_000, category: 'Internet' } },
    ]),
  )
})

test('a request can be agreed to', async () => {
  const { user } = show()
  await user.click(await screen.findByRole('button', { name: 'Setuju' }))
  await waitFor(() =>
    expect(callsTo('answer_purchase')).toEqual([{ p_id: PURCHASE, p_agreed: true }]),
  )
})

test('something waited for can be dropped after a question', async () => {
  const { user } = show({
    purchases: [
      {
        id: PURCHASE,
        name: 'Sepatu',
        price: 480_000,
        category: 'Jajan',
        status: 'waiting',
        ready_on: '2027-01-01',
      },
    ],
  })
  await user.click(
    await screen.findByRole('button', { name: /^Sepatu Tunggu 1 Januari/ }),
  )
  await user.click(await screen.findByRole('button', { name: 'Hapus' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Batal beli Sepatu?')
  await user.click(screen.getByRole('button', { name: 'Hapus' }))
  await waitFor(() => expect(callsTo('drop_purchase')).toEqual([{ p_id: PURCHASE }]))
})

test('the limit can be changed or left out', async () => {
  const { user } = show()
  await user.click(
    await screen.findByRole('button', { name: 'Batas setuju berdua Rp500.000' }),
  )
  await user.clear(await screen.findByLabelText(/^Di atas berapa/))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(recordedWrites).toEqual([
      {
        table: 'assistant_settings',
        action: 'update',
        value: { agreement_above: null, exempt_categories: ['Belanja'] },
      },
    ]),
  )
})

test('dividing the money opens the division right away', async () => {
  const { user } = show({ money_todo: [{ type: 'divide', amount: 2_000_000 }] })
  await user.click(await screen.findByRole('link', { name: /Bagi uang bulan ini/ }))
  expect(await screen.findByRole('dialog', { name: /Bagi uang/ })).toBeVisible()
})

test('says so when what has to be done cannot be loaded', async () => {
  show({ money_todo: 'broken' })
  expect(await screen.findByRole('alert')).toHaveTextContent('Belum bisa dimuat.')
})
