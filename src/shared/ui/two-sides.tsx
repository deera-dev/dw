import type { ReactNode } from 'react'
import type { Person } from '@/shared/people'
import { personBase } from '@/shared/person-classes'

type TwoSidesProps = { people: Person[]; children: (person: Person) => ReactNode }

export function TwoSides({ people, children }: TwoSidesProps) {
  return (
    <div className="flex">
      {people.map((person) => (
        <div
          key={person.id}
          className={`flex min-w-0 flex-1 flex-col gap-1 px-gutter py-4 ${personBase[person.key]}`}
        >
          <h3 className="font-bold">{person.name}</h3>
          {children(person)}
        </div>
      ))}
    </div>
  )
}
