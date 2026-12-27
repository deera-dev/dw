import type { ReactNode } from 'react'

type NoticeStripProps = {
  children: ReactNode
  action?: { label: string; run: () => void; disabled?: boolean } | null
}

export function NoticeStrip({ children, action = null }: NoticeStripProps) {
  return (
    <div className="flex min-h-13 items-center justify-between gap-3 border-line bg-card py-1 pr-3 pl-gutter not-first:border-t first:rounded-t-panel">
      <p role="status" className="min-w-0 break-words">
        {children}
      </p>
      {action ? (
        <button
          type="button"
          disabled={action.disabled}
          onClick={action.run}
          className="press min-h-11 shrink-0 px-2 font-bold underline underline-offset-4"
        >
          {action.label}
        </button>
      ) : null}
    </div>
  )
}
