import { z } from 'zod'

const envSchema = z.object({
  VITE_SUPABASE_URL: z.url({ protocol: /^https?$/ }),
  VITE_SUPABASE_PUBLISHABLE_KEY: z.string().startsWith('sb_publishable_'),
})

export type Env = z.infer<typeof envSchema>

export function parseEnv(source: unknown): Env {
  return envSchema.parse(source)
}
