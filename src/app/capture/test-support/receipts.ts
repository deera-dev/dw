import { screen } from '@testing-library/react'
import { vi } from 'vitest'
import type { ReceiptTransaction } from '@/features/capture/receipt-answer'
import { shrinkPicture } from '@/features/capture/shrink-picture'
import { toDateKey } from '@/shared/local-date'
import { fakeSupabase, recordedCalls, setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'
import { reloadReceipts } from '../receipt-store'

export const today = toDateKey(new Date())
export const invoke = vi.fn()

const accounts = [
  { id: 'bank', name: 'BCA', type: 'bank', initial_balance: 0 },
  { id: 'wallet', name: 'OVO', type: 'lainnya', initial_balance: 0 },
]

export const lunch: ReceiptTransaction = {
  direction: 'out',
  isFinished: true,
  merchant: 'Warung Contoh',
  printedTotal: '48.500',
  amount: 48_500,
  parts: [],
  date: today,
  time: '12:40',
  account: 'BCA',
  toAccount: null,
  category: 'Makan',
  unsure: [],
}

const paidBefore = {
  id: 'before',
  account_id: 'bank',
  amount: 20_000,
  category: 'Makan',
  description: 'Kopi Contoh',
  type: 'pengeluaran',
  recorded_by: 'second',
  transaction_date: today,
  created_at: `${today}T08:00:00+07:00`,
}

export const tables = {
  profiles,
  accounts,
  transactions: [paidBefore],
  record_money_entry: { entry_id: 'entry', status: 'recorded' },
}

export function startReceipts() {
  localStorage.clear()
  reloadReceipts()
  URL.revokeObjectURL = vi.fn()
  invoke.mockReset()
  Object.assign(fakeSupabase, { functions: { invoke } })
  vi.mocked(shrinkPicture).mockImplementation(async (file) => {
    const id = (file as File).name
    if (id === 'broken') throw new Error('Not a picture')
    return { id, data: 'c2FtcGxl', url: `blob:${id}` }
  })
  setTables(tables)
  setSignedIn(true)
}

export const answerWith = (...transactions: ReceiptTransaction[]) =>
  invoke.mockResolvedValue({ data: { transactions }, error: null })

export async function send(...names: string[]) {
  const { user } = renderApp()
  await screen.findByRole('region', { name: 'Denny' })
  const files = names.map((name) => new File([name], name, { type: 'image/png' }))
  await user.upload(screen.getByLabelText('Foto'), files)
  return user
}

export const recordedMoney = () =>
  recordedCalls.flatMap(({ name, args }) =>
    name === 'record_money_entry' ? [(args as { p_entry: unknown }).p_entry] : [],
  )
