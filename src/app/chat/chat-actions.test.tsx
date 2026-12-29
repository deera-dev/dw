import { screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { samplePlan, samplePocket } from '@/features/finance/plan/sample-plan'
import { recordedCalls, recordedWrites, setTables } from '@/test/fake-supabase'
import { invoke, toCall, toReply } from '@/test/stand-in-claude'
import { answer, ask, startChat, tables, today } from './test-support/chat'

beforeEach(startChat)

test('money from the box on the home page only asks what is missing', async () => {
  const lunch = { id: 'lunch', category: 'Makan', type: 'pengeluaran', amount: 20_000 }
  setTables({
    ...tables,
    transactions: [{ ...lunch, account_id: 'bank', transaction_date: '2026-01-02' }],
  })
  const quote = 'nonton sama Wulan habis 150 ribu'
  invoke.mockResolvedValue(
    toReply(
      answer({
        who: 'joji',
        say: [],
        items: [
          {
            kind: 'money',
            quote,
            direction: 'out',
            amount: 150_000,
            label: 'nonton sama Wulan',
            account: null,
            date: today,
          },
        ],
      }),
    ),
  )
  const user = await ask(`${quote} tadi seru banget`, '/')
  await screen.findByText('Ada yang belum jelas. Pencet yang bener, ya.')
  expect(screen.getByText('-Rp150.000')).toBeVisible()
  const recorded = () => recordedCalls.filter(({ name }) => name === 'record_money_entry')
  expect(recorded()).toHaveLength(0)
  await user.click(screen.getByRole('button', { name: 'Makan' }))
  expect(await screen.findByText('Tersimpan')).toBeVisible()
  expect(recorded()[0]?.args).toMatchObject({
    p_entry: { account_id: 'bank', amount: 150_000, category: 'Makan' },
  })
})

test('a clear note is kept without asking Claude and can be taken back', async () => {
  const user = await ask('minum 2 gelas')
  expect(await screen.findByText('2 gelas')).toBeVisible()
  expect(invoke).not.toHaveBeenCalled()
  setTables(tables)
  await user.click(screen.getByRole('button', { name: 'Batalkan' }))
  await waitFor(() =>
    expect(recordedWrites[0]).toMatchObject({ table: 'water_logs', action: 'delete' }),
  )
  expect(await screen.findByText('Nggak disimpan')).toBeVisible()
})

test('a purchase is judged by the plan, not by Claude', async () => {
  setTables({
    ...tables,
    purchase_advice: { verdict: 'unknown', reason: 'plan', price: 480_000 },
    transactions: [
      {
        id: 'before',
        account_id: 'bank',
        amount: 300_000,
        category: 'Sepatu',
        description: null,
        type: 'pengeluaran',
        recorded_by: 'first',
        transaction_date: today,
        created_at: `${today}T08:00:00+07:00`,
      },
    ],
  })
  invoke.mockResolvedValue(toCall('purchase_advice', { name: 'Sepatu', price: 480_000 }))
  await ask('kalau aku ambil sepatu yang 480 ribu itu gimana')
  expect(await screen.findByText('Belum bisa jawab.')).toBeVisible()
  expect(invoke).toHaveBeenCalledTimes(1)
  expect(screen.getByRole('link', { name: 'Buka pilihannya' })).toHaveAttribute(
    'href',
    expect.stringContaining('/money/ask?'),
  )
})

test('planned money is moved only after a press and can be moved back', async () => {
  const from = samplePocket('Jajan', { allocated: 250_000 })
  const to = samplePocket('Makan', { allocated: 40_000 })
  setTables({ ...tables, money_plan: samplePlan({ pockets: [from, to] }) })
  invoke.mockResolvedValue(
    toReply(
      answer({
        who: 'joji',
        say: ['Jadinya begini.'],
        move: { from: from.name, to: to.name, amount: 100_000 },
      }),
    ),
  )
  const user = await ask(`pindahin 100 ribu dari ${from.name} ke ${to.name}`)
  await screen.findByText('Jadinya begini.')
  expect(screen.getByText('Rp250.000 jadi Rp150.000')).toBeVisible()
  const moves = () => recordedCalls.filter(({ name }) => name === 'move_between_pockets')
  expect(moves()).toHaveLength(0)
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await screen.findByText('Tersimpan')
  expect(moves()[0]?.args).toMatchObject({
    p_from: from.id,
    p_to: to.id,
    p_amount: 100_000,
  })
  await user.click(screen.getByRole('button', { name: 'Batalkan' }))
  await waitFor(() => expect(moves()).toHaveLength(2))
  expect(moves()[1]?.args).toMatchObject({ p_from: to.id, p_to: from.id })
})
