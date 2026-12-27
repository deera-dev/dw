import { z } from 'zod'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'
import { toDateKey, toIso } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import type { MoneyNote } from './entry'
import type { MoneyRecord, NoteLine } from './note-line'

const NOON = '12:00'
const PICTURES = 'statement'
const NOTES = 'note'

const recordAnswer = z.object({
  entry_id: z.string(),
  status: z.enum(['recorded', 'merged', 'transfer', 'needs_review']),
})

function momentOf(date: string, time: string | null): string {
  const now = new Date()
  if (!time && date === toDateKey(now)) return now.toISOString()
  return toIso(date, time ?? NOON)
}

export async function recordMoney(
  line: NoteLine,
  { direction, amount, label, date }: MoneyNote,
): Promise<MoneyRecord> {
  const { id, receipt, accountId, toAccountId } = line
  const isTransfer = direction === 'transfer'
  const isNamed = receipt !== null && !isTransfer
  const answer = await unwrap(
    supabase.rpc('record_money_entry', {
      p_entry: {
        source: receipt ? PICTURES : NOTES,
        source_key: receipt?.key ?? id,
        direction,
        amount,
        merchant: isNamed ? label : null,
        note: isNamed ? null : label,
        category: isTransfer
          ? null
          : line.category.trim() || messages.money.otherCategory,
        account_id: accountId,
        to_account_id: isTransfer ? toAccountId : null,
        occurred_at: momentOf(date, receipt?.time ?? null),
        remember: isNamed && line.category.trim() !== '',
      },
    }),
  )
  const { entry_id: entryId, status } = recordAnswer.parse(answer)
  return { entryId, status }
}

export async function undoMoney({ record }: NoteLine) {
  if (!record) return
  await unwrap(supabase.rpc('undo_money_entry', { p_entry_id: record.entryId }))
}

export type KnownReceipt = { key: string; isUndone: boolean }

export async function fetchKnownReceipts(picture: string): Promise<KnownReceipt[]> {
  const rows = await unwrap(
    supabase
      .from('money_entries')
      .select('source_key, status')
      .eq('source', PICTURES)
      .like('source_key', `picture-${picture}:%`),
  )
  return rows.map(({ source_key: key, status }) => ({
    key,
    isUndone: status === 'undone',
  }))
}

export async function fetchPictured(transactionIds: string[]): Promise<Set<string>> {
  if (transactionIds.length === 0) return new Set()
  const rows = await unwrap(
    supabase
      .from('money_entries')
      .select('transaction_id')
      .eq('source', PICTURES)
      .neq('status', 'undone')
      .in('transaction_id', transactionIds),
  )
  return new Set(rows.flatMap(({ transaction_id: id }) => id ?? []))
}

export function renewKey(key: string): string {
  const [base = key, count = '0'] = key.split('~')
  return `${base}~${Number(count) + 1}`
}

export function chooseKey(base: string, known: KnownReceipt[]): string | null {
  const own = known.filter(({ key }) => key === base || key.startsWith(`${base}~`))
  if (own.some(({ isUndone }) => !isUndone)) return null
  return own.length > 0 ? `${base}~${own.length}` : base
}
