import type { ChangeEvent } from 'react'
import { messages } from '@/shared/messages'
import { Icon } from '@/shared/ui/icon'

const PICTURES = 'image/jpeg,image/png,image/webp'

type PictureButtonProps = { busy: boolean; onChoose: (files: File[]) => void }

export function PictureButton({ busy, onChoose }: PictureButtonProps) {
  function choose({ target }: ChangeEvent<HTMLInputElement>) {
    const files = [...(target.files ?? [])]
    target.value = ''
    onChoose(files)
  }

  return (
    <label className="press relative flex min-h-15 items-center justify-center gap-2 rounded-full bg-action px-5 font-bold text-lg text-on-action has-disabled:opacity-60 has-focus-visible:outline-3 has-focus-visible:outline-ink has-focus-visible:outline-offset-2">
      <input
        type="file"
        accept={PICTURES}
        multiple
        disabled={busy}
        onChange={choose}
        className="absolute inset-0 cursor-pointer opacity-0"
      />
      <Icon name="camera" />
      {messages.capture.receipts.choose}
    </label>
  )
}
