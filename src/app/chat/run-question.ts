import { z } from 'zod'
import { saysAmount } from '@/features/capture/check-numbers'
import {
  type AiFailure,
  askClaude,
  type ModelRequest,
  type ToolCall,
  toSchema,
} from '@/lib/ask-claude'
import { type ChatAnswer, chatAnswer } from './answer'
import { CHAT_INSTRUCTIONS, type ChatQuestion, writeQuestion } from './prompt'
import { bodyTools } from './tools/body'
import { dayTools } from './tools/days'
import { moneyTools } from './tools/money'
import { noteTools } from './tools/notes'
import type { ToolContext } from './tools/tool'
import type { PurchaseWish } from './turn'

const MOST_ROUNDS = 4
const PURCHASE = 'purchase_advice'
const OPENING = 'What they wrote follows.'
const PRICE_MISSING = 'The price is not in the newest message. Ask for it.'

const wishInput = z.object({ name: z.string().min(1), price: z.number() })

const TOOLS = [...moneyTools, ...dayTools, ...bodyTools, ...noteTools]
export const DEFINITIONS = [
  ...TOOLS.map(({ definition }) => definition),
  {
    name: PURCHASE,
    description:
      'Judges whether something can be bought now, from the plan of the money. Use it whenever they ask about buying a thing with a price. "price" is in full rupiah and must be in the newest message.',
    input_schema: toSchema(wishInput),
  },
]

export type Outcome =
  { answer: ChatAnswer; read: string[] } | { wishes: PurchaseWish[] } | AiFailure

type Result = {
  type: 'tool_result'
  tool_use_id: string
  content: string
  is_error: boolean
}

function readWish({ name, input }: ToolCall, text: string): PurchaseWish | null {
  const wish = name === PURCHASE ? wishInput.safeParse(input).data : null
  return wish && saysAmount(text, wish.price) ? wish : null
}

async function runCall(
  { id, name, input }: ToolCall,
  context: ToolContext,
): Promise<Result> {
  const result = (content: string, isError: boolean): Result => ({
    type: 'tool_result',
    tool_use_id: id,
    content,
    is_error: isError,
  })
  if (name === PURCHASE) return result(PRICE_MISSING, true)
  const tool = TOOLS.find(({ definition }) => definition.name === name)
  if (!tool) return result('There is no such tool.', true)
  try {
    return result(JSON.stringify(await tool.run(input, context)), false)
  } catch {
    return result('These records could not be read just now.', true)
  }
}

export async function runQuestion(
  question: ChatQuestion,
  context: ToolContext,
): Promise<Outcome> {
  let messages: ModelRequest['messages'] = [
    {
      role: 'user',
      content: [
        { type: 'text', text: OPENING, cache_control: { type: 'ephemeral' } },
        { type: 'text', text: writeQuestion(question) },
      ],
    },
  ]
  const read: string[] = []
  for (let round = 0; round < MOST_ROUNDS; round++) {
    const reply = await askClaude({
      task: 'chat',
      system: CHAT_INSTRUCTIONS,
      messages,
      tools: DEFINITIONS,
      answer: chatAnswer,
    })
    if ('problem' in reply) return reply
    if ('answer' in reply) return { answer: reply.answer, read }
    const wishes = reply.calls.flatMap((call) => readWish(call, question.text) ?? [])
    if (wishes.length > 0) return { wishes }
    const results = await Promise.all(reply.calls.map((call) => runCall(call, context)))
    read.push(...results.map(({ content }) => content))
    messages = [
      ...messages,
      { role: 'assistant', content: reply.content },
      { role: 'user', content: results },
    ]
  }
  return { problem: 'unavailable' }
}
