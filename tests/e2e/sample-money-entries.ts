import { dateKey, now } from './sample-time'

export const accounts = [
  { id: 'bank', name: 'Rekening contoh', type: 'bank', initial_balance: 5_000_000 },
  { id: 'cash', name: 'Dompet', type: 'cash', initial_balance: 300_000 },
  {
    id: 'mail',
    name: 'Bank Lain',
    type: 'bank',
    initial_balance: 0,
    is_balance_known: false,
  },
]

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
  entry('friend', { merchant: 'Wulan Contoh Nama Panjang', reason: 'possible_transfer' }),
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

export const mailOrigins = [
  {
    id: 'first-mail',
    bank: 'Bank Contoh',
    mailbox: 'a',
    account_id: 'bank',
    last_mail_at: now.toISOString(),
    unread_count: 0,
  },
  {
    id: 'second-mail',
    bank: 'Bank Lain',
    mailbox: 'b',
    account_id: null,
    last_mail_at: now.toISOString(),
    unread_count: 2,
  },
]

export const transferRules = [
  {
    id: 'wallet-rule',
    match_key: 'isi saldo dompet',
    direction: 'out',
    account_id: 'cash',
  },
]

export const categoryRules = [
  { id: 'shop-rule', match_key: 'pasar segar', direction: 'out', category: 'Belanja' },
]
