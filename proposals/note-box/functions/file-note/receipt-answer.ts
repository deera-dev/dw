import { z } from 'zod'

export const receiptTransaction = z.object({
  direction: z.enum(['in', 'out', 'transfer']),
  isFinished: z.boolean(),
  merchant: z.string().nullable(),
  printedTotal: z.string(),
  amount: z.number(),
  parts: z.array(z.number()),
  date: z.string().nullable(),
  time: z.string().nullable(),
  account: z.string().nullable(),
  toAccount: z.string().nullable(),
  category: z.string().nullable(),
  unsure: z.array(z.enum(['amount', 'merchant', 'date', 'account'])),
})

export const receiptAnswer = z.object({ transactions: z.array(receiptTransaction) })

export type ReceiptTransaction = z.infer<typeof receiptTransaction>
export type ReceiptAnswer = z.infer<typeof receiptAnswer>
