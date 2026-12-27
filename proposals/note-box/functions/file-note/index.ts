import { createClient } from '@supabase/supabase-js'
import { createClaude } from './ask-claude.ts'
import { type Helpers, handleNote } from './handle.ts'

declare const Deno: {
  env: { get: (name: string) => string | undefined }
  serve: (handler: (request: Request) => Promise<Response>) => void
}

const DEFAULT_MODEL = 'claude-haiku-5-5'

function readSecret(name: string): string {
  const value = Deno.env.get(name)
  if (!value) throw new Error(`${name} is missing`)
  return value
}

function readPublicKey(): string {
  const published = Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')
  const [key] = published ? Object.values<string>(JSON.parse(published)) : []
  return key || readSecret('SUPABASE_ANON_KEY')
}

const claimCall: Helpers['claimCall'] = async (authorization) => {
  const database = createClient(readSecret('SUPABASE_URL'), readPublicKey(), {
    auth: { persistSession: false },
    global: { headers: { authorization } },
  })
  const { data, error } = await database.rpc('claim_note_ai_call')
  if (error?.code === '42501' || error?.code?.startsWith('PGRST3')) return 'stranger'
  if (error) throw error
  return data === true ? 'allowed' : 'full'
}

const askModel: Helpers['askModel'] = (request) =>
  createClaude({
    apiKey: readSecret('ANTHROPIC_API_KEY'),
    model: Deno.env.get('NOTE_AI_MODEL') || DEFAULT_MODEL,
  })(request)

Deno.serve((request) => handleNote(request, { claimCall, askModel }))
