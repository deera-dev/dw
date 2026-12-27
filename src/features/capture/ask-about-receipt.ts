import { type AiFailure, askClaude } from '@/lib/ask-claude'
import { type ReceiptAnswer, receiptAnswer } from './receipt-answer'
import {
  RECEIPT_INSTRUCTIONS,
  type ReceiptDetails,
  writeReceiptMessage,
} from './receipt-prompt'

export async function askAboutReceipt(
  picture: string,
  details: ReceiptDetails,
): Promise<ReceiptAnswer | AiFailure> {
  const reply = await askClaude({
    task: 'receipt',
    system: RECEIPT_INSTRUCTIONS,
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type: 'image/jpeg', data: picture },
          },
          { type: 'text', text: writeReceiptMessage(details) },
        ],
      },
    ],
    answer: receiptAnswer,
  })
  if ('answer' in reply) return reply.answer
  return 'problem' in reply ? reply : { problem: 'unavailable' }
}
