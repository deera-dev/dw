import { useState } from 'react'
import { BuyForm } from '@/features/finance/assistant/buy-form'
import { RoomNote } from '@/features/finance/assistant/room-note'
import { useRoom } from '@/features/finance/assistant/use-room'
import { useAllTransactions } from '@/features/finance/use-finance'
import { usualCategory } from '@/features/finance/usual-category'
import { CheaperMenu } from '@/features/meals/shopping/cheaper-menu'
import { estimateList, priceOf } from '@/features/meals/shopping/estimate'
import { JustBought } from '@/features/meals/shopping/just-bought'
import { MenuIngredients } from '@/features/meals/shopping/menu-ingredients'
import {
  useClearShopping,
  useItemPrices,
  useShopping,
  useShoppingActions,
} from '@/features/meals/shopping/use-shopping'
import { Checklist } from '@/shared/checklist/checklist'
import { describeError } from '@/shared/describe-error'
import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormMessage } from '@/shared/ui/form-message'
import { LoadError } from '@/shared/ui/load-error'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'

const FINISH = 'shopping-finish'
const text = messages.meals.shopping

export function ShoppingPage() {
  const { overlay, open, close } = useOverlay()
  const { items, isError } = useShopping()
  const { data: transactions = [] } = useAllTransactions()
  const actions = useShoppingActions()
  const clear = useClearShopping()
  const [purchaseId, setPurchaseId] = useState(() => crypto.randomUUID())
  const [saved, setSaved] = useState<string | null>(null)
  const category = usualCategory(transactions, 'pengeluaran', text.name) ?? text.name
  const prices = useItemPrices()
  const estimate = estimateList(items?.map(({ title }) => title) ?? [], prices)
  const room = useRoom(category)
  const isTooMuch = room !== null && estimate.total > room
  const bought = items?.filter((item) => item.is_done).map(({ id }) => id) ?? []

  function describePrice({ title }: { title: string }) {
    const price = priceOf(title, prices)
    return price === null ? null : text.about(formatNumber(price))
  }

  function finish(message: string) {
    setSaved(message)
    setPurchaseId(crypto.randomUUID())
    clear.mutate(bought)
  }

  function startFinishing() {
    setSaved(null)
    open(FINISH)
  }

  return (
    <>
      <MenuIngredients />
      {isError ? (
        <div className="px-gutter pt-4">
          <LoadError />
        </div>
      ) : (
        <Checklist
          title={text.title}
          items={items}
          newItemLabel={text.newItem}
          describeItem={describePrice}
          actions={actions}
        />
      )}
      <div className="flex flex-col gap-3 px-gutter pt-4 pb-8">
        {estimate.priced > 0 ? (
          <p className="font-bold">
            {text.estimate(
              formatRupiah(estimate.total),
              estimate.priced,
              items?.length ?? 0,
            )}
          </p>
        ) : null}
        <RoomNote
          category={category}
          describe={text.room}
          estimate={estimate.total}
          describeShort={text.tooMuch}
        />
        <FormMessage
          problem={
            clear.isError
              ? `${messages.errors.notSaved}. ${describeError(clear.error)}`
              : null
          }
          success={saved}
        />
        {bought.length > 0 ? (
          <Button onClick={startFinishing}>{text.finish}</Button>
        ) : null}
      </div>
      {isTooMuch ? <CheaperMenu /> : null}
      <JustBought />
      <Sheet title={text.finish} open={overlay === FINISH} onClose={close}>
        <BuyForm
          key={purchaseId}
          wish={{ name: text.name, price: 0, category }}
          purchaseId={purchaseId}
          onBought={finish}
          onClose={close}
        />
      </Sheet>
    </>
  )
}
