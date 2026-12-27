import type { ReceiptReading } from '@/features/capture/check-receipt'
import type { NoteLine } from '@/features/capture/note-line'
import { chooseKey, type KnownReceipt } from '@/features/capture/record-money'
import type { Transfer } from '@/features/finance/account-balance'
import { NOT_CHOSEN } from '@/features/finance/use-category-suggestions'
import { usualCategory } from '@/features/finance/usual-category'
import { matchRecord, TYPE_OF } from './match-record'
import type { Books } from './use-note-lines'

export type ReceiptBooks = Books & {
  transfers: Transfer[]
  categories: { in: string[]; out: string[] }
  shopping: string[]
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
  pictured: Set<string>,
): { lines: NoteLine[]; repeated: number } {
  const accountIdOf = (wanted: string | null) =>
    books.accounts.find(({ name }) => name === wanted)?.id ?? null
  const counts = new Map<string, number>()
  const lines = readings.flatMap((reading): NoteLine[] => {
    const { entry, toAccountName, time, amounts, items } = reading
    const { direction, date, amount } = entry
    const same = `picture-${picture}:${direction}:${date}:${amount}`
    const count = (counts.get(same) ?? 0) + 1
    counts.set(same, count)
    const key = chooseKey(`${same}:${count}`, known)
    if (!key) return []
    const named = accountIdOf(entry.accountName)
    const { accountId, twin } = matchRecord(books, entry, named, pictured)
    const doubts = reading.doubts.filter(
      (doubt) => doubt !== 'account' || accountId === named,
    )
    return [
      {
        id: crypto.randomUUID(),
        entry,
        accountId,
        toAccountId: accountIdOf(toAccountName),
        category: chooseCategory(books, reading),
        receipt: { key, picture, time, doubts, amounts, items, twin },
        record: null,
      },
    ]
  })
  return { lines, repeated: readings.length - lines.length }
}
