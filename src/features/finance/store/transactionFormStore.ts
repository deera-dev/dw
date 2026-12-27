import { create } from 'zustand'
import type { Tables } from '../../../shared/types/database'

type Transaction = Tables<'transactions'>
export type TransactionType = 'pemasukan' | 'pengeluaran'

type Fields = {
  type: TransactionType
  amount: string
  category: string
  description: string
  accountId: string | null
}

type TransactionFormState = Fields & {
  modalVisible: boolean
  editingId: string | null
  openModal: () => void
  openEditModal: (transaction: Transaction) => void
  closeModal: () => void
  change: (fields: Partial<Fields>) => void
  startNext: (accountId: string) => void
  finish: () => void
}

const EMPTY: Fields & { editingId: string | null } = {
  editingId: null,
  type: 'pengeluaran',
  amount: '',
  category: '',
  description: '',
  accountId: null,
}

export const useTransactionFormStore = create<TransactionFormState>((set) => ({
  ...EMPTY,
  modalVisible: false,
  openModal: () =>
    set((state) => ({ ...(state.editingId ? EMPTY : {}), modalVisible: true })),
  openEditModal: (transaction) =>
    set({
      modalVisible: true,
      editingId: transaction.id,
      type: transaction.type as TransactionType,
      amount: String(transaction.amount),
      category: transaction.category,
      description: transaction.description ?? '',
      accountId: transaction.account_id,
    }),
  closeModal: () => set({ modalVisible: false }),
  change: (fields) => set(fields),
  startNext: (accountId) => set({ ...EMPTY, accountId }),
  finish: () => set({ ...EMPTY, modalVisible: false }),
}))
