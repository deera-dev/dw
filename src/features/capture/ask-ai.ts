import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import {
  type NoteAnswer,
  noteAnswer,
} from '../../../supabase/functions/file-note/answer.ts'
import type { NoteRequest } from '../../../supabase/functions/file-note/request.ts'

const LONGEST_WAIT_MS = 12_000
const FULL = 429

export async function askAi(
  request: NoteRequest,
): Promise<NoteAnswer | 'full' | 'unavailable'> {
  const { data, error } = await supabase.functions.invoke('file-note', {
    body: request,
    timeout: LONGEST_WAIT_MS,
  })
  if (error instanceof FunctionsHttpError && error.context.status === FULL) return 'full'
  const answer = noteAnswer.safeParse(data)
  return error || !answer.success ? 'unavailable' : answer.data
}
