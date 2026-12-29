import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import type { Plugin } from 'vite'

const FILES = ['jbig2_nowasm_fallback.js', 'openjpeg_nowasm_fallback.js']

export function pdfFilesPlugin(): Plugin {
  const { resolve } = createRequire(import.meta.url)
  return {
    name: 'pdf-files',
    generateBundle() {
      for (const file of FILES) {
        this.emitFile({
          type: 'asset',
          fileName: `assets/pdf/${file}`,
          source: readFileSync(resolve(`pdfjs-dist/wasm/${file}`)),
        })
      }
    },
  }
}
