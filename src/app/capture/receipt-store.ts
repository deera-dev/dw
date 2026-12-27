import { z } from 'zod'
import { create } from 'zustand'
import type { NoteLine } from '@/features/capture/note-line'

const KEY = 'dw-receipts'

const doubt = z.enum(['amount', 'parts', 'date', 'account', 'merchant'])

const keptLine: z.ZodType<NoteLine> = z.object({
  id: z.uuid(),
  entry: z.object({
    kind: z.literal('money'),
    direction: z.enum(['in', 'out', 'transfer']),
    amount: z.number(),
    label: z.string(),
    accountName: z.string().nullable(),
    date: z.string(),
  }),
  accountId: z.string().nullable(),
  toAccountId: z.string().nullable(),
  category: z.string(),
  receipt: z.object({
    key: z.string(),
    picture: z.string(),
    time: z.string().nullable(),
    doubts: z.array(doubt),
    amounts: z.array(z.number()).default([]),
    twin: z.string().nullable(),
    items: z
      .array(
        z.object({
          name: z.string(),
          listName: z.string().nullable(),
          quantity: z.number(),
          unit: z.enum(['piece', 'kg']),
          total: z.number(),
        }),
      )
      .default([]),
  }),
  record: z.null(),
})

type Progress = { done: number; total: number }

type ReceiptState = {
  lines: NoteLine[]
  saved: NoteLine[]
  problem: string | null
  pictures: Record<string, string>
  progress: Progress | null
  report: string | null
  unread: File[]
}

function readKept(): NoteLine[] {
  try {
    return z.array(keptLine).parse(JSON.parse(localStorage.getItem(KEY) ?? '[]'))
  } catch {
    return []
  }
}

function keep(lines: NoteLine[]) {
  try {
    if (lines.length > 0) localStorage.setItem(KEY, JSON.stringify(lines))
    else localStorage.removeItem(KEY)
  } catch {
    return
  }
}

const EMPTY = {
  saved: [],
  problem: null,
  pictures: {},
  progress: null,
  report: null,
  unread: [],
}

export const useReceiptStore = create<ReceiptState>(() => ({
  ...EMPTY,
  lines: readKept(),
}))

export function setReceiptLines(lines: NoteLine[]) {
  const { pictures } = useReceiptStore.getState()
  const used = new Set(lines.map(({ receipt }) => receipt?.picture))
  const shown = Object.entries(pictures).filter(([id]) => used.has(id))
  for (const [id, url] of Object.entries(pictures)) {
    if (!used.has(id)) URL.revokeObjectURL(url)
  }
  keep(lines)
  useReceiptStore.setState({ lines, pictures: Object.fromEntries(shown) })
}

export function addReceiptLines(lines: NoteLine[], picture: { id: string; url: string }) {
  const state = useReceiptStore.getState()
  useReceiptStore.setState({
    pictures: { ...state.pictures, [picture.id]: picture.url },
  })
  const newKeys = new Set(lines.map(({ receipt }) => receipt?.key))
  const older = state.lines.filter(({ receipt }) => !newKeys.has(receipt?.key))
  setReceiptLines([...older, ...lines])
}

export function reloadReceipts() {
  useReceiptStore.setState({ ...EMPTY, lines: readKept() })
}
