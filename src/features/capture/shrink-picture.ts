const LONGEST_EDGE = 2576
const PATCH = 28
const MOST_PATCHES = 2400
const QUALITY = 0.88
const NAME_BYTES = 12

export type Picture = { id: string; data: string; url: string }

export function fitPicture(width: number, height: number) {
  let scale = Math.min(1, LONGEST_EDGE / Math.max(width, height))
  const patches = () =>
    Math.ceil((width * scale) / PATCH) * Math.ceil((height * scale) / PATCH)
  while (patches() > MOST_PATCHES) scale *= 0.99
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

async function nameOf(file: Blob): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  return [...new Uint8Array(digest).slice(0, NAME_BYTES)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).replace(/^[^,]*,/, ''))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

export async function shrinkPicture(file: Blob): Promise<Picture> {
  const id = await nameOf(file)
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  const size = fitPicture(bitmap.width, bitmap.height)
  canvas.width = size.width
  canvas.height = size.height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('The phone cannot draw a picture')
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, size.width, size.height)
  context.imageSmoothingQuality = 'high'
  context.drawImage(bitmap, 0, 0, size.width, size.height)
  bitmap.close()
  const small = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', QUALITY),
  )
  if (!small) throw new Error('The phone cannot shrink the picture')
  return { id, data: await toBase64(small), url: URL.createObjectURL(small) }
}
