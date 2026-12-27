import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig({
  publicDir: false,
  build: {
    target: 'es2024',
    minify: false,
    outDir: 'dist-bank-mail',
    lib: {
      entry: fileURLToPath(
        new URL('../proposals/bank-mail/worker/index.ts', import.meta.url),
      ),
      formats: ['es'],
      fileName: 'worker',
    },
  },
})
