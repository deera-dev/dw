import { useQueryClient } from '@tanstack/react-query'
import { askAboutReceipt } from '@/features/capture/ask-about-receipt'
import { checkReceipt } from '@/features/capture/check-receipt'
import type { ReceiptDetails } from '@/features/capture/receipt-prompt'
import { fetchKnownReceipts } from '@/features/capture/record-money'
import { shrinkPicture } from '@/features/capture/shrink-picture'
import { fetchTransfers } from '@/features/finance/api'
import { frequentCategories } from '@/features/finance/transaction-list'
import {
  NOT_CHOSEN,
  useCategorySuggestions,
} from '@/features/finance/use-category-suggestions'
import { fetchShoppingItems } from '@/features/meals/shopping/api'
import type { AiFailure } from '@/lib/ask-claude'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { queryKeys } from '@/shared/query-keys'
import { describeFailure } from './describe-failure'
import { type ReceiptBooks, toReceiptLines } from './receipt-lines'
import { addReceiptLines, useReceiptStore } from './receipt-store'
import { orElse, useNoteLines } from './use-note-lines'

const MOST_PICTURES = 10
const AT_ONCE = 3
const LONGEST_NAME = 60
const MOST_CATEGORIES = 40
const MOST_TITLES = 60

const text = messages.capture.receipts

type Outcome = {
  file: File
  failure: AiFailure | null
  isClosed: boolean
  isEmpty: boolean
  repeated: number
  unfinished: number
}

const NOTHING: Omit<Outcome, 'file'> = {
  failure: null,
  isClosed: false,
  isEmpty: false,
  repeated: 0,
  unfinished: 0,
}

const AWAY: AiFailure = { problem: 'unavailable' }

function total(outcomes: Outcome[], count: (outcome: Outcome) => number): number {
  return outcomes.reduce((sum, outcome) => sum + count(outcome), 0)
}

function describeOutcomes(outcomes: Outcome[], tooMany: boolean): string | null {
  const failed = outcomes.flatMap(({ failure }) => failure ?? [])
  const counts: [number, (count: number) => string][] = [
    [total(outcomes, ({ isClosed }) => Number(isClosed)), text.notOpened],
    [total(outcomes, ({ isEmpty }) => Number(isEmpty)), text.nothingFound],
    [total(outcomes, ({ repeated }) => repeated), text.repeated],
    [total(outcomes, ({ unfinished }) => unfinished), text.unfinished],
    [failed.length, text.notRead],
  ]
  const said = counts.flatMap(([count, say]) => (count > 0 ? say(count) : []))
  if (failed[0]) said.push(describeFailure(failed[0]))
  if (tooMany) said.push(text.tooMany(MOST_PICTURES))
  return said.join(' ') || null
}

function toDetails(books: ReceiptBooks, now: Date): ReceiptDetails {
  const isShort = (name: string) => name.trim() !== '' && name.length <= LONGEST_NAME
  return {
    today: toDateKey(now),
    accounts: books.accounts
      .filter(({ name }) => isShort(name))
      .map(({ name, type }) => ({ name, isCash: type === 'cash' })),
    categories: {
      out: books.categories.out.filter(isShort).slice(0, MOST_CATEGORIES),
      in: books.categories.in.filter(isShort).slice(0, MOST_CATEGORIES),
    },
    shopping: books.shopping.slice(-MOST_TITLES),
  }
}

export function useReceiptReading() {
  const queryClient = useQueryClient()
  const { loadBooks } = useNoteLines()
  const spending = useCategorySuggestions('pengeluaran')
  const earning = useCategorySuggestions('pemasukan')

  async function loadReceiptBooks(): Promise<ReceiptBooks> {
    const transfers = orElse(
      queryClient.ensureQueryData({
        queryKey: queryKeys.accountTransfers,
        queryFn: fetchTransfers,
      }),
      [],
    )
    const shopping = orElse(
      queryClient.ensureQueryData({
        queryKey: queryKeys.shoppingItems,
        queryFn: fetchShoppingItems,
      }),
      [],
    )
    const books = await loadBooks()
    const categoriesOf = (type: string, suggested: string[]) => {
      const used = frequentCategories(books.transactions, type, MOST_CATEGORIES)
      return [...new Set([...suggested, ...used])].filter((name) => name !== NOT_CHOSEN)
    }
    return {
      ...books,
      transfers: await transfers,
      shopping: (await shopping).map(({ title }) => title),
      categories: {
        out: categoriesOf('pengeluaran', spending),
        in: categoriesOf('pemasukan', earning),
      },
    }
  }

  async function readOne(
    file: File,
    books: ReceiptBooks,
    now: Date,
  ): Promise<Omit<Outcome, 'file'>> {
    const picture = await shrinkPicture(file).catch(() => null)
    if (!picture) return { ...NOTHING, isClosed: true }
    const { lines: waiting } = useReceiptStore.getState()
    if (waiting.some(({ receipt }) => receipt?.picture === picture.id)) return NOTHING
    const known = await fetchKnownReceipts(picture.id)
    const recorded = known.filter(({ isUndone }) => !isUndone).length
    if (recorded > 0) return { ...NOTHING, repeated: recorded }
    const answer = await askAboutReceipt(picture.data, toDetails(books, now))
    if ('problem' in answer) return { ...NOTHING, failure: answer }
    const { readings, unfinished } = checkReceipt(answer, now, text.one, books.shopping)
    const { lines, repeated } = toReceiptLines(books, picture.id, readings, known)
    if (lines.length > 0) addReceiptLines(lines, picture)
    const isEmpty = answer.transactions.length === 0
    return { ...NOTHING, isEmpty, repeated, unfinished }
  }

  async function read(chosen: File[]): Promise<void> {
    if (useReceiptStore.getState().progress) return
    const files = chosen.slice(0, MOST_PICTURES)
    const waiting = [...files]
    const outcomes: Outcome[] = []
    const showProgress = () =>
      useReceiptStore.setState({
        progress: { done: outcomes.length, total: files.length },
      })
    useReceiptStore.setState(({ unread }) => ({
      report: null,
      unread: unread.filter((file) => !files.includes(file)),
    }))
    showProgress()
    const now = new Date()
    const books = await loadReceiptBooks()
    async function work() {
      for (let file = waiting.shift(); file; file = waiting.shift()) {
        const failed = () => ({ ...NOTHING, failure: AWAY })
        outcomes.push({ ...(await readOne(file, books, now).catch(failed)), file })
        showProgress()
      }
    }
    await Promise.all(Array.from({ length: AT_ONCE }, work))
    const failed = outcomes.flatMap(({ failure, file }) => (failure ? file : []))
    useReceiptStore.setState(({ unread }) => ({
      progress: null,
      report: describeOutcomes(outcomes, chosen.length > files.length),
      unread: [...unread, ...failed],
    }))
  }

  return { read }
}
