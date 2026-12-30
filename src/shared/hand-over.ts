const KEEP_ADDRESS_MS = 60_000

function download(file: File) {
  const address = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = address
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(address), KEEP_ADDRESS_MS)
}

export async function handOver(files: File[]) {
  if (navigator.canShare?.({ files })) {
    try {
      await navigator.share({ files })
      return
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
    }
  }
  files.forEach(download)
}
