import { z } from 'zod'
import { displayAnswer } from './display-answer'

const receiptItem = z.object({
  name: z.string(),
  listName: z.string().nullable(),
  quantity: z.number(),
  unit: z.enum(['piece', 'kg']),
  total: z.number().nullable(),
})

export const receiptTransaction = z.object({
  direction: z.enum(['in', 'out', 'transfer']),
  isFinished: z.boolean(),
  merchant: z.string().nullable(),
  printedTotal: z.string(),
  amount: z.number(),
  items: z.array(receiptItem),
  parts: z.array(z.number()),
  date: z.string().nullable(),
  time: z.string().nullable(),
  account: z.string().nullable(),
  toAccount: z.string().nullable(),
  category: z.string().nullable(),
  unsure: z.array(z.enum(['amount', 'merchant', 'date', 'account'])),
})

export const receiptAnswer = z.object({
  transactions: z.array(receiptTransaction),
  display: displayAnswer.nullable(),
})

export type AnsweredItem = z.infer<typeof receiptItem>
export type ReceiptTransaction = z.infer<typeof receiptTransaction>
export type ReceiptAnswer = z.infer<typeof receiptAnswer>
