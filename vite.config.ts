import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import { securityHeadersPlugin } from './config/security-headers.ts'
import { startRecoveryPlugin } from './config/start-recovery.ts'
import { parseEnv } from './src/lib/env.ts'

process.env.TZ = 'Asia/Jakarta'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd())
  if (process.env.WORKERS_CI) parseEnv(env)
  return {
    plugins: [
      react(),
      tailwindcss(),
      securityHeadersPlugin(env.VITE_SUPABASE_URL),
      startRecoveryPlugin(),
    ],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    test: {
      environment: 'jsdom',
      testTimeout: 20_000,
      include: ['src/**/*.test.{ts,tsx}', '{config,supabase}/**/*.test.ts'],
      setupFiles: ['./src/test/setup.ts'],
    },
  }
})
