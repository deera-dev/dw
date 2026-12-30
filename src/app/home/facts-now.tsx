import { Link } from '@tanstack/react-router'
import { dueFacts } from '@/features/facts/fact'
import { FactRow } from '@/features/facts/fact-row'
import { FinishButton } from '@/features/facts/finish-button'
import { useFacts } from '@/features/facts/use-facts'
import { useFinishing } from '@/features/facts/use-finishing'
import { toDateKey } from '@/shared/local-date'
import { messages } from '@/shared/messages'
import { SectionTitle } from '@/shared/ui/section-title'

const MOST = 2
const text = messages.facts

export function FactsNow({ now }: { now: Date }) {
  const today = toDateKey(now)
  const { data: facts = [] } = useFacts()
  const finishing = useFinishing()
  const finished = facts.filter(({ id }) => id in finishing.finished)
  const due = dueFacts(facts, today).filter((fact) => !finished.includes(fact))
  const hidden = due.length - MOST
  if (due.length + finished.length === 0) return null
  return (
    <section aria-label={text.forNow} className="pb-3">
      <div className="px-gutter">
        <SectionTitle title={text.forNow} />
      </div>
      <ul className="divide-y divide-line">
        {[...due.slice(0, MOST), ...finished].map((fact) => (
          <FactRow key={fact.id} fact={fact} today={today}>
            <FinishButton fact={fact} finishing={finishing} />
          </FactRow>
        ))}
      </ul>
      {hidden > 0 ? (
        <div className="px-gutter pt-3">
          <Link to="/facts" className="pill">
            {text.others(hidden)}
          </Link>
        </div>
      ) : null}
    </section>
  )
}
