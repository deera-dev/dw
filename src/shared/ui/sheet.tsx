import { Dialog } from 'radix-ui'
import type { ReactNode } from 'react'
import { messages } from '@/shared/messages'
import { Icon } from './icon'

type SheetProps = {
  title: string
  open: boolean
  onClose: () => void
  children: ReactNode
}

export function Sheet({ title, open, onClose, children }: SheetProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-shade" />
        <Dialog.Content
          aria-describedby={undefined}
          className="sheet-in fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[92dvh] w-full max-w-120 overflow-y-auto overscroll-contain rounded-t-panel bg-card px-gutter pt-4 pb-(--sheet-end) outline-none"
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <Dialog.Title className="min-w-0 flex-1 break-words pt-1.5 font-extrabold text-2xl tracking-tight">
              {title}
            </Dialog.Title>
            <Dialog.Close
              aria-label={messages.actions.close}
              className="press flex size-11 shrink-0 items-center justify-center rounded-full bg-raised"
            >
              <Icon name="close" className="size-5" />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
