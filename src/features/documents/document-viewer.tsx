import { useCallback, useState } from 'react'
import { handOver } from '@/shared/hand-over'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { SaveBar } from '@/shared/ui/save-bar'
import { nameFiles } from './document'
import { FileView } from './file-view'
import { usePageVisible } from './use-page-visible'

const text = messages.documents

type DocumentViewerProps = { title: string; paths: string[]; onEdit: () => void }

export function DocumentViewer({ title, paths, onEdit }: DocumentViewerProps) {
  const [files, setFiles] = useState<Record<string, Blob>>({})
  const isVisible = usePageVisible()
  const ready = paths.flatMap((path) => files[path] ?? [])

  const keep = useCallback((path: string, file: Blob) => {
    setFiles((before) => ({ ...before, [path]: file }))
  }, [])

  return (
    <>
      <div className={`flex flex-col gap-3 ${isVisible ? '' : 'invisible'}`}>
        {paths.map((path, index) => (
          <FileView
            key={path}
            path={path}
            label={paths.length > 1 ? text.pageOf(title, index + 1) : title}
            onLoaded={keep}
          />
        ))}
      </div>
      <SaveBar>
        <div className="flex gap-2">
          <Button quiet className="w-auto! bg-raised" onClick={onEdit}>
            {messages.actions.edit}
          </Button>
          <Button
            className="flex-1"
            disabled={ready.length < paths.length}
            onClick={() => handOver(nameFiles(title, ready))}
          >
            {text.handOver}
          </Button>
        </div>
      </SaveBar>
    </>
  )
}
