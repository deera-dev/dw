import { vi } from 'vitest'
import { fakeSupabase } from './fake-supabase'

export const invoke = vi.fn()

export function startStandIn() {
  invoke.mockReset()
  Object.assign(fakeSupabase, { functions: { invoke } })
}

export function toReply(answer: unknown) {
  const content = [{ type: 'text', text: JSON.stringify(answer) }]
  return { data: { stopReason: 'end_turn', content }, error: null }
}

export function toCall(name: string, input: unknown) {
  const content = [
    { type: 'thinking', thinking: '', signature: 'sample' },
    { type: 'tool_use', id: `call-${name}`, name, input },
  ]
  return { data: { stopReason: 'tool_use', content }, error: null }
}
