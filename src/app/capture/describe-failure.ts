import type { AiFailure } from '@/lib/ask-claude'
import { messages } from '@/shared/messages'

export function describeFailure(failure: AiFailure): string {
  if (failure.problem === 'refused') return messages.capture.aiRefused(failure.code)
  return failure.problem === 'full' ? messages.capture.aiFull : messages.capture.aiAway
}
