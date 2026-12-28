import { screen } from '@testing-library/react'
import { toDateKey } from '@/shared/local-date'
import { setSignedIn, setTables } from '@/test/fake-supabase'
import { profiles } from '@/test/fixtures'
import { renderApp } from '@/test/render-app'
import { invoke, startStandIn } from '@/test/stand-in-claude'
import type { ChatAnswer } from '../answer'
import { useChatStore } from '../chat-store'

export const today = toDateKey(new Date())

export const tables = {
  profiles,
  accounts: [{ id: 'bank', name: 'BCA', type: 'bank', initial_balance: 0 }],
  record_money_entry: { entry_id: 'entry', status: 'recorded' },
}

export function startChat() {
  Element.prototype.scrollIntoView = () => undefined
  useChatStore.setState({ personId: '', turns: [], isWaiting: false })
  startStandIn()
  setTables(tables)
  setSignedIn(true)
}

export const answer = (patch: Partial<ChatAnswer> = {}): ChatAnswer => ({
  who: 'jejen',
  mood: 'happy',
  say: ['Siap!'],
  rows: [],
  items: [],
  changes: [],
  move: null,
  ...patch,
})

export async function ask(question: string, path = '/chat') {
  const { user } = renderApp(path)
  await user.type(await screen.findByLabelText('Tanya atau catat'), `${question}{Enter}`)
  return user
}

export const bodyOf = (call: number) => invoke.mock.calls[call]?.[1].body
