import type { AiFailure } from '@/lib/ask-claude'
import { messages } from '@/shared/messages'

const KEY_REFUSED = [401, 403]
const PROBABLY_UNPAID = [400, 402]

const text = messages.capture

export function describeAiFailure(failure: AiFailure): string {
  if (failure.problem === 'full') return text.aiFull
  if (failure.problem === 'unavailable') return text.aiAway
  const { code } = failure
  if (KEY_REFUSED.includes(code)) return text.aiKeyRefused(code)
  return PROBABLY_UNPAID.includes(code) ? text.aiUnpaid(code) : text.aiRefused(code)
}
