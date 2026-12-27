import { FunctionsHttpError } from '@supabase/supabase-js'
import { z } from 'zod'
import { supabase } from '@/lib/supabase'
import {
  type NoteAnswer,
  type NoteRequest,
  noteAnswer,
  type ReceiptAnswer,
  type ReceiptRequest,
  receiptAnswer,
} from './note-answer'

const LONGEST_NOTE_WAIT_MS = 25_000
const LONGEST_RECEIPT_WAIT_MS = 70_000

const failure = z.union([
  z.object({ problem: z.literal('refused'), code: z.number() }),
  z.object({ problem: z.literal('full') }),
])

export type AiFailure = z.infer<typeof failure> | { problem: 'unavailable' }

async function readFailure(error: unknown): Promise<AiFailure> {
  const body =
    error instanceof FunctionsHttpError
      ? await error.context.json().catch(() => null)
      : null
  return failure.safeParse(body).data ?? { problem: 'unavailable' }
}

async function ask<Answer>(
  body: NoteRequest | ReceiptRequest,
  schema: z.ZodType<Answer>,
  timeout: number,
): Promise<Answer | AiFailure> {
  const { data, error } = await supabase.functions.invoke('file-note', { body, timeout })
  if (error) return readFailure(error)
  return schema.safeParse(data).data ?? { problem: 'unavailable' }
}

export function askAi(request: NoteRequest): Promise<NoteAnswer | AiFailure> {
  return ask(request, noteAnswer, LONGEST_NOTE_WAIT_MS)
}

export function askAboutReceipt(
  request: ReceiptRequest,
): Promise<ReceiptAnswer | AiFailure> {
  return ask(request, receiptAnswer, LONGEST_RECEIPT_WAIT_MS)
}
