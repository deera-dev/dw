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

const ROW = 'flex min-h-15 w-full items-center gap-3.5 px-gutter py-2.5 text-left'

export function ListRow({ title, detail, value, mark, onOpen }: ListRowProps) {
  const content = (
    <>
      {mark ? (
        <span
          aria-hidden
          className={`h-10 w-2 shrink-0 rounded-sm ${mark === 'nobody' ? 'bg-line' : personFill[mark]}`}
        />
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="block break-words font-bold">{title}</span>{' '}
        {detail ? (
          <span className="line-clamp-2 text-faint text-sm">{detail}</span>
        ) : null}
      </span>{' '}
      {value ? <span className="shrink-0 font-bold">{value}</span> : null}
    </>
  )
  if (!onOpen) return <li className={ROW}>{content}</li>
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className={`${ROW} -outline-offset-3 active:bg-raised`}
      >
        {content}
      </button>
    </li>
  )
}
