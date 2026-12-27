import type { ReactNode } from 'react'
import type { PersonKey } from '@/shared/people'
import { personFill } from '@/shared/person-classes'

type ListRowProps = {
  title: ReactNode
  detail?: ReactNode
  value?: ReactNode
  mark?: PersonKey | 'nobody'
  onOpen?: () => void
}

export const LIST_ITEM =
  'mx-gutter overflow-hidden border-line bg-card not-first:border-t first:rounded-t-panel last:rounded-b-panel'

export const ROW =
  'flex min-h-17 w-full items-center gap-3 px-4 py-3 text-left -outline-offset-3'

export function ListRow({ title, detail, value, mark, onOpen }: ListRowProps) {
  const content = (
    <>
      {mark ? (
        <span
          aria-hidden
          className={`h-10 w-1.5 shrink-0 rounded-full ${mark === 'nobody' ? 'bg-line' : personFill[mark]}`}
        />
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="block break-words font-bold text-lg leading-snug">{title}</span>{' '}
        {detail ? (
          <span className="line-clamp-2 text-faint text-sm">{detail}</span>
        ) : null}
      </span>{' '}
      {value ? <span className="shrink-0 font-bold">{value}</span> : null}
    </>
  )
  return (
    <li className={LIST_ITEM}>
      {onOpen ? (
        <button type="button" onClick={onOpen} className={`${ROW} active:bg-raised`}>
          {content}
        </button>
      ) : (
        <div className={ROW}>{content}</div>
      )}
    </li>
  )
}
