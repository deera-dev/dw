import { Dialog } from 'radix-ui'
import type { ReactNode } from 'react'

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
          className="sheet-in fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[92dvh] w-full max-w-120 overflow-y-auto overscroll-contain border-line border-t bg-surface px-gutter pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] outline-none"
        >
          <Dialog.Title className="mb-4 font-extrabold text-xl">{title}</Dialog.Title>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
