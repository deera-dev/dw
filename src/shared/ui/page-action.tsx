import type { ReactNode } from 'react'

export function PageAction({ children }: { children: ReactNode }) {
  return (
    <div className="above-tabs pointer-events-none z-10 mt-auto flex justify-end px-gutter pt-6 *:pointer-events-auto *:w-auto *:shadow-raised">
      {children}
    </div>
  )
}
