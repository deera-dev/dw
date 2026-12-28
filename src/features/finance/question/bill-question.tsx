import { useState } from 'react'
import { describeError } from '@/shared/describe-error'
import { formatDate, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { useUserId } from '@/shared/session/session-store'
import { Button } from '@/shared/ui/button'
import { Figure } from '@/shared/ui/figure'
import { FormMessage } from '@/shared/ui/form-message'
import { Sheet } from '@/shared/ui/sheet'
import { useOverlay } from '@/shared/use-overlay'
import { BuyForm } from '../assistant/buy-form'
import type { BillTodo } from '../assistant/todo'
import { useBuy } from '../assistant/use-assistant'
import { usualAccountId } from '../transaction-list'
import { useAccounts, useAllTransactions } from '../use-finance'

const PAY = 'bill-pay'
const text = messages.question

export function BillQuestion({ bill }: { bill: BillTodo & { category: string } }) {
  const userId = useUserId()
  const { overlay, open, close } = useOverlay()
  const { data: accounts = [] } = useAccounts()
  const { data: transactions = [] } = useAllTransactions()
  const [purchaseId] = useState(() => crypto.randomUUID())
  const buy = useBuy()
  const wish = { name: bill.name, price: bill.amount, category: bill.category }
  const accountIds = accounts.map(({ id }) => id)
  const accountId = usualAccountId(transactions, accountIds, userId)
  const account = accounts.find(({ id }) => id === accountId)

  return (
    <div className="flex flex-col gap-3">
      <Figure label={text.billDue(formatDate(bill.dueOn))} value={text.paid(bill.name)} />
      <FormMessage
        problem={
          buy.isError ? `${messages.errors.notSaved}. ${describeError(buy.error)}` : null
        }
      />
      {bill.amount > 0 && accountId && account ? (
        <Button
          busy={buy.isPending}
          onClick={() =>
            buy.mutate({ ...wish, id: purchaseId, accountId, cover: 'none' })
          }
        >
          {text.paidFrom(formatRupiah(bill.amount), account.name)}
        </Button>
      ) : null}
      <Button quiet className="bg-raised" onClick={() => open(PAY)}>
        {text.paidDifferently}
      </Button>
      <Sheet
        title={messages.assistant.recordBill(bill.name)}
        open={overlay === PAY}
        onClose={close}
      >
        <BuyForm
          wish={wish}
          purchaseId={purchaseId}
          onBought={() => undefined}
          onClose={close}
        />
      </Sheet>
    </div>
  )
}
