import { Link, type LinkProps } from '@tanstack/react-router'
import { use } from 'react'
import { messages } from '@/shared/messages'
import { Chevron } from './chevron'
import { PageCat } from './page-cat'
import { SearchLink } from './search-link'

type BackTitleProps = { title: string; to: NonNullable<LinkProps['to']> }

export function BackTitle({ title, to }: BackTitleProps) {
  const cat = use(PageCat)
  return (
    <>
      <div className="flex items-start gap-3 px-gutter pt-5 pb-3">
        <Link
          to={to}
          aria-label={messages.actions.back}
          className="press flex size-11 shrink-0 items-center justify-center rounded-full bg-card"
        >
          <Chevron back />
        </Link>
        <h1 className="min-w-0 flex-1 break-words pt-0.5 font-extrabold text-title tracking-tight">
          {title}
        </h1>
        <SearchLink />
      </div>
      {cat}
    </>
  )
}
