import { useEffect } from 'react'
import { LoadError } from '@/shared/ui/load-error'
import { kindOf } from './document'
import { PdfPages } from './pdf-pages'
import { useDocumentFile } from './use-documents'
import { useObjectUrl } from './use-object-url'

type FileViewProps = {
  path: string
  label: string
  onLoaded: (path: string, file: Blob) => void
}

function Picture({ file, label }: { file: Blob; label: string }) {
  const address = useObjectUrl(file)
  return address ? (
    <img src={address} alt={label} className="block w-full rounded-control" />
  ) : null
}

export function FileView({ path, label, onLoaded }: FileViewProps) {
  const { data: file, isError } = useDocumentFile(path)

  useEffect(() => {
    if (file) onLoaded(path, file)
  }, [file, path, onLoaded])

  if (isError) return <LoadError />
  if (!file) return <div aria-hidden className="aspect-[8/5] rounded-control bg-raised" />
  return kindOf(path) === 'pdf' ? (
    <PdfPages file={file} label={label} />
  ) : (
    <Picture file={file} label={label} />
  )
}
