import { expect, test } from 'vitest'
import {
  type Account,
  computeAccountBalance,
  computeCurrentMonthCashFlow,
  computeTotalWealth,
  type Transaction,
  type Transfer,
} from './account-balance'

function account(id: string, initialBalance: number): Account {
  return {
    id,
    initial_balance: initialBalance,
    is_balance_known: true,
    name: id,
    type: 'bank',
    owner_id: null,
    created_by: 'person',
    created_at: '2026-01-01T00:00:00+07:00',
  }
}

function transaction(patch: Partial<Transaction>): Transaction {
  return {
    id: 'transaction',
    account_id: 'savings',
    amount: 0,
    category: 'Lainnya',
    description: null,
    type: 'pengeluaran',
    recorded_by: 'person',
    transaction_date: '2026-03-10',
    created_at: '2026-03-10T00:00:00+07:00',
    ...patch,
  }
}

const transactions = [
  transaction({ type: 'pemasukan', amount: 500_000 }),
  transaction({ type: 'pengeluaran', amount: 200_000 }),
  transaction({ type: 'pengeluaran', amount: 50_000, account_id: 'cash' }),
  transaction({ type: 'pengeluaran', amount: 25_000, account_id: null }),
  transaction({ type: 'pemasukan', amount: 1_000, transaction_date: '2026-02-28' }),
]

test('adds income to the opening balance and takes expenses off', () => {
  expect(computeAccountBalance(account('savings', 100_000), transactions)).toBe(401_000)
})

test('adds up every account and leaves out transactions without one', () => {
  expect(
    computeTotalWealth(
      [account('savings', 100_000), account('cash', 60_000)],
      transactions,
    ),
  ).toBe(411_000)
})

test('leaves an account out of the total until its balance is known', () => {
  const unknown = { ...account('bank', 0), is_balance_known: false }
  const moved = {
    id: 'moved',
    from_account_id: 'bank',
    to_account_id: 'cash',
    amount: 40_000,
    description: null,
    fee_transaction_id: null,
    transfer_date: '2026-03-10',
    recorded_by: 'person',
    created_at: '2026-03-10T00:00:00+07:00',
  }
  expect(
    computeTotalWealth([account('cash', 60_000), unknown], transactions, [moved]),
  ).toBe(50_000)
  expect(computeTotalWealth([unknown], transactions)).toBeNull()
  expect(computeTotalWealth([], transactions)).toBe(0)
})

test('counts the cash flow of the current month only', () => {
  expect(
    computeCurrentMonthCashFlow(transactions, new Date('2026-03-31T23:00:00+07:00')),
  ).toEqual({ income: 500_000, expense: 275_000, net: 225_000 })
})

test('counts a transaction on the first day of the month', () => {
  expect(
    computeCurrentMonthCashFlow(
      [transaction({ amount: 10_000, transaction_date: '2026-03-01' })],
      new Date('2026-03-01T01:00:00+07:00'),
    ).expense,
  ).toBe(10_000)
})

test('a transfer moves money between two accounts and leaves the total alone', () => {
  const transfer: Transfer = {
    id: 'transfer',
    from_account_id: 'savings',
    to_account_id: 'cash',
    amount: 40_000,
    description: null,
    fee_transaction_id: null,
    transfer_date: '2026-03-10',
    recorded_by: 'person',
    created_at: '2026-03-10T00:00:00+07:00',
  }
  const balances = [account('savings', 100_000), account('cash', 0)].map((own) =>
    computeAccountBalance(own, [], [transfer]),
  )
  expect(balances).toEqual([60_000, 40_000])
})
