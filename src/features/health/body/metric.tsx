import type { ReactNode } from 'react'
import { messages } from '@/shared/messages'
import { SectionTitle } from '@/shared/ui/section-title'

type MetricProps = {
  title: string
  children: ReactNode
  add?: { label: string; busy?: boolean; onAdd: () => void }
  onShowLogs: () => void
}

const ACTION = 'press min-h-13 flex-1 rounded-control px-3 font-bold disabled:opacity-60'

export function Metric({ title, children, add, onShowLogs }: MetricProps) {
  return (
    <section>
      <div className="px-gutter">
        <SectionTitle title={title} />
      </div>
      {children}
      <div className="flex gap-2 px-gutter pt-3">
        <button type="button" className={ACTION} onClick={onShowLogs}>
          {messages.health.showLogs}
        </button>
        {add ? (
          <button
            type="button"
            className={`${ACTION} bg-raised`}
            disabled={add.busy}
            onClick={add.onAdd}
          >
            {add.label}
          </button>
        ) : null}
      </div>
    </section>
  )
}
