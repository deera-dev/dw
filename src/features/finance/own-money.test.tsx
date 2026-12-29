import { screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import {
  recordedCalls,
  refuseNextCall,
  setSignedIn,
  setTables,
} from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'

const account = { type: 'bank', initial_balance: 0, is_balance_known: true }

const waiting = {
  id: 'waiting',
  source: 'email',
  direction: 'out',
  amount: 90_000,
  merchant: 'ORANG CONTOH',
  note: null,
  category: null,
  account_id: 'bank',
  origin_id: null,
  occurred_at: '2026-12-10T10:00:00+07:00',
  status: 'needs_review',
  reason: 'possible_transfer',
  matched_transaction_id: null,
}

const spent = {
  id: 'spent',
  account_id: 'bank',
  amount: 15_000,
  category: 'Lainnya',
  description: 'NAMA PANGGILAN',
  type: 'pengeluaran',
  recorded_by: 'first',
  transaction_date: '2026-12-10',
  created_at: '2026-12-10T08:00:00+07:00',
}

const recorded = {
  transaction_id: 'spent',
  transfer_id: null,
  origin_id: null,
  is_category_guessed: true,
  is_other_account_guessed: false,
  direction: 'out',
  status: 'recorded',
}

function show(path: string, patch: Record<string, unknown> = {}) {
  setTables({
    profiles,
    accounts: [
      { ...account, id: 'bank', name: 'Bank Contoh' },
      { ...account, id: 'other', name: 'Bank Lain' },
    ],
    transactions: [spent],
    money_entries: [waiting],
    review_money_entry: { status: 'transfer' },
    mark_own_money: null,
    ...patch,
  })
  return renderApp(path)
}

const callsOf = (wanted: string) =>
  recordedCalls.filter(({ name }) => name === wanted).map(({ args }) => args)

beforeEach(() => setSignedIn(true))

test.each([
  ['Uang kita sendiri', 'same'],
  ['Orang lain', 'separate'],
])('a name that may be theirs is answered with one tap: %s', async (label, action) => {
  const { user } = show('/money/review')
  expect(await screen.findByText('ORANG CONTOH, ini kalian sendiri?')).toBeVisible()
  expect(screen.getByText(/^Belum dihitung sampai dijawab/)).toBeVisible()
  await user.click(screen.getByRole('button', { name: label }))
  await waitFor(() =>
    expect(callsOf('review_money_entry')).toEqual([
      { p_entry_id: 'waiting', p_action: action },
    ]),
  )
})

test('a failed answer is said', async () => {
  const { user } = show('/money/review')
  refuseNextCall('review_money_entry')
  await user.click(await screen.findByRole('button', { name: 'Orang lain' }))
  expect(await screen.findByText(/^Belum tersimpan/)).toBeVisible()
})

test('spending that was their own money is corrected with one tap', async () => {
  const { user } = show('/money', { money_entries: [recorded] })
  await user.click(await screen.findByRole('button', { name: /^Lainnya .*Otomatis/ }))
  await user.click(await screen.findByRole('button', { name: 'Ini uang kita sendiri' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(callsOf('mark_own_money')).toEqual([{ p_transaction_id: 'spent' }])
})

test('what they typed themselves has no such button', async () => {
  const { user } = show('/money', { money_entries: [] })
  await user.click(await screen.findByRole('button', { name: /^Lainnya / }))
  await screen.findByRole('dialog')
  expect(screen.queryByRole('button', { name: 'Ini uang kita sendiri' })).toBeNull()
})

test('says when DW chose the other account', async () => {
  const { user } = show('/money', {
    transactions: [],
    account_transfers: [
      {
        id: 'moved',
        from_account_id: 'bank',
        to_account_id: 'other',
        amount: 90_000,
        description: null,
        transfer_date: '2026-12-10',
        recorded_by: 'first',
        created_at: '2026-12-10T08:00:00+07:00',
      },
    ],
    money_entries: [
      {
        ...recorded,
        transaction_id: null,
        transfer_id: 'moved',
        is_category_guessed: false,
        is_other_account_guessed: true,
        status: 'transfer',
      },
    ],
  })
  await user.click(await screen.findByRole('button', { name: /^Dari Bank Contoh/ }))
  expect(await screen.findByText(/Akun yang satunya dipilih DW/)).toBeVisible()
})
