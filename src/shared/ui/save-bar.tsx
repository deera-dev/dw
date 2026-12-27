import type { ReactNode } from 'react'

export function SaveBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky -bottom-(--sheet-end) -mx-gutter -mb-(--sheet-end) flex flex-col gap-2 bg-card px-gutter pt-3 pb-(--sheet-end)">
      {children}
    </div>
  )
}
