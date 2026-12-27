import { useQueryClient } from '@tanstack/react-query'
import type { NoteEntry } from '@/features/capture/entry'
import type { NoteLine } from '@/features/capture/note-line'
import type { Account, Transaction } from '@/features/finance/account-balance'
import { fetchAccounts, fetchAllTransactions } from '@/features/finance/api'
import { usualAccountId } from '@/features/finance/transaction-list'
import { useAccounts, useAllTransactions } from '@/features/finance/use-finance'
import { usualCategory } from '@/features/finance/usual-category'
import { queryKeys } from '@/shared/query-keys'
import { useUserId } from '@/shared/session/session-store'

const LONGEST_WAIT_MS = 4000

type Books = { accounts: Account[]; transactions: Transaction[] }

const NO_BOOKS: Books = { accounts: [], transactions: [] }

function toLine(
  { accounts, transactions }: Books,
  personId: string,
  entry: NoteEntry,
  id: string,
): NoteLine {
  if (entry.kind !== 'money') return { id, entry, accountId: null, category: '' }
  const named = accounts.find(
    ({ name }) => name.toLowerCase() === entry.accountName?.toLowerCase(),
  )
  const accountIds = accounts.map((account) => account.id)
  const type = entry.direction === 'in' ? 'pemasukan' : 'pengeluaran'
  return {
    id,
    entry,
    accountId: entry.accountName
      ? (named?.id ?? null)
      : usualAccountId(transactions, accountIds, personId),
    category: usualCategory(transactions, type, entry.label) ?? '',
  }
}

export function useNoteLines() {
  const personId = useUserId()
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

  async function loadBooks(): Promise<Books> {
    const giveUp = new Promise<Books>((resolve) =>
      setTimeout(() => resolve(NO_BOOKS), LONGEST_WAIT_MS),
    )
    return Promise.race([fetchBooks().catch(() => NO_BOOKS), giveUp])
  }

  return {
    accounts,
    transactions,
    loadBooks,
    toLine: (books: Books, entry: NoteEntry, id: string) =>
      toLine(books, personId, entry, id),
  }
}
