import type { ReactNode } from 'react'
import type { Fact } from './api'
import { describeFact, isDue } from './fact'

type FactRowProps = { fact: Fact; today: string; children: ReactNode }

export function FactRow({ fact, today, children }: FactRowProps) {
  return (
    <li className="flex min-h-16 items-center gap-3 px-gutter py-2">
      <div className="min-w-0 flex-1">
        <p className="break-words font-medium">{fact.title}</p>
        <p
          className={`break-words text-sm ${isDue(fact, today) ? 'font-medium text-ink' : 'text-muted'}`}
        >
          {describeFact(fact, today)}
        </p>
      </div>
      {children}
    </li>
  )
}
