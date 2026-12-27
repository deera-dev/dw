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
      <div className="pb-8">
        {isError ? (
          <div className="px-gutter">
            <LoadError />
          </div>
        ) : null}
        {entries?.length === 0 ? (
          <p className="px-gutter py-3 text-muted">{messages.review.nothing}</p>
        ) : null}
        <ul className="flex flex-col gap-3">
          {entries?.map((entry) => (
            <li key={entry.id} className="panel py-5">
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
