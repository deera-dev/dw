import { messages } from '@/shared/messages'
import { BackTitle } from '@/shared/ui/back-title'
import { LoadError } from '@/shared/ui/load-error'
import { MatchQuestion } from './match-question'
import { MissingDetails } from './missing-details'
import { useOpenEntries } from './use-review'

export function ReviewPage() {
  const { data: entries, isError } = useOpenEntries()
  return (
    <>
      <BackTitle title={messages.review.title} to="/money" />
      <div className="px-gutter pb-8">
        {isError ? <LoadError /> : null}
        {entries?.length === 0 ? (
          <p className="py-3 text-muted">{messages.review.nothing}</p>
        ) : null}
        <ul className="divide-y divide-line">
          {entries?.map((entry) => (
            <li key={entry.id} className="py-5 first:pt-2">
              {entry.reason === 'category' || entry.reason === 'account' ? (
                <MissingDetails key={entry.reason} entry={entry} />
              ) : (
                <MatchQuestion entry={entry} />
              )}
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
