import type { ReactNode } from 'react'
import { formatMoment } from '@/shared/format'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { CheckRow } from '@/shared/ui/check-row'
import { usePeople } from '@/shared/use-people'
import type { Errand } from './api'
import { describeDue, isLate } from './errand'
import { useFinishErrand } from './use-errands'

const text = messages.errands

export function ErrandRow({ errand, action }: { errand: Errand; action?: ReactNode }) {
  const people = usePeople()
  const finish = useFinishErrand()
  const today = toDateKey(new Date())
  const { id, title, created_by, assigned_to, done_at, done_by } = errand
  const nameOf = (personId: string | null) =>
    people.find((person) => person.id === personId)?.name
  const from = nameOf(created_by)
  const details = done_at
    ? [nameOf(done_by), formatMoment(done_at, today)]
    : [
        isLate(errand, today)
          ? text.late(describeDue(errand, today))
          : describeDue(errand, today),
        created_by !== assigned_to && from ? text.from(from) : null,
      ]
  return (
    <CheckRow
      crossOut
      label={title}
      detail={details.filter(Boolean).join(', ')}
      checked={Boolean(done_at)}
      disabled={finish.isPending}
      onChange={(isDone) => finish.mutate({ id, isDone })}
      action={action}
    />
  )
}
