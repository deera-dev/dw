import { create } from 'zustand'
import type { Tables } from '../../../shared/types/database'
import type { AccountType } from '../lib/accountBalance'

type Account = Tables<'accounts'>
type Fields = { name: string; type: AccountType; initialBalance: string }

type AccountFormState = Fields & {
  modalVisible: boolean
  editingId: string | null
  openModal: () => void
  openEditModal: (account: Account) => void
  closeModal: () => void
  change: (fields: Partial<Fields>) => void
  finish: () => void
}

const EMPTY: Fields & { editingId: string | null } = {
  editingId: null,
  name: '',
  type: 'bank',
  initialBalance: '',
}

export const useAccountFormStore = create<AccountFormState>((set) => ({
  ...EMPTY,
  modalVisible: false,
  openModal: () =>
    set((state) => ({ ...(state.editingId ? EMPTY : {}), modalVisible: true })),
  openEditModal: (account) =>
    set({
      modalVisible: true,
      editingId: account.id,
      name: account.name,
      type: account.type as AccountType,
      initialBalance: String(account.initial_balance),
    }),
  closeModal: () => set({ modalVisible: false }),
  change: (fields) => set(fields),
  finish: () => set({ ...EMPTY, modalVisible: false }),
}))
