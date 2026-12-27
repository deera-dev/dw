import { SearchLink } from './search-link'

type PageTitleProps = { title: string; isSearch?: boolean }

export function PageTitle({ title, isSearch = false }: PageTitleProps) {
  return (
    <div className="flex items-start justify-between gap-3 px-gutter pt-5 pb-3">
      <h1 className="min-w-0 flex-1 break-words pt-0.5 font-extrabold text-title tracking-tight">
        {title}
      </h1>
      {isSearch ? null : <SearchLink />}
    </div>
  )
}
