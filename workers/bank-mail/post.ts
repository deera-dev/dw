export type Database = { SUPABASE_URL: string; SUPABASE_KEY: string; MAIL_KEY: string }

const TRIES = 3

export async function hash(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(bytes)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

export async function post(
  env: Database,
  name: 'record_bank_mail' | 'record_mail_items',
  mail: Record<string, unknown>,
) {
  for (let attempt = 1; attempt <= TRIES; attempt += 1) {
    const answer = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: env.SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_key: env.MAIL_KEY, p_mail: mail }),
    }).catch(() => null)
    if (answer?.ok) return
    if (answer && answer.status < 500) break
  }
  throw new Error('mail_not_saved')
}
