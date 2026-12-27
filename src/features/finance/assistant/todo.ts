import { z } from 'zod'

const purchase = {
  purchaseId: z.string(),
  name: z.string(),
  amount: z.number(),
  category: z.string(),
}

const pocket = { pocketId: z.string(), name: z.string(), amount: z.number() }

const todoSchema = z.array(
  z.discriminatedUnion('type', [
    z.object({
      type: z.literal('bill'),
      ...pocket,
      category: z.string().nullable(),
      dueOn: z.string(),
      hasMoney: z.boolean(),
    }),
    z.object({ type: z.literal('asking'), ...purchase }),
    z.object({ type: z.literal('agreed'), ...purchase }),
    z.object({ type: z.literal('ready'), ...purchase }),
    z.object({ type: z.literal('divide'), amount: z.number() }),
    z.object({ type: z.literal('over'), ...pocket }),
    z.object({
      type: z.literal('hold'),
      ...pocket,
      endsOn: z.string(),
      perDay: z.number(),
      category: z.string(),
      usualTimes: z.number(),
      allowedTimes: z.number().nullable(),
    }),
    z.object({ type: z.literal('review'), count: z.number() }),
  ]),
)

export type Todo = z.infer<typeof todoSchema>[number]
export type BillTodo = Extract<Todo, { type: 'bill' }>
export type PurchaseTodo = Extract<Todo, { purchaseId: string }>

export function readTodo(answer: unknown): Todo[] {
  return todoSchema.parse(answer ?? [])
}

export function keyOf(todo: Todo): string {
  if ('purchaseId' in todo) return todo.purchaseId
  return 'pocketId' in todo ? `${todo.type}-${todo.pocketId}` : todo.type
}
