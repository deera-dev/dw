export type Size = { width: number; height: number }

export async function drawPicture(
  file: Blob,
  sizeFor: (width: number, height: number) => Size,
  quality: number,
): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  const { width, height } = sizeFor(bitmap.width, bitmap.height)
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('The phone cannot draw a picture')
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, width, height)
  context.imageSmoothingQuality = 'high'
  context.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  const drawn = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', quality),
  )
  if (!drawn) throw new Error('The phone cannot shrink the picture')
  return drawn
}
