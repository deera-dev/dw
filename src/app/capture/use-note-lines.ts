import { useQueryClient } from '@tanstack/react-query'
import type { NoteEntry } from '@/features/capture/entry'
import type { NoteLine } from '@/features/capture/note-line'
import { saysOnlyWho } from '@/features/capture/plain-label'
import type { Account, Transaction, Transfer } from '@/features/finance/account-balance'
import {
  fetchAccounts,
  fetchAllTransactions,
  fetchTransfers,
} from '@/features/finance/api'
import { certainAccountId } from '@/features/finance/certain-account'
import { guessCategories } from '@/features/finance/guess-category'
import { frequentCategories } from '@/features/finance/transaction-list'
import {
  NOT_CHOSEN,
  useCategorySuggestions,
} from '@/features/finance/use-category-suggestions'
import { fetchReminders } from '@/features/reminders/api'
import { completeOuting } from '@/shared/outing'
import { queryKeys } from '@/shared/query-keys'
import { chooseCategory } from './choose-category'
import { matchRecord, TYPE_OF } from './match-record'

const LONGEST_WAIT_MS = 4000
const FRESH_MS = 30_000
export const MOST_CATEGORIES = 40

export type Books = {
  accounts: Account[]
  transactions: Transaction[]
  transfers?: Transfer[]
}

const NO_BOOKS: Books = { accounts: [], transactions: [] }

export function orElse<Value>(wanted: Promise<Value>, fallback: Value): Promise<Value> {
  const giveUp = new Promise<Value>((resolve) =>
    setTimeout(() => resolve(fallback), LONGEST_WAIT_MS),
  )
  return Promise.race([wanted.catch(() => fallback), giveUp])
}

function toLine(
  { accounts, transactions, transfers = [] }: Books,
  entry: NoteEntry,
  id: string,
  guess = '',
): NoteLine {
  const line = { id, entry, toAccountId: null, receipt: null, record: null }
  if (entry.kind !== 'money') return { ...line, accountId: null, category: '' }
  const { accountName, toAccountName, amount, date, label, direction } = entry
  const idOf = (wanted: string | null | undefined) =>
    accounts.find(({ name }) => name.toLowerCase() === wanted?.toLowerCase())?.id ?? null
  const named = idOf(accountName)
  if (direction === 'transfer') {
    const { twin } = matchRecord({ transactions, transfers }, entry, named, new Set())
    const toAccountId = idOf(toAccountName)
    return { ...line, accountId: named, toAccountId, category: '', twin }
  }
  const type = TYPE_OF[direction]
  const category = chooseCategory(transactions, direction, label, guess)
  const accountIds = accounts.map((account) => account.id)
  return {
    ...line,
    category,
    accountId: accountName
      ? named
      : certainAccountId(transactions, accountIds, { type, amount, date }, category),
  }
}

function isUncategorized({ entry, category }: NoteLine, direction: 'in' | 'out') {
  if (entry.kind !== 'money' || entry.direction !== direction) return false
  return !category && !saysOnlyWho(entry.label)
}

export function useNoteLines() {
  const queryClient = useQueryClient()
  const spending = useCategorySuggestions('pengeluaran')
  const earning = useCategorySuggestions('pemasukan')

  async function fetchBooks(): Promise<Books> {
    const [accounts, transactions] = await Promise.all([
      queryClient.ensureQueryData({
        queryKey: queryKeys.accounts,
        queryFn: fetchAccounts,
      }),
      queryClient.fetchQuery({
        queryKey: queryKeys.allTransactions,
        queryFn: fetchAllTransactions,
        staleTime: FRESH_MS,
      }),
    ])
    return { accounts, transactions }
  }

  function categoriesOf({ transactions }: Books, direction: 'in' | 'out'): string[] {
    const used = frequentCategories(transactions, TYPE_OF[direction], MOST_CATEGORIES)
    const suggested = direction === 'in' ? earning : spending
    return [...new Set([...suggested, ...used])].filter((name) => name !== NOT_CHOSEN)
  }

  async function toLines(
    known: Books,
    entries: NoteEntry[],
    ids: string[] = [],
  ): Promise<NoteLine[]> {
    const isMoved = entries.some(
      (entry) => entry.kind === 'money' && entry.direction === 'transfer',
    )
    const books = isMoved ? { ...known, transfers: await loadTransfers() } : known
    const complete = await outingsOf(entries)
    const lines = complete.map((entry, index) =>
      toLine(books, entry, ids[index] ?? crypto.randomUUID()),
    )
    const guesses = new Map<string, string>()
    for (const direction of ['out', 'in'] as const) {
      const unknown = lines.flatMap((line) =>
        isUncategorized(line, direction) ? [line] : [],
      )
      const labels = unknown.map(({ entry }) =>
        entry.kind === 'money' ? entry.label : '',
      )
      const found = await orElse(
        guessCategories(labels, direction, categoriesOf(books, direction)),
        [],
      )
      for (const [index, { id }] of unknown.entries()) {
        guesses.set(id, found[index] ?? '')
      }
    }
    return lines.map((line) => {
      const guess = guesses.get(line.id)
      return guess ? toLine(books, line.entry, line.id, guess) : line
    })
  }

  async function outingsOf(entries: NoteEntry[]): Promise<NoteEntry[]> {
    if (!entries.some((entry) => entry.kind === 'reminder' && entry.outing)) {
      return entries
    }
    const query = { queryKey: queryKeys.reminders, queryFn: fetchReminders }
    const earlier = await orElse(queryClient.ensureQueryData(query), [])
    return entries.map((entry) =>
      entry.kind === 'reminder' && entry.outing
        ? { ...entry, outing: completeOuting(entry.title, entry.outing, earlier) }
        : entry,
    )
  }

  function loadTransfers(): Promise<Transfer[]> {
    return orElse(
      queryClient.ensureQueryData({
        queryKey: queryKeys.accountTransfers,
        queryFn: fetchTransfers,
      }),
      [],
    )
  }

  const loadBooks = () => orElse(fetchBooks(), NO_BOOKS)

  return { loadBooks, loadTransfers, categoriesOf, toLines }
}
