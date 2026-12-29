import type { PDFDocumentProxy } from 'pdfjs-dist'
import workerAddress from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'

const SHARPEST = 2
const PICTURE_READERS = '/assets/pdf/'

export type Pdf = PDFDocumentProxy

export async function openPdf(file: Blob): Promise<Pdf> {
  const { getDocument, GlobalWorkerOptions } = await import(
    'pdfjs-dist/legacy/build/pdf.mjs'
  )
  GlobalWorkerOptions.workerSrc = workerAddress
  const data = new Uint8Array(await file.arrayBuffer())
  return getDocument({
    data,
    useWasm: false,
    disableWorkerRendering: true,
    wasmUrl: PICTURE_READERS,
  }).promise
}

export async function drawPage(pdf: Pdf, number: number, canvas: HTMLCanvasElement) {
  const page = await pdf.getPage(number)
  const { width } = page.getViewport({ scale: 1 })
  const sharpness = Math.max(SHARPEST, window.devicePixelRatio)
  const viewport = page.getViewport({
    scale: (canvas.clientWidth * sharpness) / width,
  })
  canvas.width = viewport.width
  canvas.height = viewport.height
  await page.render({ canvas, viewport }).promise
}
