import { screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { recordedCalls, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'
import type { MoneyPlan } from '../plan'
import { samplePlan, samplePocket } from '../sample-plan'

const settings = { isOn: true, isUndone: false, hasManyQuestions: false, filledAt: null }

const draft = {
  ...settings,
  status: 'ready',
  moneyNow: null,
  months: 3,
  left: 600_000,
  pockets: [
    {
      pocketId: 'Belanja',
      name: 'Belanja',
      kind: 'spending',
      dueDay: null,
      amount: 1_000_000,
      usual: 900_000,
    },
    {
      pocketId: null,
      name: 'Internet',
      kind: 'bill',
      dueDay: 5,
      amount: 375_000,
      usual: 375_000,
    },
  ],
}

const undivided = samplePlan({ isAllocated: false, pockets: [samplePocket('Belanja')] })

function show(plan: MoneyPlan | null, automation: unknown) {
  setTables({ profiles, money_plan: plan, plan_automation: automation })
  return renderApp('/money/plan')
}

const callsOf = (name: string) =>
  recordedCalls.filter((call) => call.name === name).map(({ args }) => args)

beforeEach(() => {
  setSignedIn(true)
  vi.useFakeTimers({ now: new Date('2026-12-10T16:00:00+07:00'), toFake: ['Date'] })
})

afterEach(() => {
  vi.useRealTimers()
})

test('a draft applies by itself, or sooner with one tap', async () => {
  const { user } = show(undivided, draft)
  expect(
    await screen.findByText('Kalau nggak diubah, DW pakai ini sendiri.'),
  ).toBeVisible()
  expect(screen.getByText('Tagihan, sekitar tanggal 5')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Pakai pembagian ini' }))
  await waitFor(() =>
    expect(callsOf('use_money_draft')).toEqual([{ p_today: '2026-12-10' }]),
  )
})

test('what DW divided is marked and taken back with one tap', async () => {
  const { user } = show(samplePlan(), {
    ...settings,
    status: 'divided',
    filledAt: '2026-12-10T05:30:00+07:00',
  })
  expect(await screen.findByText('Uangnya udah dibagi DW')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Balikin' }))
  await waitFor(() => expect(callsOf('undo_money_plan')).toHaveLength(1))
})

test('dividing by itself can be switched off and on', async () => {
  const { user } = show(undivided, { ...draft, isOn: false })
  await user.click(await screen.findByRole('button', { name: 'Bagi otomatis lagi' }))
  await waitFor(() => expect(callsOf('set_plan_filling')).toEqual([{ p_is_on: true }]))
})

test('too little money is said, and DW waits for more', async () => {
  show(null, { ...draft, status: 'short', moneyNow: 100_000, left: -1_275_000 })
  expect(
    await screen.findByText('Uang sekarang Rp100.000, dari saldo akun.'),
  ).toBeVisible()
  expect(screen.getByText('DW bagi sendiri begitu uangnya cukup.')).toBeVisible()
  expect(
    screen.getByText('Kurang Rp1.275.000 dari uang yang ada sekarang.'),
  ).toBeVisible()
})

test.each([
  [
    { status: 'needs_balance', withoutBalance: ['Rekening'] },
    /^Isi dulu saldo Rekening di Akun/,
  ],
  [{ status: 'waiting', readyOn: '2027-02-01' }, /^Mulai .*1 Feb/],
])('says what is missing before the first plan', async (patch, words) => {
  show(null, { ...settings, ...patch })
  expect(await screen.findByText(words)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Pakai pembagian ini' })).toBeNull()
})
