import { FunctionsHttpError } from '@supabase/supabase-js'
import { z } from 'zod'
import { supabase } from '@/lib/supabase'
import { type NoteAnswer, type NoteRequest, noteAnswer } from './note-answer'

const LONGEST_WAIT_MS = 25_000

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

export async function askAi(request: NoteRequest): Promise<NoteAnswer | AiFailure> {
  const { data, error } = await supabase.functions.invoke('file-note', {
    body: request,
    timeout: LONGEST_WAIT_MS,
  })
  if (error) return readFailure(error)
  return noteAnswer.safeParse(data).data ?? { problem: 'unavailable' }
}
