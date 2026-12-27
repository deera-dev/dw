import { expect, test } from 'vitest'
import { parseEnv } from './env'

test('accepts a publishable key', () => {
  const env = {
    VITE_SUPABASE_URL: 'https://example.com',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example',
  }
  expect(parseEnv(env)).toEqual(env)
})

test('refuses a secret key', () => {
  expect(() =>
    parseEnv({
      VITE_SUPABASE_URL: 'https://example.com',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_example',
    }),
  ).toThrow()
})
