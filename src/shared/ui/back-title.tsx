import { Link, type LinkProps } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { Chevron } from './chevron'

type BackTitleProps = { title: string; to: NonNullable<LinkProps['to']> }

export function BackTitle({ title, to }: BackTitleProps) {
  return (
    <div className="flex items-start gap-1 px-2 pt-4 pb-2">
      <Link
        to={to}
        aria-label={messages.actions.back}
        className="press flex size-11 shrink-0 items-center justify-center rounded-control active:bg-raised"
      >
        <Chevron back />
      </Link>
      <h1 className="min-w-0 break-words pt-1 font-extrabold text-title tracking-tight">
        {title}
      </h1>
    </div>
  )
}
