import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { saveLine, undoLine } from '@/features/capture/api'
import { type NoteLine, TABLE_OF_KIND } from '@/features/capture/note-line'
import { markPlaced } from '@/features/capture/notes'
import { putBackBought, rememberPrices } from '@/features/meals/shopping/prices-api'
import { describeError } from '@/shared/describe-error'
import { messages } from '@/shared/messages'
import { queryKeys } from '@/shared/query-keys'
import { useUserId } from '@/shared/session/session-store'
import { KEYS_BY_TABLE } from '../use-realtime-sync'

const MONEY = ['money_entries', 'account_transfers']
const PRICES = ['item_prices', 'shopping_items']

export type SaveResult = { saved: NoteLine[]; left: NoteLine[]; problem: string | null }

async function keepPrices(line: NoteLine): Promise<NoteLine> {
  const { record, receipt } = line
  if (!record || !receipt || receipt.items.length === 0) return line
  try {
    await rememberPrices(record.entryId, receipt.items)
    return line
  } catch {
    return { ...line, record: { ...record, arePricesLost: true } }
  }
}

export function useSaving() {
  const queryClient = useQueryClient()
  const personId = useUserId()
  const [busy, setBusy] = useState(false)

  function refresh(lines: NoteLine[]) {
    const tables = new Set<string>(lines.map(({ entry }) => TABLE_OF_KIND[entry.kind]))
    if (tables.has(TABLE_OF_KIND.money)) for (const table of MONEY) tables.add(table)
    const hasPrices = lines.some(({ receipt }) => receipt?.items.length)
    if (hasPrices) for (const table of PRICES) tables.add(table)
    for (const table of tables) {
      for (const queryKey of KEYS_BY_TABLE[table] ?? []) {
        queryClient.invalidateQueries({ queryKey })
      }
    }
  }

  async function run(
    lines: NoteLine[],
    step: (line: NoteLine) => Promise<NoteLine | string>,
    failure: string,
  ): Promise<SaveResult> {
    setBusy(true)
    const saved: NoteLine[] = []
    let problem: string | null = null
    try {
      for (const line of lines) {
        const outcome = await step(line)
        if (typeof outcome === 'string') {
          problem = outcome
          break
        }
        saved.push(outcome)
      }
    } catch (error) {
      problem = `${failure}. ${describeError(error)}`
    }
    refresh(saved)
    setBusy(false)
    return { saved, left: lines.slice(saved.length), problem }
  }

  async function saveOne(line: NoteLine): Promise<NoteLine | string> {
    const outcome = await saveLine(line, personId)
    return outcome === 'taken' ? messages.capture.menuTaken : keepPrices(outcome)
  }

  async function undoOne(line: NoteLine): Promise<NoteLine> {
    await undoLine(line)
    if (line.record && line.receipt?.items.length) {
      await putBackBought(line.record.entryId).catch(() => null)
    }
    return line
  }

  async function markNotes(ids: string[], isPlaced: boolean) {
    if (ids.length === 0) return
    await markPlaced(ids, isPlaced ? new Date().toISOString() : null).catch(() => null)
    queryClient.invalidateQueries({ queryKey: queryKeys.notes })
  }

  return {
    busy,
    markNotes,
    save: (lines: NoteLine[]) => run(lines, saveOne, messages.errors.notSaved),
    undo: (lines: NoteLine[]) => run(lines, undoOne, messages.capture.notUndone),
  }
}
