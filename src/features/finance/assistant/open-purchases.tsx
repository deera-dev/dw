import { useNavigate } from '@tanstack/react-router'
import type { Tables } from '@/lib/database.types'
import { formatDate, formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { ListRow } from '@/shared/ui/list-row'
import { RemoveButton } from '@/shared/ui/remove-button'
import { SectionTitle } from '@/shared/ui/section-title'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'
import { useDropPurchase, useOpenPurchases } from './use-assistant'

const OPEN = 'purchase:'
const text = messages.assistant

type Purchase = Tables<'purchases'>

function describeState({ status, ready_on: readyOn }: Purchase): string {
  if (status === 'asking') return text.states.asking
  if (status === 'agreed') return text.states.agreed
  if (status === 'declined') return text.states.declined
  return readyOn ? text.states.waiting(formatDate(readyOn)) : ''
}

export function OpenPurchases() {
  const navigate = useNavigate()
  const { overlay, open, close } = useOverlay()
  const { data: purchases = [] } = useOpenPurchases()
  const dropPurchase = useDropPurchase()
  const chosen = purchases.find(({ id }) => overlay === OPEN + id)

  if (purchases.length === 0) return null
  return (
    <section>
      <div className="px-gutter">
        <SectionTitle title={text.openTitle} />
      </div>
      <ul>
        {purchases.map((purchase) => (
          <ListRow
            key={purchase.id}
            title={purchase.name}
            detail={describeState(purchase)}
            value={formatNumber(purchase.price)}
            onOpen={() => open(OPEN + purchase.id)}
          />
        ))}
      </ul>
      <Sheet title={chosen?.name ?? ''} open={Boolean(chosen)} onClose={close}>
        {chosen ? (
          <div className="flex flex-col gap-2">
            <Button
              onClick={() =>
                navigate({
                  to: '/money/ask',
                  search: {
                    name: chosen.name,
                    price: chosen.price,
                    category: chosen.category,
                    purchase: chosen.id,
                  },
                  replace: true,
                })
              }
            >
              {text.title}
            </Button>
            <RemoveButton
              question={text.drop(chosen.name)}
              busy={dropPurchase.isPending}
              onRemove={() => dropPurchase.mutateAsync(chosen.id).then(close)}
            />
          </div>
        ) : null}
      </Sheet>
    </section>
  )
}
