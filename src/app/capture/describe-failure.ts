import type { AiFailure } from '@/features/capture/ask-ai'
import { messages } from '@/shared/messages'

export function describeFailure(failure: AiFailure): string {
  if (failure.problem === 'refused') return messages.capture.aiRefused(failure.code)
  return failure.problem === 'full' ? messages.capture.aiFull : messages.capture.aiAway
}
