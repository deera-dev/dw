import { SignedAmount } from '@/features/finance/signed-amount'
import { messages } from '@/shared/messages'
import { DetailList } from '@/shared/ui/detail-list'
import { FeatureGroups } from '../features/feature-groups'
import { CatSays } from './cat-says'
import type { CatTurn } from './turn'
import { TurnChanges } from './turn-changes'
import { TurnLines } from './turn-lines'
import { TurnMove } from './turn-move'
import { TurnWish } from './turn-wish'

type CatAnswerProps = {
  turn: CatTurn
  onRetry: (id: string) => void
  onKeepAsNote: (id: string) => void
}

export function CatAnswer({ turn, onRetry, onKeepAsNote }: CatAnswerProps) {
  const { id, from, mood, say, rows, move, wishes, showsFeatures, hasFailed } = turn
  const [lead, ...rest] = say
  return (
    <CatSays who={from} mood={mood}>
      {lead ? <p className="break-words font-bold text-lg leading-snug">{lead}</p> : null}
      {rest.map((words) => (
        <p key={words} className="break-words">
          {words}
        </p>
      ))}
      {wishes.map((wish) => (
        <TurnWish key={`${wish.name}-${wish.price}`} wish={wish} />
      ))}
      {rows.length > 0 ? (
        <div className="rounded-panel bg-card px-4 py-2">
          <DetailList
            details={rows.map(({ label, value, flow }, index) => ({
              id: `${index}-${label}`,
              label,
              value: flow ? <SignedAmount {...flow} hasCurrency /> : value,
            }))}
          />
        </div>
      ) : null}
      {showsFeatures ? <FeatureGroups /> : null}
      <TurnChanges turn={turn} />
      {move ? <TurnMove turn={turn} move={move} /> : <TurnLines turn={turn} />}
      {hasFailed ? (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => onRetry(id)} className="pill">
            {messages.actions.retry}
          </button>
          <button type="button" onClick={() => onKeepAsNote(id)} className="pill">
            {messages.chat.keepAsNote}
          </button>
        </div>
      ) : null}
    </CatSays>
  )
}
