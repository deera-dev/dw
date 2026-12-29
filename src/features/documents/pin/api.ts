import { z } from 'zod'
import { unwrap } from '@/lib/request'
import { supabase } from '@/lib/supabase'

const SECOND_MS = 1000

const accessShape = z.object({
  hasPin: z.boolean(),
  changedBy: z.string().nullable(),
  changedAt: z.string().nullable(),
  openSeconds: z.number(),
  lockedSeconds: z.number(),
})

const answerShape = z.enum(['right', 'wrong', 'locked', 'easy', 'login'])

export type PinAnswer = z.infer<typeof answerShape>
export type Access = z.infer<typeof accessShape> & { openUntil: number }

export async function fetchAccess(): Promise<Access> {
  const asked = Date.now()
  const access = accessShape.parse(await unwrap(supabase.rpc('document_access')))
  return { ...access, openUntil: asked + access.openSeconds * SECOND_MS }
}

export async function unlockDocuments(pin: string): Promise<PinAnswer> {
  return answerShape.parse(await unwrap(supabase.rpc('unlock_documents', { p_pin: pin })))
}

export async function setDocumentPin(next: string, current?: string): Promise<PinAnswer> {
  const input = { p_new: next, ...(current !== undefined && { p_current: current }) }
  return answerShape.parse(await unwrap(supabase.rpc('set_document_pin', input)))
}
