import { useQueryClient } from '@tanstack/react-query'
import type { NoteEntry } from '@/features/capture/entry'
import type { NoteLine } from '@/features/capture/note-line'
import type { Account, Transaction } from '@/features/finance/account-balance'
import { fetchAccounts, fetchAllTransactions } from '@/features/finance/api'
import { usualAccountId } from '@/features/finance/transaction-list'
import { useAccounts, useAllTransactions } from '@/features/finance/use-finance'
import { usualCategory } from '@/features/finance/usual-category'
import { queryKeys } from '@/shared/query-keys'

const LONGEST_WAIT_MS = 4000

export type Books = { accounts: Account[]; transactions: Transaction[] }

const NO_BOOKS: Books = { accounts: [], transactions: [] }

export function orElse<Value>(wanted: Promise<Value>, fallback: Value): Promise<Value> {
  const giveUp = new Promise<Value>((resolve) =>
    setTimeout(() => resolve(fallback), LONGEST_WAIT_MS),
  )
  return Promise.race([wanted.catch(() => fallback), giveUp])
}

function toLine(
  { accounts, transactions }: Books,
  entry: NoteEntry,
  id: string,
): NoteLine {
  const line = { id, entry, toAccountId: null, receipt: null, record: null }
  if (entry.kind !== 'money') return { ...line, accountId: null, category: '' }
  const named = accounts.find(
    ({ name }) => name.toLowerCase() === entry.accountName?.toLowerCase(),
  )
  const accountIds = accounts.map((account) => account.id)
  const type = entry.direction === 'in' ? 'pemasukan' : 'pengeluaran'
  return {
    ...line,
    accountId: entry.accountName
      ? (named?.id ?? null)
      : usualAccountId(transactions, accountIds, undefined),
    category: usualCategory(transactions, type, entry.label) ?? '',
  }
}

export function useNoteLines() {
  const queryClient = useQueryClient()
  const { data: accounts = [] } = useAccounts()
  const { data: transactions = [] } = useAllTransactions()

  async function fetchBooks(): Promise<Books> {
    const [accounts, transactions] = await Promise.all([
      queryClient.ensureQueryData({
        queryKey: queryKeys.accounts,
        queryFn: fetchAccounts,
      }),
      queryClient.ensureQueryData({
        queryKey: queryKeys.allTransactions,
        queryFn: fetchAllTransactions,
      }),
    ])
    return { accounts, transactions }
  }

  const loadBooks = () => orElse(fetchBooks(), NO_BOOKS)

  return { accounts, transactions, loadBooks, toLine }
}
