import type { ReactNode } from 'react'

export function PageAction({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] mt-auto bg-surface px-gutter py-3">
      {children}
    </div>
  )
}
