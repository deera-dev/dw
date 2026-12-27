import type { NoteLine, ReceiptItem } from '@/features/capture/note-line'
import { formatNumber, formatRupiah, formatWeight } from '@/shared/format'
import { messages } from '@/shared/messages'

const text = messages.capture

function describeQuantity({ quantity, unit, total }: ReceiptItem): string | null {
  const each = formatRupiah(Math.round(total / quantity))
  if (unit === 'kg') return text.receipts.weight(formatWeight(quantity), each)
  return quantity > 1 ? text.receipts.pieces(formatNumber(quantity), each) : null
}

type ReceiptItemsProps = { line: NoteLine; onChange: (line: NoteLine) => void }

export function ReceiptItems({ line, onChange }: ReceiptItemsProps) {
  const { receipt } = line
  if (!receipt || receipt.items.length === 0) return null
  const { items } = receipt
  const drop = (dropped: ReceiptItem) =>
    onChange({
      ...line,
      receipt: { ...receipt, items: items.filter((item) => item !== dropped) },
    })
  return (
    <section aria-label={text.receipts.items} className="pt-2 pb-1">
      <h4 className="font-bold">{text.receipts.items}</h4>
      <ul>
        {items.map((item) => {
          const quantity = describeQuantity(item)
          return (
            <li
              key={`${item.name}-${item.unit}-${item.total / item.quantity}`}
              className="flex items-center justify-between gap-3 py-1"
            >
              <div className="min-w-0">
                <p className="break-words">
                  {item.name}, {formatRupiah(item.total)}
                </p>
                {quantity ? <p className="text-muted text-sm">{quantity}</p> : null}
                {item.listName ? (
                  <p className="text-muted text-sm">
                    {text.receipts.forListItem(item.listName)}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                aria-label={text.dropLine(item.name)}
                onClick={() => drop(item)}
                className="press min-h-11 shrink-0 px-2 font-bold text-muted"
              >
                {text.dropItem}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
