import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const file = process.env.MAIL_SENDERS_FILE
const senders = file ? JSON.stringify(JSON.parse(readFileSync(file, 'utf8'))) : '{}'

export default defineConfig({
  publicDir: false,
  define: { __SENDERS__: JSON.stringify(senders) },
  build: {
    target: 'es2024',
    minify: false,
    outDir: 'dist-bank-mail',
    lib: {
      entry: fileURLToPath(new URL('../workers/bank-mail/index.ts', import.meta.url)),
      formats: ['es'],
      fileName: 'worker',
    },
  },
})
