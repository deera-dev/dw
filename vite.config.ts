import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import { productionDatabaseUrl } from './config/database-url.ts'
import { pdfFilesPlugin } from './config/pdf-files.ts'
import { previewHeadersPlugin } from './config/security-headers.ts'
import { startRecoveryPlugin } from './config/start-recovery.ts'
import { parseEnv } from './src/lib/env.ts'

process.env.TZ = 'Asia/Jakarta'

export default defineConfig(({ mode }) => {
  if (process.env.VERCEL) process.env.VITE_SUPABASE_URL = productionDatabaseUrl
  const env = loadEnv(mode, process.cwd())
  if (process.env.VERCEL) parseEnv(env)
  return {
    plugins: [
      react(),
      tailwindcss(),
      previewHeadersPlugin(env.VITE_SUPABASE_URL),
      startRecoveryPlugin(),
      pdfFilesPlugin(),
    ],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    test: {
      environment: 'jsdom',
      testTimeout: 20_000,
      include: [
        'src/**/*.test.{ts,tsx}',
        '{config,proposals,supabase,workers}/**/*.test.ts',
      ],
      setupFiles: ['./src/test/setup.ts'],
    },
  }
})
