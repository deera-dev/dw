import { drawPicture, type Size } from '@/shared/draw-picture'

const LONGEST_EDGE = 3000
const QUALITY = 0.9
export const LARGEST_BYTES = 10 * 1024 * 1024

export type Prepared = 'tooLarge' | 'unreadable' | Blob

export function fitDocument(width: number, height: number): Size {
  const scale = Math.min(1, LONGEST_EDGE / Math.max(width, height))
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

async function isPdf(file: Blob): Promise<boolean> {
  return (await file.slice(0, 1024).text()).includes('%PDF-')
}

export async function prepareFile(file: Blob): Promise<Prepared> {
  if (await isPdf(file)) {
    if (file.size > LARGEST_BYTES) return 'tooLarge'
    return file.slice(0, file.size, 'application/pdf')
  }
  return drawPicture(file, fitDocument, QUALITY).catch(() => 'unreadable' as const)
}
