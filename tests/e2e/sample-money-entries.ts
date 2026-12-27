import { dateKey, now } from './sample-time'

const entry = (id: string, patch: Record<string, unknown>) => ({
  id,
  source: 'email',
  person_id: 'second',
  direction: 'out',
  amount: 47_500,
  merchant: null,
  note: null,
  category: null,
  account_id: 'bank',
  occurred_at: now.toISOString(),
  status: 'needs_review',
  reason: 'category',
  matched_transaction_id: null,
  ...patch,
})

export const moneyEntries = [
  entry('shop', { merchant: 'Toko Sinar' }),
  entry('fuel', {
    person_id: 'first',
    amount: 50_000,
    reason: 'possible_double',
    account_id: 'cash',
    matched_transaction_id: 't2',
  }),
]

export const accountTransfers = [
  {
    id: 'top-up',
    from_account_id: 'bank',
    to_account_id: 'cash',
    amount: 200_000,
    description: null,
    transfer_date: dateKey(0),
    recorded_by: 'first',
    created_at: now.toISOString(),
  },
]
