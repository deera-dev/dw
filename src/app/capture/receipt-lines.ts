import type { ReceiptReading } from '@/features/capture/check-receipt'
import type { NoteLine } from '@/features/capture/note-line'
import { chooseKey, type KnownReceipt } from '@/features/capture/record-money'
import type { Transfer } from '@/features/finance/account-balance'
import { dayOf } from '@/features/finance/transaction-list'
import { NOT_CHOSEN } from '@/features/finance/use-category-suggestions'
import { usualCategory } from '@/features/finance/usual-category'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { Books } from './use-note-lines'

const TYPE_OF = { in: 'pemasukan', out: 'pengeluaran' } as const

export type ReceiptBooks = Books & {
  transfers: Transfer[]
  categories: { in: string[]; out: string[] }
  shopping: string[]
}

function findTwin({ transactions, transfers }: ReceiptBooks, reading: ReceiptReading) {
  const { direction, amount, date } = reading.entry
  const isSame = (record: Books['transactions'][number] | Transfer) =>
    record.amount === amount && dayOf(record) === date
  const twin = transactions.find(
    (record) =>
      isSame(record) && (direction === 'transfer' || record.type === TYPE_OF[direction]),
  )
  if (twin) return `${twin.description || twin.category}, ${formatRupiah(twin.amount)}`
  const transfer = direction === 'transfer' && transfers.find(isSame)
  return transfer ? `${messages.money.transfer}, ${formatRupiah(transfer.amount)}` : null
}

function chooseCategory(books: ReceiptBooks, { entry, category }: ReceiptReading) {
  if (entry.direction === 'transfer') return ''
  const type = TYPE_OF[entry.direction]
  const usual = usualCategory(books.transactions, type, entry.label)
  if (usual && usual !== NOT_CHOSEN) return usual
  return books.categories[entry.direction].includes(category) ? category : ''
}

export function toReceiptLines(
  books: ReceiptBooks,
  picture: string,
  readings: ReceiptReading[],
  known: KnownReceipt[],
): { lines: NoteLine[]; repeated: number } {
  const accountIdOf = (wanted: string | null) =>
    books.accounts.find(({ name }) => name === wanted)?.id ?? null
  const counts = new Map<string, number>()
  const lines = readings.flatMap((reading): NoteLine[] => {
    const { entry, toAccountName, time, doubts, items } = reading
    const { direction, date, amount } = entry
    const same = `picture-${picture}:${direction}:${date}:${amount}`
    const count = (counts.get(same) ?? 0) + 1
    counts.set(same, count)
    const key = chooseKey(`${same}:${count}`, known)
    if (!key) return []
    return [
      {
        id: crypto.randomUUID(),
        entry,
        accountId: accountIdOf(entry.accountName),
        toAccountId: accountIdOf(toAccountName),
        category: chooseCategory(books, reading),
        receipt: { key, picture, time, doubts, items, twin: findTwin(books, reading) },
        record: null,
      },
    ]
  })
  return { lines, repeated: readings.length - lines.length }
}
