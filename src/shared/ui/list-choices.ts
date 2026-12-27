import { create } from 'zustand'

export type ListChoice = { sort: string | null; filters: Record<string, string> }

const NO_CHOICE: ListChoice = { sort: null, filters: {} }

const useChoicesStore = create<{ lists: Record<string, ListChoice> }>(() => ({
  lists: {},
}))

export function useListChoice(list: string) {
  const choice = useChoicesStore((state) => state.lists[list] ?? NO_CHOICE)
  function change(patch: Partial<ListChoice>) {
    useChoicesStore.setState(({ lists }) => ({
      lists: { ...lists, [list]: { ...(lists[list] ?? NO_CHOICE), ...patch } },
    }))
  }
  return { choice, change }
}

export function forgetListChoices() {
  useChoicesStore.setState({ lists: {} })
}
