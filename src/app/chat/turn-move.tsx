import { useMoveMoney } from '@/features/finance/plan/use-plan'
import { describeError } from '@/shared/describe-error'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { Button } from '@/shared/ui/button'
import { DetailList } from '@/shared/ui/detail-list'
import { FormMessage } from '@/shared/ui/form-message'
import { changeTurn } from './chat-store'
import type { CatTurn, PocketMove } from './turn'

const text = messages.chat

type TurnMoveProps = { turn: CatTurn; move: PocketMove }

export function TurnMove({ turn, move }: TurnMoveProps) {
  const personId = useUserId()
  const { mutateAsync, isPending } = useMoveMoney()
  const { month, from, to, amount } = move
  const change = (patch: Partial<CatTurn>) => changeTurn(personId, turn.id, patch)

  async function run(isBack: boolean) {
    const ends = isBack ? { from: to.id, to: from.id } : { from: from.id, to: to.id }
    try {
      await mutateAsync({ month, amount, ...ends })
      change({ isMoved: !isBack, isDropped: isBack, problem: null })
    } catch (error) {
      change({ problem: `${messages.errors.notSaved}. ${describeError(error)}` })
    }
  }

  if (turn.isDropped) return <p className="text-muted">{text.dropped}</p>
  const describe = (left: number, change: number) =>
    text.move.change(formatRupiah(left), formatRupiah(left + change))
  return (
    <div className="flex flex-col gap-2 rounded-panel bg-card p-4">
      <DetailList
        details={[
          {
            id: 'from',
            label: text.move.left(from.name),
            value: describe(from.left, -amount),
          },
          { id: 'to', label: text.move.left(to.name), value: describe(to.left, amount) },
        ]}
      />
      <FormMessage problem={turn.problem} />
      {turn.isMoved ? (
        <div className="flex min-h-11 items-center justify-between gap-3">
          <p role="status" className="font-bold">
            {messages.actions.saved}
          </p>
          <button
            type="button"
            disabled={isPending}
            onClick={() => run(true)}
            className="pill"
          >
            {messages.capture.undo}
          </button>
        </div>
      ) : (
        <>
          <Button busy={isPending} onClick={() => run(false)}>
            {messages.actions.save}
          </Button>
          <button
            type="button"
            onClick={() => change({ isDropped: true })}
            className="pill self-start"
          >
            {text.notNow}
          </button>
        </>
      )}
    </div>
  )
}
