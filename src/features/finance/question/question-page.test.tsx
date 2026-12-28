import { screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { samplePlan, samplePocket } from '@/features/finance/plan/sample-plan'
import { recordedCalls, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

const ENTRY = '11111111-1111-4111-8111-111111111111'
const PURCHASE = '22222222-2222-4222-8222-222222222222'
const BILL = '33333333-3333-4333-8333-333333333333'

const entry = {
  id: ENTRY,
  source: 'email',
  person_id: 'second',
  direction: 'out',
  amount: 47_500,
  merchant: 'Toko Sinar',
  note: null,
  category: null,
  account_id: 'bank',
  occurred_at: '2026-12-10T12:10:00+07:00',
  status: 'needs_review',
  reason: 'category',
  matched_transaction_id: null,
}

const tables = {
  profiles,
  accounts: [{ id: 'bank', name: 'BCA', type: 'bank', owner_id: null }],
  money_entries: [entry],
  money_plan: samplePlan({ pockets: [samplePocket('Belanja', {})] }),
  money_todo: [
    {
      type: 'asking',
      purchaseId: PURCHASE,
      name: 'Kipas',
      amount: 600_000,
      category: 'Rumah',
    },
    {
      type: 'bill',
      pocketId: BILL,
      name: 'Listrik',
      category: 'Listrik',
      amount: 350_000,
      dueOn: '2026-12-10',
      hasMoney: true,
    },
  ],
  record_purchase: { status: 'recorded' },
}

beforeEach(() => {
  setTables(tables)
  setSignedIn(true)
})

const lastCall = (name: string) =>
  recordedCalls.filter((call) => call.name === name).at(-1)

test('one tap says where the money went', async () => {
  const { user } = renderApp(`/money/question?entry=${ENTRY}`)
  expect(
    await screen.findByRole('heading', { name: 'Yang ini masuk ke mana?' }),
  ).toBeVisible()
  await user.click(await screen.findByRole('button', { name: 'Belanja' }))
  await waitFor(() =>
    expect(lastCall('review_money_entry')?.args).toMatchObject({
      p_entry_id: ENTRY,
      p_action: 'save',
      p_category: 'Belanja',
      p_account_id: 'bank',
      p_remember: true,
    }),
  )
})

test('anything else opens the full form', async () => {
  const { user } = renderApp(`/money/question?entry=${ENTRY}`)
  await user.click(await screen.findByRole('button', { name: 'Yang lain' }))
  expect(await screen.findByLabelText('Kategori')).toBeVisible()
})

test('one tap answers whether it may be bought', async () => {
  const { user } = renderApp(`/money/question?purchase=${PURCHASE}`)
  expect(await screen.findByText('Rp600.000')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Setuju' }))
  await waitFor(() =>
    expect(lastCall('answer_purchase')?.args).toEqual({ p_id: PURCHASE, p_agreed: true }),
  )
})

test('one tap records a paid bill', async () => {
  const { user } = renderApp(`/money/question?bill=${BILL}`)
  await user.click(
    await screen.findByRole('button', { name: 'Udah, Rp350.000 dari BCA' }),
  )
  await waitFor(() => expect(lastCall('record_purchase')).toBeDefined())
})

test('says so when it was already answered, and offers the next one', async () => {
  const { user } = renderApp(`/money/question?purchase=${ENTRY}`)
  expect(await screen.findByText(/^Makasih/)).toBeVisible()
  await user.click(await screen.findByRole('link', { name: 'Jawab yang berikutnya' }))
  expect(await screen.findByText('Toko Sinar')).toBeVisible()
})
