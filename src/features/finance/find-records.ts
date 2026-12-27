import { formatNumber } from '@/shared/format'
import { dayOf, type MoneyRecord } from './transaction-list'

export const RECORD_KINDS = ['pengeluaran', 'pemasukan', 'transfer'] as const
export const RECORD_SORTS = ['newest', 'oldest', 'largest', 'smallest'] as const

export type RecordKind = (typeof RECORD_KINDS)[number]
export type RecordSort = (typeof RECORD_SORTS)[number]

export type RecordFilters = {
  search: string
  kind: RecordKind | null
  accountId: string | null
  category: string | null
  month: string | null
  sort: RecordSort
}

type AccountName = (accountId: string | null) => string | undefined

export const NO_FILTERS: RecordFilters = {
  search: '',
  kind: null,
  accountId: null,
  category: null,
  month: null,
  sort: 'newest',
}

function detailsOf(record: MoneyRecord, transferName: string) {
  return 'transfer_date' in record
    ? {
        kind: 'transfer' as const,
        title: transferName,
        accounts: [record.from_account_id, record.to_account_id],
      }
    : { kind: record.type, title: record.category, accounts: [record.account_id] }
}

function byAge(a: MoneyRecord, b: MoneyRecord): number {
  return dayOf(a).localeCompare(dayOf(b)) || a.created_at.localeCompare(b.created_at)
}

const ORDER: Record<RecordSort, (a: MoneyRecord, b: MoneyRecord) => number> = {
  newest: (a, b) => byAge(b, a),
  oldest: byAge,
  largest: (a, b) => b.amount - a.amount || byAge(b, a),
  smallest: (a, b) => a.amount - b.amount || byAge(b, a),
}

export function findRecords(
  records: MoneyRecord[],
  filters: RecordFilters,
  accountName: AccountName,
  transferName: string,
): MoneyRecord[] {
  const words = filters.search.toLowerCase().split(/\s+/).filter(Boolean)
  const category = filters.category?.trim().toLowerCase()

  return records
    .filter((record) => {
      const { kind, title, accounts } = detailsOf(record, transferName)
      const text = [
        title,
        record.description,
        ...accounts.map(accountName),
        record.amount,
        formatNumber(record.amount),
      ]
        .join(' ')
        .toLowerCase()
      return (
        (!filters.kind || kind === filters.kind) &&
        (!filters.accountId || accounts.includes(filters.accountId)) &&
        (!category || title.trim().toLowerCase() === category) &&
        (!filters.month || dayOf(record).startsWith(filters.month)) &&
        words.every((word) => text.includes(word))
      )
    })
    .sort(ORDER[filters.sort])
}
