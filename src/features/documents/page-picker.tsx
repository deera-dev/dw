import { type ChangeEvent, useState } from 'react'
import { messages } from '@/shared/messages'
import { FormMessage } from '@/shared/ui/form-message'
import { Icon } from '@/shared/ui/icon'
import { kindOf } from './document'
import { prepareFile } from './prepare-file'
import { type Page, useDocumentFile } from './use-documents'
import { useObjectUrl } from './use-object-url'

const text = messages.documents
const MOST_PAGES = 10
const ACCEPTED = 'image/*,application/pdf'

const isPdf = (page: Page) =>
  'path' in page ? kindOf(page.path) === 'pdf' : page.file.type === 'application/pdf'

function Thumbnail({ file }: { file: Blob | undefined }) {
  const address = useObjectUrl(file)
  return address ? (
    <img src={address} alt="" className="size-14 rounded-2xl object-cover" />
  ) : (
    <span className="size-14 rounded-2xl bg-card" />
  )
}

function SavedThumbnail({ path }: { path: string }) {
  return <Thumbnail file={useDocumentFile(path).data} />
}

function PageRow({
  page,
  label,
  onRemove,
}: {
  page: Page
  label: string
  onRemove: () => void
}) {
  return (
    <li className="flex min-h-18 items-center gap-3 rounded-control bg-raised p-2">
      {isPdf(page) ? (
        <span className="flex size-14 items-center justify-center rounded-2xl bg-card">
          <Icon name="note" />
        </span>
      ) : 'path' in page ? (
        <SavedThumbnail path={page.path} />
      ) : (
        <Thumbnail file={page.file} />
      )}
      <span className="min-w-0 flex-1 font-medium text-lg">{label}</span>
      <button
        type="button"
        aria-label={text.takeOff(label)}
        onClick={onRemove}
        className="press flex size-11 items-center justify-center rounded-full"
      >
        <Icon name="close" className="size-5" />
      </button>
    </li>
  )
}

type PagePickerProps = { pages: Page[]; onChange: (pages: Page[]) => void }

export function PagePicker({ pages, onChange }: PagePickerProps) {
  const [isBusy, setIsBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  async function add({ target }: ChangeEvent<HTMLInputElement>) {
    const chosen = [...(target.files ?? [])]
    target.value = ''
    if (chosen.length === 0) return
    if (pages.length + chosen.length > MOST_PAGES) return setProblem(text.tooMany)
    setProblem(null)
    setIsBusy(true)
    const added: Page[] = []
    for (const file of chosen) {
      const prepared = await prepareFile(file)
      if (typeof prepared === 'string') setProblem(text.refused[prepared])
      else added.push({ key: crypto.randomUUID(), file: prepared })
    }
    onChange([...pages, ...added])
    setIsBusy(false)
  }

  return (
    <div className="flex flex-col gap-2">
      {pages.length > 0 ? (
        <ul aria-label={text.files} className="flex flex-col gap-2">
          {pages.map((page, index) => (
            <PageRow
              key={page.key}
              page={page}
              label={text.fileOf(isPdf(page) ? 'PDF' : 'Foto', index + 1)}
              onRemove={() => onChange(pages.filter(({ key }) => key !== page.key))}
            />
          ))}
        </ul>
      ) : null}
      <label className="press relative flex min-h-15 items-center justify-center gap-2 rounded-full bg-raised px-5 font-bold text-lg has-disabled:opacity-60 has-focus-visible:outline-3 has-focus-visible:outline-ink has-focus-visible:outline-offset-2">
        <input
          type="file"
          accept={ACCEPTED}
          multiple
          disabled={isBusy}
          onChange={add}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
        <Icon name="camera" />
        {pages.length > 0 ? text.addFiles : text.chooseFiles}
      </label>
      <FormMessage problem={problem} />
    </div>
  )
}
