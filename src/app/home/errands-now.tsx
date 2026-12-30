import { Link } from '@tanstack/react-router'
import { errandsForNow } from '@/features/errands/errand'
import { ErrandRow } from '@/features/errands/errand-row'
import { useErrands } from '@/features/errands/use-errands'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { SectionTitle } from '@/shared/ui/section-title'

const MOST = 3
const text = messages.errands

export function ErrandsNow({ now }: { now: Date }) {
  const { data: errands = [] } = useErrands()
  const waiting = errandsForNow(errands, useUserId(), now)
  const hidden = waiting.length - MOST
  if (waiting.length === 0) return null
  return (
    <section aria-label={text.forNow} className="pb-3">
      <div className="px-gutter">
        <SectionTitle title={text.forNow} />
      </div>
      <ul>
        {waiting.slice(0, MOST).map((errand) => (
          <ErrandRow key={errand.id} errand={errand} />
        ))}
      </ul>
      {hidden > 0 ? (
        <div className="px-gutter pt-3">
          <Link to="/errands" className="pill">
            {text.others(hidden)}
          </Link>
        </div>
      ) : null}
    </section>
  )
}
