import type { ReactNode } from 'react'

type Action = { label: string; run: () => void; disabled?: boolean }

type NoticeStripProps = { children: ReactNode; actions?: Action[] }

export function NoticeStrip({ children, actions = [] }: NoticeStripProps) {
  return (
    <div className="flex min-h-13 flex-wrap items-center justify-between gap-x-3 border-line bg-card py-1 pr-3 pl-gutter not-first:border-t first:rounded-t-panel">
      <div role="status" className="min-w-0 flex-1 basis-48 break-words py-1">
        {children}
      </div>
      {actions.length > 0 ? (
        <div className="ml-auto flex shrink-0 gap-1">
          {actions.map(({ label, run, disabled }) => (
            <button
              key={label}
              type="button"
              disabled={disabled}
              onClick={run}
              className="press min-h-11 px-2 font-bold underline underline-offset-4"
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
