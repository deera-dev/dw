import { formatMonth, formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { Option } from '@/shared/ui/list-tools'
import type { Account } from './account-balance'
import { dayOf, type MoneyRecord } from './transaction-list'

export const TRANSACTIONS_LIST = 'transactions'

const { list, money } = messages
const TRANSFER = 'transfer'
const BY_AMOUNT = ['largest', 'smallest']

const KINDS: Option[] = [
  { value: 'pengeluaran', label: money.expense },
  { value: 'pemasukan', label: money.income },
  { value: TRANSFER, label: money.transfer },
]

function byAge(a: MoneyRecord, b: MoneyRecord): number {
  return dayOf(a).localeCompare(dayOf(b)) || a.created_at.localeCompare(b.created_at)
}

const SORTS = [
  {
    value: 'newest',
    label: list.newest,
    compare: (a: MoneyRecord, b: MoneyRecord) => byAge(b, a),
  },
  { value: 'oldest', label: list.oldest, compare: byAge },
  {
    value: 'largest',
    label: list.largest,
    compare: (a: MoneyRecord, b: MoneyRecord) => b.amount - a.amount || byAge(b, a),
  },
  {
    value: 'smallest',
    label: list.smallest,
    compare: (a: MoneyRecord, b: MoneyRecord) => a.amount - b.amount || byAge(b, a),
  },
]

export const isSortedByAmount = (sort: string | null) => BY_AMOUNT.includes(sort ?? '')

function kindOf(record: MoneyRecord): string {
  return 'transfer_date' in record ? TRANSFER : record.type
}

function categoryOf(record: MoneyRecord): string | null {
  return 'transfer_date' in record ? null : record.category.trim()
}

function accountsOf(record: MoneyRecord): (string | null)[] {
  return 'transfer_date' in record
    ? [record.from_account_id, record.to_account_id]
    : [record.account_id]
}

function countedValues(values: (string | null)[]): string[] {
  const counts = new Map<string, number>()
  for (const value of values) {
    if (value) counts.set(value, (counts.get(value) ?? 0) + 1)
  }
  return [...counts].sort(([, a], [, b]) => b - a).map(([value]) => value)
}

export function recordSearch(records: MoneyRecord[], accounts: Account[]) {
  const names = new Map(accounts.map(({ id, name }) => [id, name]))
  const months = countedValues(records.map((record) => dayOf(record).slice(0, 7)))
  const categories = countedValues(records.map(categoryOf))

  return {
    id: TRANSACTIONS_LIST,
    label: money.search,
    sorts: SORTS,
    textOf: (record: MoneyRecord) =>
      [
        categoryOf(record) ?? money.transfer,
        record.description,
        ...accountsOf(record).map((id) => names.get(id ?? '')),
        formatNumber(record.amount),
        record.amount,
      ].join(' '),
    filters: [
      {
        id: 'kind',
        label: money.kind,
        options: KINDS,
        test: (record: MoneyRecord, kind: string) => kindOf(record) === kind,
      },
      {
        id: 'month',
        label: list.month,
        options: months
          .toSorted()
          .toReversed()
          .map((month) => ({ value: month, label: formatMonth(`${month}-01`) })),
        test: (record: MoneyRecord, month: string) => dayOf(record).startsWith(month),
      },
      {
        id: 'account',
        label: money.account,
        options: accounts.map(({ id, name }) => ({ value: id, label: name })),
        test: (record: MoneyRecord, account: string) =>
          accountsOf(record).includes(account),
      },
      {
        id: 'category',
        label: money.category,
        options: categories.map((category) => ({ value: category, label: category })),
        test: (record: MoneyRecord, category: string) => categoryOf(record) === category,
      },
    ],
  }
}
