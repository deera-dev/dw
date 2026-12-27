import { useQueryClient } from '@tanstack/react-query'
import { type AiFailure, askAboutReceipt } from '@/features/capture/ask-ai'
import { checkReceipt } from '@/features/capture/check-receipt'
import {
  LONGEST_NAME,
  MOST_ACCOUNTS,
  MOST_CATEGORIES,
  type ReceiptRequest,
} from '@/features/capture/note-answer'
import { fetchKnownReceipts } from '@/features/capture/record-money'
import { shrinkPicture } from '@/features/capture/shrink-picture'
import { fetchTransfers } from '@/features/finance/api'
import { frequentCategories } from '@/features/finance/transaction-list'
import {
  NOT_CHOSEN,
  useCategorySuggestions,
} from '@/features/finance/use-category-suggestions'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { queryKeys } from '@/shared/query-keys'
import { describeFailure } from './describe-failure'
import { type ReceiptBooks, toReceiptLines } from './receipt-lines'
import { addReceiptLines, useReceiptStore } from './receipt-store'
import { orElse, useNoteLines } from './use-note-lines'

const MOST_PICTURES = 10
const AT_ONCE = 3

const text = messages.capture.receipts

type Outcome = {
  failure: AiFailure | null
  isClosed: boolean
  isEmpty: boolean
  repeated: number
  unfinished: number
}

const NOTHING: Outcome = {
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

function toRequest(books: ReceiptBooks, now: Date): Omit<ReceiptRequest, 'picture'> {
  const isShort = (name: string) => name.trim() !== '' && name.length <= LONGEST_NAME
  return {
    today: toDateKey(now),
    accounts: books.accounts
      .filter(({ name }) => isShort(name))
      .slice(0, MOST_ACCOUNTS)
      .map(({ name, type }) => ({ name, isCash: type === 'cash' })),
    categories: {
      out: books.categories.out.filter(isShort).slice(0, MOST_CATEGORIES),
      in: books.categories.in.filter(isShort).slice(0, MOST_CATEGORIES),
    },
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
    const books = await loadBooks()
    const categoriesOf = (type: string, suggested: string[]) => {
      const used = frequentCategories(books.transactions, type, MOST_CATEGORIES)
      return [...new Set([...suggested, ...used])].filter((name) => name !== NOT_CHOSEN)
    }
    return {
      ...books,
      transfers: await transfers,
      categories: {
        out: categoriesOf('pengeluaran', spending),
        in: categoriesOf('pemasukan', earning),
      },
    }
  }

  async function readOne(file: File, books: ReceiptBooks, now: Date): Promise<Outcome> {
    const picture = await shrinkPicture(file).catch(() => null)
    if (!picture) return { ...NOTHING, isClosed: true }
    const [answer, known] = await Promise.all([
      askAboutReceipt({ ...toRequest(books, now), picture: picture.data }).catch(
        () => AWAY,
      ),
      fetchKnownReceipts(picture.id).catch(() => null),
    ])
    if ('problem' in answer) return { ...NOTHING, failure: answer }
    if (!known) return { ...NOTHING, failure: AWAY }
    const { readings, unfinished } = checkReceipt(answer, now, text.one)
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
    useReceiptStore.setState({ report: null })
    showProgress()
    const now = new Date()
    const books = await loadReceiptBooks()
    async function work() {
      for (let file = waiting.shift(); file; file = waiting.shift()) {
        const failed = (): Outcome => ({ ...NOTHING, failure: AWAY })
        outcomes.push(await readOne(file, books, now).catch(failed))
        showProgress()
      }
    }
    await Promise.all(Array.from({ length: AT_ONCE }, work))
    useReceiptStore.setState({
      progress: null,
      report: describeOutcomes(outcomes, chosen.length > files.length),
    })
  }

  return { read }
}
