import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig({
  publicDir: false,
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
